package com.stradaos.launcher;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Point;
import android.hardware.display.DisplayManager;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.view.Display;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.lang.reflect.Field;
import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.util.Enumeration;
import java.util.Locale;

/**
 * Pantallas Changan / Coagent / Incall (p. ej. Changan S302, Freescale MX6Q, Android 4.4.2; apps de fábrica
 * {@code com.incall.apps.music}, {@code com.incall.apps.radio}, {@code com.incall.apps.btphone},
 * {@code com.coagent.music.service}, {@code com.coagent.btserver} y {@code com.nforetek.bt}).
 *
 * SOPORTE A UNA PANTALLA: solo actúa si {@code com.incall.apps.music} está instalada. En cualquier otra pantalla no registra
 * avisos, no consulta los proxies del framework ni intercepta botones.
 *
 * Conexiones usadas por los launchers de fábrica (S302Launcher, S302LauncherTech y S302LauncherFlexible):
 * - Música (USB/HDD y Bluetooth): {@code com.incall.apps.music.action.update} ({@code musicName}, {@code artist},
 *   {@code playState}: 1 = sonando, 2/0 = en pausa, 100 = detenido), {@code com.incall.apps.playing.change} +
 *   {@code Settings.System} ({@code PLAYTYPE}, {@code PLAYNAME}, {@code PLAYSINGER}, {@code PLAYSTATE}),
 *   {@code com.coagent.music.playstatechanged}/{@code metachanged} + {@code com.incall.proxy.media.MusicManager}
 *   (ruta, ID3, duración, posición) + {@code com.incall.proxy.media.ID3Util} (carátula local).
 * - Bluetooth A2DP/AVRCP y estado de conexión: {@code com.incall.proxy.bt.BtPhoneManager}
 *   ({@code getBtPowerStatus}, {@code getHfpConnectStatus}, {@code getA2dpConnectStatus}, {@code setBtPower},
 *   {@code getMetaData}, {@code registerOnA2dpMetaDataChangedListener}, {@code registerOnA2dpConnectedListener}).
 * - Radio: {@code com.incall.apps.radio.action.update} ({@code title}, {@code radio_name}, {@code isPlay}),
 *   {@code .play}/{@code .pause}, {@code PLAYTYPE = "RADIO"} y {@code com.incall.proxy.radio.RadioManager}.
 * - CarPlay de fábrica: {@code com.incall.proxy.carplay.CarPlayManager#getCarPlayStatus()}.
 * - Botones de control: broadcasts {@code com.incall.apps.music.action.{play,pause,pre,next}} y
 *   {@code com.incall.apps.radio.action.{play,pause,pre,next}} (bloqueados durante llamada en {@code SourceID.BTPHONE}).
 */
final class IncallMusic {
    static final String PKG = "com.incall.apps.music";
    static final String RADIO_PKG = "com.incall.apps.radio";
    static final String BT_PHONE_PKG = "com.incall.apps.btphone";
    static final String SETTING_PKG = "com.incall.apps.setting";
    static final String CARPLAY_PKG = "com.coagent.carplay.ui";

    static final String ACTION_UPDATE = "com.incall.apps.music.action.update";
    static final String ACTION_PLAYING_CHANGE = "com.incall.apps.playing.change";
    static final String ACTION_PLAYSTATE = "com.coagent.music.playstatechanged";
    static final String ACTION_META = "com.coagent.music.metachanged";
    static final String ACTION_RADIO_UPDATE = "com.incall.apps.radio.action.update";
    static final String ACTION_RADIO_PLAY = "com.incall.apps.radio.action.play";
    static final String ACTION_RADIO_PAUSE = "com.incall.apps.radio.action.pause";

    private static final String CMD_PLAY = "com.incall.apps.music.action.play";
    private static final String CMD_PAUSE = "com.incall.apps.music.action.pause";
    private static final String CMD_PRE = "com.incall.apps.music.action.pre";
    private static final String CMD_NEXT = "com.incall.apps.music.action.next";
    private static final String CMD_RADIO_PLAY = "com.incall.apps.radio.action.play";
    private static final String CMD_RADIO_PAUSE = "com.incall.apps.radio.action.pause";
    private static final String CMD_RADIO_PRE = "com.incall.apps.radio.action.pre";
    private static final String CMD_RADIO_NEXT = "com.incall.apps.radio.action.next";

    static volatile boolean present;
    static volatile int got, a2dpGot, cmdSent;
    static volatile long lastAt;
    static volatile String last = "ninguno";

    private static Boolean cached;
    private static long checkedAt;
    private static boolean shown;
    private static String shownOrigin;
    private static String lastArtPath;
    private static Bitmap lastArt;

    private static NowPlaying.Listener activeListener;
    private static Object btMgr;
    private static Object metaProxy, a2dpProxy;

    private IncallMusic() { }

    /** {@code com.incall.apps.music} está instalada (se revisa cada 30 s como máximo). */
    static boolean check(Context c) {
        long now = SystemClock.elapsedRealtime();
        if (cached != null && now - checkedAt < 30000) return cached;
        checkedAt = now;
        boolean p;
        try {
            c.getPackageManager().getPackageInfo(PKG, 0);
            p = true;
        } catch (Throwable e) {
            p = false;
        }
        cached = p;
        present = p;
        return p;
    }

    static boolean isAction(String a) {
        return ACTION_UPDATE.equals(a) || ACTION_PLAYING_CHANGE.equals(a)
                || ACTION_PLAYSTATE.equals(a) || ACTION_META.equals(a)
                || ACTION_RADIO_UPDATE.equals(a) || ACTION_RADIO_PLAY.equals(a) || ACTION_RADIO_PAUSE.equals(a);
    }

    /** Inicia los listeners de {@code BtPhoneManager} (A2DP) y lee el estado inicial (música, BT o radio). */
    static void start(Context c, NowPlaying.Listener listener) {
        activeListener = listener;
        registerBtListeners();
        NowPlaying.Track initial = readInitial(c);
        if (initial != null && listener != null) listener.onTrack(initial);
    }

    /** Desregistra listeners de {@code BtPhoneManager} y limpia estado interno. */
    static void stop() {
        unregisterBtListeners();
        activeListener = null;
        shown = false;
        shownOrigin = null;
        lastArtPath = null;
        lastArt = null;
    }

    private static NowPlaying.Track readInitial(Context c) {
        String src = rawSource();
        if ("BTAUDIO".equals(src)) {
            NowPlaying.Track t = readBtMetaData();
            if (t != null) return t;
        } else if ("HDD".equals(src) || "USB".equals(src)) {
            NowPlaying.Track t = readMusicManager(c);
            if (t != null) return t;
        } else if ("TUNER".equals(src)) {
            NowPlaying.Track t = readRadioManager(null);
            if (t != null) return t;
        }
        return readSystem(c, false);
    }

    /** Procesa un broadcast de S302Music, S302Radio o CoagentMusicService. Devuelve null si no hay nada que emitir. */
    static NowPlaying.Track fromBroadcast(Context c, String action, Bundle extras) {
        if (ACTION_UPDATE.equals(action)) {
            if (extras == null) return null;
            String title = clean(extras.getString("musicName"));
            String artist = clean(extras.getString("artist"));
            int st = extras.getInt("playState", -1);
            return buildMusicTrack(title, artist, null, st, -1, -1, null, false, true);
        }
        if (ACTION_RADIO_UPDATE.equals(action)) {
            if (extras == null) return null;
            String title = clean(extras.getString("title"));
            String radioName = clean(extras.getString("radio_name"));
            Boolean playing = extras.containsKey("isPlay") ? extras.getBoolean("isPlay", false) : null;
            String display = radioName != null ? radioName : title;
            String sub = (radioName != null && title != null && !title.equals(radioName)) ? title : null;
            return buildRadioTrack(display, sub, playing, true);
        }
        if (ACTION_RADIO_PLAY.equals(action) || ACTION_RADIO_PAUSE.equals(action)) {
            Boolean playing = ACTION_RADIO_PLAY.equals(action);
            NowPlaying.Track t = readRadioManager(playing);
            return t != null ? t : readSystem(c, false);
        }
        if (ACTION_PLAYING_CHANGE.equals(action)) {
            return readSystem(c, true);
        }
        if (ACTION_PLAYSTATE.equals(action) || ACTION_META.equals(action)) {
            NowPlaying.Track t = readMusicManager(c);
            return t != null ? t : readSystem(c, false);
        }
        return null;
    }

    /** Lee el estado actual desde {@code Settings.System} (PLAYTYPE/PLAYNAME/PLAYSINGER/PLAYSTATE). */
    static NowPlaying.Track readSystem(Context c, boolean allowClear) {
        try {
            ContentResolver cr = c.getContentResolver();
            String type = Settings.System.getString(cr, "PLAYTYPE");
            String name = clean(Settings.System.getString(cr, "PLAYNAME"));
            int st = Settings.System.getInt(cr, "PLAYSTATE", -1);
            if ("MUSIC".equals(type)) {
                String artist = clean(Settings.System.getString(cr, "PLAYSINGER"));
                return buildMusicTrack(name, artist, null, st, -1, -1, null, false, allowClear);
            }
            if ("RADIO".equals(type)) {
                Boolean playing = st == 1 ? Boolean.TRUE : (st == 2 || st == 0) ? Boolean.FALSE : null;
                return buildRadioTrack(name, null, playing, allowClear);
            }
            return allowClear ? clearIfShown() : null;
        } catch (Throwable e) {
            return null;
        }
    }

    /**
     * Consulta {@code com.incall.proxy.media.MusicManager} del framework (música local USB/HDD) y extrae duración,
     * posición y carátula ID3 ({@code com.incall.proxy.media.ID3Util}, igual que S302LauncherTech).
     */
    private static NowPlaying.Track readMusicManager(Context c) {
        String src = rawSource();
        if (src != null && !"HDD".equals(src) && !"USB".equals(src)) return null;
        try {
            Class<?> cls = Class.forName("com.incall.proxy.media.MusicManager");
            Object mm = cls.getMethod("getInstance", Context.class).invoke(null, c.getApplicationContext());
            if (mm == null) return null;
            String path = (String) cls.getMethod("getPlayPath").invoke(mm);
            if (path == null || path.trim().length() == 0) return null;
            String title = clean((String) cls.getMethod("getID3Title", String.class).invoke(mm, path));
            String artist = clean((String) cls.getMethod("getID3Artist", String.class).invoke(mm, path));
            if (title == null) {
                int slash = path.lastIndexOf('/');
                String file = slash >= 0 ? path.substring(slash + 1) : path;
                int dot = file.lastIndexOf('.');
                title = clean(dot > 0 ? file.substring(0, dot) : file);
            }
            long dur = -1, pos = -1;
            try { dur = ((Number) cls.getMethod("duration").invoke(mm)).longValue(); } catch (Throwable ignored) { }
            try { pos = ((Number) cls.getMethod("position").invoke(mm)).longValue(); } catch (Throwable ignored) { }
            Object stObj = cls.getMethod("getPlayState").invoke(mm);
            int st = -1;
            if (stObj instanceof Enum<?>) {
                // MediaConstantsDef$PLAY_STATE: ordinal 3 = PLAYING (S302Launcher / S302LauncherTech)
                st = ((Enum<?>) stObj).ordinal() == 3 ? 1 : 2;
            }
            Bitmap art = loadLocalArt(c, path);
            return buildMusicTrack(title, artist, null, st, dur, pos, art, art != null, false);
        } catch (Throwable e) {
            return null;
        }
    }

    private static Bitmap loadLocalArt(Context c, String path) {
        if (path == null) return null;
        if (path.equals(lastArtPath)) return lastArt;
        Bitmap b = null;
        try {
            Class<?> id3Cls = Class.forName("com.incall.proxy.media.ID3Util");
            Object id3 = id3Cls.getConstructor(Context.class).newInstance(c.getApplicationContext());
            Object ok = id3Cls.getMethod("parseID3Info", String.class).invoke(id3, path);
            if (Boolean.TRUE.equals(ok)) {
                Object bmp = id3Cls.getMethod("getID3ArtWork").invoke(id3);
                if (bmp instanceof Bitmap) b = (Bitmap) bmp;
            }
        } catch (Throwable ignored) { }
        lastArtPath = path;
        lastArt = b;
        return b;
    }

    /** Lee metadatos actuales de Bluetooth A2DP/AVRCP directamente de {@code BtPhoneManager.getMetaData()}. */
    private static NowPlaying.Track readBtMetaData() {
        try {
            Object mgr = btManager();
            if (mgr == null) return null;
            Object meta = mgr.getClass().getMethod("getMetaData").invoke(mgr);
            return fromA2dpMetaData(meta);
        } catch (Throwable e) {
            return null;
        }
    }

    private static NowPlaying.Track fromA2dpMetaData(Object meta) {
        if (meta == null) return null;
        String src = rawSource();
        if (src != null && !"BTAUDIO".equals(src)) return null;
        try {
            String title = clean(strField(meta, "Title"));
            String artist = clean(strField(meta, "Artist"));
            String album = clean(strField(meta, "Album"));
            long dur = longField(meta, "Time");
            long pos = longField(meta, "Pos");
            int ps = intField(meta, "PlayStatus", -1);
            // AVRCP 1.3: 0 = STOPPED, 1 = PLAYING, 2 = PAUSED, 3 = FWD_SEEK, 4 = REW_SEEK
            int st = ps == 1 ? 1 : (ps == 0 || ps == 2) ? 2 : -1;
            if (title == null && artist == null && st < 0) return null;
            a2dpGot++;
            return buildMusicTrack(title, artist, album, st, dur, pos, null, false, false);
        } catch (Throwable e) {
            return null;
        }
    }

    /** Consulta {@code com.incall.proxy.radio.RadioManager#getRadioInfo()} (frecuencia FM/AM). */
    private static NowPlaying.Track readRadioManager(Boolean playingOverride) {
        try {
            Class<?> cls = Class.forName("com.incall.proxy.radio.RadioManager");
            Object rm = cls.getMethod("getInstance").invoke(null);
            if (rm == null) return null;
            Object info = cls.getMethod("getRadioInfo").invoke(rm);
            if (info == null) return null;
            int freq = intField(info, "frequent", 0);
            if (freq <= 0) return null;
            String label;
            if (freq >= 8750) {
                label = String.format(Locale.US, "FM %.1f MHz", freq / 100.0);
            } else {
                label = "AM " + freq + " KHz";
            }
            Boolean playing = playingOverride;
            if (playing == null) {
                Object st = objField(info, "state");
                if (st != null) {
                    String sn = String.valueOf(st).toUpperCase(Locale.US);
                    if (sn.contains("PLAY")) playing = true;
                    else if (sn.contains("PAUSE") || sn.contains("STOP") || sn.contains("MUTE")) playing = false;
                }
            }
            return buildRadioTrack(label, null, playing, false);
        } catch (Throwable e) {
            return null;
        }
    }

    private static NowPlaying.Track buildMusicTrack(String title, String artist, String album, int playState,
            long durationMs, long positionMs, Bitmap art, boolean artSet, boolean allowClear) {
        got++;
        lastAt = SystemClock.elapsedRealtime();
        if (playState == 100 || (title == null && artist == null)) {
            last = "detenido (estado " + playState + ")";
            return allowClear ? clearIfShown() : null;
        }
        shown = true;
        shownOrigin = "incall";
        NowPlaying.Track t = new NowPlaying.Track();
        t.origin = "incall";
        t.source = sourceLabel();
        t.title = title;
        t.artist = artist;
        t.album = album;
        if (durationMs > 0) t.durationMs = durationMs;
        if (positionMs >= 0) t.positionMs = positionMs;
        if (artSet) { t.art = art; t.artSet = true; }
        if (playState == 1) t.playing = true;
        else if (playState == 2 || playState == 0) t.playing = false;
        last = "«" + title + "» — " + artist
                + (t.playing == null ? "" : t.playing ? " · sonando" : " · en pausa")
                + " (" + t.source + ")";
        return t;
    }

    private static NowPlaying.Track buildRadioTrack(String station, String subtitle, Boolean playing, boolean allowClear) {
        got++;
        lastAt = SystemClock.elapsedRealtime();
        if (station == null) {
            return allowClear ? clearIfShown() : null;
        }
        shown = true;
        shownOrigin = "incall_radio";
        NowPlaying.Track t = new NowPlaying.Track();
        t.origin = "incall_radio";
        t.source = "Radio";
        t.title = station;
        t.artist = subtitle;
        t.playing = playing;
        last = "Radio · " + station + (playing == null ? "" : playing ? " · sonando" : " · en pausa");
        return t;
    }

    private static NowPlaying.Track clearIfShown() {
        if (!shown) return null;
        String orig = shownOrigin != null ? shownOrigin : "incall";
        shown = false;
        shownOrigin = null;
        NowPlaying.Track t = new NowPlaying.Track();
        t.origin = orig;
        t.source = "incall_radio".equals(orig) ? "Radio" : sourceLabel();
        t.clear = true;
        t.playing = false;
        return t;
    }

    // ── BtPhoneManager (estado BT de fábrica, poder y metadatos A2DP en vivo) ──

    private static Object btManager() {
        if (btMgr != null) return btMgr;
        try {
            Class<?> cls = Class.forName("com.incall.proxy.bt.BtPhoneManager");
            btMgr = cls.getMethod("getInstance").invoke(null);
            return btMgr;
        } catch (Throwable e) {
            return null;
        }
    }

    private static void registerBtListeners() {
        Object mgr = btManager();
        if (mgr == null) return;
        try {
            if (metaProxy == null) {
                Class<?> iface = Class.forName("com.incall.proxy.bt.BtPhoneManager$OnA2dpMetaDataChangedListener");
                metaProxy = Proxy.newProxyInstance(IncallMusic.class.getClassLoader(), new Class<?>[]{iface},
                        new InvocationHandler() {
                            public Object invoke(Object proxy, Method method, Object[] args) {
                                String n = method.getName();
                                if ("onMetaDataChanged".equals(n) && args != null && args.length > 0) {
                                    NowPlaying.Track t = fromA2dpMetaData(args[0]);
                                    NowPlaying.Listener l = activeListener;
                                    if (t != null && l != null) l.onTrack(t);
                                } else if ("hashCode".equals(n)) return System.identityHashCode(proxy);
                                else if ("equals".equals(n)) return proxy == (args != null && args.length > 0 ? args[0] : null);
                                else if ("toString".equals(n)) return "IncallA2dpMetaListener";
                                return null;
                            }
                        });
                mgr.getClass().getMethod("registerOnA2dpMetaDataChangedListener", iface).invoke(mgr, metaProxy);
            }
        } catch (Throwable ignored) {
            metaProxy = null;
        }
        try {
            if (a2dpProxy == null) {
                Class<?> iface = Class.forName("com.incall.proxy.bt.BtPhoneManager$OnA2dpConnectedListener");
                a2dpProxy = Proxy.newProxyInstance(IncallMusic.class.getClassLoader(), new Class<?>[]{iface},
                        new InvocationHandler() {
                            public Object invoke(Object proxy, Method method, Object[] args) {
                                String n = method.getName();
                                if ("onA2dpConnectionChanged".equals(n) && args != null && args.length > 0
                                        && args[0] instanceof Number) {
                                    int st = ((Number) args[0]).intValue();
                                    if (st == 0 && "incall".equals(shownOrigin) && "BTAUDIO".equals(rawSource())) {
                                        NowPlaying.Track t = clearIfShown();
                                        NowPlaying.Listener l = activeListener;
                                        if (t != null && l != null) l.onTrack(t);
                                    }
                                } else if ("hashCode".equals(n)) return System.identityHashCode(proxy);
                                else if ("equals".equals(n)) return proxy == (args != null && args.length > 0 ? args[0] : null);
                                else if ("toString".equals(n)) return "IncallA2dpConnListener";
                                return null;
                            }
                        });
                mgr.getClass().getMethod("registerOnA2dpConnectedListener", iface).invoke(mgr, a2dpProxy);
            }
        } catch (Throwable ignored) {
            a2dpProxy = null;
        }
    }

    private static void unregisterBtListeners() {
        Object mgr = btMgr;
        if (mgr == null) return;
        try {
            if (metaProxy != null) {
                Class<?> iface = Class.forName("com.incall.proxy.bt.BtPhoneManager$OnA2dpMetaDataChangedListener");
                mgr.getClass().getMethod("unregisterOnA2dpMetaDataChangedListener", iface).invoke(mgr, metaProxy);
            }
        } catch (Throwable ignored) { }
        try {
            if (a2dpProxy != null) {
                Class<?> iface = Class.forName("com.incall.proxy.bt.BtPhoneManager$OnA2dpConnectedListener");
                mgr.getClass().getMethod("unregisterOnA2dpConnectedListener", iface).invoke(mgr, a2dpProxy);
            }
        } catch (Throwable ignored) { }
        metaProxy = null;
        a2dpProxy = null;
    }

    /**
     * Estado del Bluetooth vía {@code BtPhoneManager} (nFore/Coagent):
     * 0 = apagado, 1 = encendido sin dispositivo, 2 = conectado (HFP o A2DP), -1 = no disponible.
     */
    static int btState() {
        if (!present) return -1;
        Object mgr = btManager();
        if (mgr == null) return -1;
        try {
            int pwr = ((Number) mgr.getClass().getMethod("getBtPowerStatus").invoke(mgr)).intValue();
            if (pwr != 12) return 0; // BluetoothAdapter.STATE_ON == 12 (como en BluetoothViewWithA2dp)
            int hfp = ((Number) mgr.getClass().getMethod("getHfpConnectStatus").invoke(mgr)).intValue();
            int a2dp = ((Number) mgr.getClass().getMethod("getA2dpConnectStatus").invoke(mgr)).intValue();
            return (hfp == 2 || a2dp == 2) ? 2 : 1; // STATE_CONNECTED == 2
        } catch (Throwable e) {
            return -1;
        }
    }

    /** Enciende o apaga el Bluetooth de fábrica vía {@code BtPhoneManager#setBtPower(boolean)}. */
    static boolean setBtPower(boolean on) {
        if (!present) return false;
        Object mgr = btManager();
        if (mgr == null) return false;
        try {
            mgr.getClass().getMethod("setBtPower", boolean.class).invoke(mgr, on);
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    /** Estado de CarPlay integrado de fábrica vía {@code CarPlayManager#getCarPlayStatus()}. */
    static boolean carPlayActive() {
        if (!present) return false;
        try {
            Class<?> cls = Class.forName("com.incall.proxy.carplay.CarPlayManager");
            Object cm = cls.getMethod("getInstance").invoke(null);
            if (cm == null) return false;
            return Boolean.TRUE.equals(cls.getMethod("getCarPlayStatus").invoke(cm));
        } catch (Throwable e) {
            return false;
        }
    }

    static String rawSource() {
        try {
            Class<?> cls = Class.forName("com.incall.proxy.source.SourceManager");
            Object sm = cls.getMethod("getInstance").invoke(null);
            if (sm == null) return null;
            Object id = cls.getMethod("getCurrentSource").invoke(sm);
            return id != null ? String.valueOf(id) : null;
        } catch (Throwable e) {
            return null;
        }
    }

    private static String sourceLabel() {
        return "BTAUDIO".equals(rawSource()) ? "Bluetooth" : "Música";
    }

    private static String clean(String s) {
        if (s == null) return null;
        String t = s.trim();
        if (t.length() == 0 || "Not Provided".equalsIgnoreCase(t)
                || "unknown".equalsIgnoreCase(t) || "<unknown>".equalsIgnoreCase(t)) return null;
        return t;
    }

    private static Object objField(Object o, String name) {
        try { Field f = o.getClass().getField(name); return f.get(o); }
        catch (Throwable e) { return null; }
    }

    private static String strField(Object o, String name) {
        Object v = objField(o, name);
        return v instanceof String ? (String) v : null;
    }

    private static int intField(Object o, String name, int def) {
        Object v = objField(o, name);
        return v instanceof Number ? ((Number) v).intValue() : def;
    }

    private static long longField(Object o, String name) {
        Object v = objField(o, name);
        return v instanceof Number ? ((Number) v).longValue() : -1;
    }

    /**
     * Envía un botón a {@code com.incall.apps.music} o {@code com.incall.apps.radio}.
     * which: 1 siguiente, -1 anterior, 0 play/pausa.
     */
    static boolean command(Context c, int which, boolean playing, boolean radio) {
        if (!check(c)) return false;
        String src = rawSource();
        if ("BTPHONE".equals(src)) return false; // llamada activa (igual que S302Launcher)
        boolean toRadio = radio || (!shown && "TUNER".equals(src));
        String action;
        String pkg;
        if (toRadio) {
            action = which > 0 ? CMD_RADIO_NEXT : which < 0 ? CMD_RADIO_PRE : (playing ? CMD_RADIO_PAUSE : CMD_RADIO_PLAY);
            pkg = RADIO_PKG;
        } else {
            action = which > 0 ? CMD_NEXT : which < 0 ? CMD_PRE : (playing ? CMD_PAUSE : CMD_PLAY);
            pkg = PKG;
        }
        try {
            Intent i = new Intent(action);
            i.setPackage(pkg);
            c.sendBroadcast(i);
            cmdSent++;
            BtBridge.log("Incall: botón " + (which > 0 ? "siguiente" : which < 0 ? "anterior" : playing ? "pausa" : "play")
                    + " (" + action + ")");
            return true;
        } catch (Throwable e) {
            return false;
        }
    }

    static String report() {
        if (!present) return "Pantalla Changan / Incall (com.incall.apps.music): no aplica";
        String src = rawSource();
        int bt = btState();
        String btTxt = bt == 2 ? "conectado" : bt == 1 ? "encendido" : bt == 0 ? "apagado" : "n/d";
        return "Pantalla Changan / Incall (com.incall.apps.music): " + got + " avisos (A2DP directo: " + a2dpGot + ")"
                + (lastAt > 0 ? ", el último hace " + ((SystemClock.elapsedRealtime() - lastAt) / 1000) + " s: " + last : "")
                + "\n  fuente: " + (src != null ? src : "n/d") + " · BT: " + btTxt
                + " · CarPlay: " + (carPlayActive() ? "activo" : "no")
                + (cmdSent > 0 ? " · botones enviados: " + cmdSent : "");
    }

    /**
     * Sonda de hardware del tablero (instrument cluster): pantallas Android (HDMI/LVDS), framebuffers,
     * ds949_ctrl, SettingManager, DualInteractiveManager, interfaces de red y CanManager. Solo lectura.
     */
    static String clusterProbe(Context c) {
        if (!present) return "";
        StringBuilder sb = new StringBuilder();
        sb.append("=== Sonda de tablero Changan S302 ===\n");
        // 1. Pantallas Android (DisplayManager)
        sb.append("Displays (API ").append(Build.VERSION.SDK_INT).append("):\n");
        if (Build.VERSION.SDK_INT >= 17) {
            try {
                DisplayManager dm = (DisplayManager) c.getSystemService(Context.DISPLAY_SERVICE);
                if (dm != null) {
                    Display[] all = dm.getDisplays();
                    sb.append("  total=").append(all.length);
                    Display[] pres = dm.getDisplays(DisplayManager.DISPLAY_CATEGORY_PRESENTATION);
                    sb.append(" presentation=").append(pres.length).append('\n');
                    for (Display d : all) {
                        Point sz = new Point(), real = new Point();
                        DisplayMetrics m = new DisplayMetrics();
                        try { d.getSize(sz); } catch (Throwable ignored) { }
                        try { d.getRealSize(real); } catch (Throwable ignored) { }
                        try { d.getRealMetrics(m); } catch (Throwable ignored) { }
                        sb.append("  #").append(d.getDisplayId())
                          .append(" \"").append(d.getName()).append("\" ")
                          .append(sz.x).append('x').append(sz.y)
                          .append(" (real ").append(real.x).append('x').append(real.y).append(") ")
                          .append(m.densityDpi).append("dpi ")
                          .append(Math.round(d.getRefreshRate())).append("Hz flags=0x")
                          .append(Integer.toHexString(d.getFlags()))
                          .append(" valid=").append(d.isValid()).append('\n');
                    }
                }
            } catch (Throwable e) {
                sb.append("  error: ").append(e).append('\n');
            }
        }
        // 2. SettingManager (clusterStatus, carType, customerId)
        sb.append("SettingManager: ");
        try {
            Class<?> cls = Class.forName("com.incall.proxy.setting.SettingManager");
            Object sm = cls.getMethod("getInstance").invoke(null);
            Object cs = invokeOpt(sm, "getClusterStatus");
            Object ct = invokeOpt(sm, "getCurCarType");
            Object cid = invokeOpt(sm, "getCustomerId");
            sb.append("clusterStatus=").append(cs).append(" carType=").append(ct).append(" customerId=").append(cid).append('\n');
        } catch (Throwable e) {
            sb.append("error ").append(e.getClass().getSimpleName()).append('\n');
        }
        // 3. DualInteractiveManager (versión, tema, métodos disponibles)
        sb.append("DualInteractiveManager: ");
        try {
            Class<?> cls = Class.forName("com.incall.proxy.dualinteractive.DualInteractiveManager");
            Object dm = cls.getMethod("getInstance").invoke(null);
            sb.append("version=").append(invokeOpt(dm, "getClusterVersion"))
              .append(" ipTheme=").append(invokeOpt(dm, "getIPTheme"))
              .append(" autoTheme=").append(invokeOpt(dm, "getAutoTheme"))
              .append(" autoFullScreen=").append(invokeOpt(dm, "getAutoFullScreen")).append('\n');
            sb.append("  methods:");
            for (Method m : cls.getDeclaredMethods()) sb.append(' ').append(m.getName());
            sb.append('\n');
        } catch (Throwable e) {
            sb.append("error ").append(e.getClass().getSimpleName()).append('\n');
        }
        // 4. HDMI→LVDS (ds949_ctrl) y framebuffers (/sys/class/graphics/fb*)
        sb.append("ds949_ctrl: ").append(readSysFile("/sys/class/mxc_hdmi/mxc_hdmi/ds949_ctrl")).append('\n');
        sb.append("Framebuffers:\n");
        for (int i = 0; i <= 5; i++) {
            File dir = new File("/sys/class/graphics/fb" + i);
            if (!dir.exists()) continue;
            sb.append("  fb").append(i)
              .append(" name=").append(readSysFile("/sys/class/graphics/fb" + i + "/name"))
              .append(" size=").append(readSysFile("/sys/class/graphics/fb" + i + "/virtual_size"))
              .append(" mode=").append(readSysFile("/sys/class/graphics/fb" + i + "/mode"))
              .append(" blank=").append(readSysFile("/sys/class/graphics/fb" + i + "/blank")).append('\n');
        }
        // 5. Interfaces de red (para confirmar red Ethernet 192.168.2.x hacia el cluster)
        sb.append("Network IPv4:");
        try {
            Enumeration<NetworkInterface> nis = NetworkInterface.getNetworkInterfaces();
            while (nis != null && nis.hasMoreElements()) {
                NetworkInterface ni = nis.nextElement();
                Enumeration<InetAddress> addrs = ni.getInetAddresses();
                while (addrs.hasMoreElements()) {
                    InetAddress a = addrs.nextElement();
                    if (a instanceof Inet4Address && !a.isLoopbackAddress()) {
                        sb.append(' ').append(ni.getName()).append('=').append(a.getHostAddress());
                    }
                }
            }
        } catch (Throwable e) {
            sb.append(" error ").append(e.getClass().getSimpleName());
        }
        sb.append('\n');
        // 6. CanManager (señales disponibles desde CAN)
        sb.append("CanManager:\n");
        try {
            Class<?> cls = Class.forName("com.incall.proxy.can.CanManager");
            Object cm = cls.getMethod("getInstance").invoke(null);
            sb.append("  power=").append(invokeOpt(cm, "getPowerStatus")).append('\n');
            for (String m : new String[]{"getEcuInfo", "getCarComputerInfo", "getDoorInfo", "getTpmsInfo", "getAirConditionInfo", "getMaintainInfo"}) {
                Object v = invokeOpt(cm, m);
                sb.append("  ").append(m).append('=').append(v == null ? "null" : dumpFields(v)).append('\n');
            }
        } catch (Throwable e) {
            sb.append("  error ").append(e.getClass().getSimpleName()).append('\n');
        }
        return sb.toString();
    }

    private static Object invokeOpt(Object target, String method) {
        if (target == null) return "null";
        try { return target.getClass().getMethod(method).invoke(target); }
        catch (Throwable e) { return "err:" + e.getClass().getSimpleName(); }
    }

    private static String dumpFields(Object o) {
        StringBuilder sb = new StringBuilder("{");
        int n = 0;
        for (Field f : o.getClass().getFields()) {
            if (n >= 16) { sb.append("..."); break; }
            try {
                if (n++ > 0) sb.append(", ");
                sb.append(f.getName()).append('=').append(f.get(o));
            } catch (Throwable ignored) { }
        }
        return sb.append('}').toString();
    }

    private static String readSysFile(String path) {
        BufferedReader br = null;
        try {
            File f = new File(path);
            if (!f.exists()) return "(no existe)";
            br = new BufferedReader(new FileReader(f));
            String line = br.readLine();
            if (line == null) return "(vacío)";
            line = line.trim();
            return line.length() > 120 ? line.substring(0, 120) : line;
        } catch (Throwable e) {
            return "(err:" + e.getClass().getSimpleName() + ")";
        } finally {
            try { if (br != null) br.close(); } catch (Throwable ignored) { }
        }
    }
}
