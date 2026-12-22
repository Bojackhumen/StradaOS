/* StradaOS · lo propio de la portada: botón flotante, colores, antes/después, compartir, aviso de navegadores internos y descarga directa. */
(function(){
var REPO='lordnordic-debug/StradaOS', SITE='https://stradaos.org/';
var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- Botón flotante del celular: se esconde cuando ya se ve otro botón de descarga ---- */
var fab=$('#fab'),vistos=[];
function onScroll(){fab.classList.toggle('on',window.scrollY>500&&!vistos.length)}
if('IntersectionObserver' in window){var dio=new IntersectionObserver(function(es){es.forEach(function(e){var i=vistos.indexOf(e.target);if(e.isIntersecting){if(i<0)vistos.push(e.target)}else if(i>=0)vistos.splice(i,1)});onScroll()});$$('main .btn-dl,.qr-card .btn-a,.btn-k,.gale-p').forEach(function(b){dio.observe(b)})}
addEventListener('scroll',onScroll,{passive:true});onScroll();

/* ---- Colores de acento: pintan el tema Clásico de la vitrina ---- */
var ACC=[['StradaOS','#FE3211'],['Rojo','#E3262F'],['Naranja','#FF7A1A'],['Amarillo','#F5B800'],['Verde','#2DBE6C'],['Turquesa','#14B8B0'],['Azul','#2F7CF6'],['Morado','#8E5CF7'],['Rosa','#E8457C'],['Plata','#9AA3AF']],pal=$('#palette');
ACC.forEach(function(a,i){var b=document.createElement('button');b.type='button';b.style.setProperty('--c',a[1]);b.title=a[0];b.setAttribute('aria-label',a[0]);if(!i)b.className='on';
 b.addEventListener('click',function(){$$('button',pal).forEach(function(x){x.classList.toggle('on',x===b)});var t=$('.tienda');if(!t||!t._v)return;if(t._v.tema!=='clasico')$('[data-tm=clasico]',t).click();t._v.escena('inicio');t._v.r.style.setProperty('--ac',a[1]);
  var r=t.getBoundingClientRect();if(r.top<-80||r.bottom<200)t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'})});pal.appendChild(b)});

/* ---- Antes / después ---- */
var ba=$('#ba'),rng=$('input',ba);
function setP(v){ba.style.setProperty('--p',v+'%');rng.value=v}
rng.addEventListener('input',function(){setP(rng.value)});
if('IntersectionObserver' in window&&!reduce){var done=false;new IntersectionObserver(function(es,o){es.forEach(function(e){if(e.isIntersecting&&!done){done=true;o.disconnect();var t0=null;
 (function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/2200),v=50+42*Math.sin(p*Math.PI*1.5)*(1-p*.6);setP(p<1?v:50);if(p<1)requestAnimationFrame(f)})(performance.now())}})},{threshold:.5}).observe(ba)}

/* ---- Avisos de error: la tarjeta que se toca pasa al frente ---- */
var frente=5;$$('#problema .av,#problema .fix').forEach(function(c){c.addEventListener('click',function(){c.style.zIndex=++frente})});

/* ---- Compartir ---- */
function shareMsg(){return I18N.T('Mira esta app gratis para revivir la pantalla Android del carro:')+' '+SITE}
function wa(){$('#shWa').href='https://wa.me/?text='+encodeURIComponent(shareMsg())}wa();document.addEventListener('langchange',wa);
$('#shFb').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(SITE);
$('#shCp').addEventListener('click',function(){var b=this;function ok(){b.textContent=I18N.T('¡Copiado!');setTimeout(function(){b.textContent=I18N.T('Copiar enlace')},1800)}
 if(navigator.clipboard)navigator.clipboard.writeText(SITE).then(ok,ok);else{var t=document.createElement('textarea');t.value=SITE;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove();ok()}});


/* ---- Navegadores internos (Facebook, Instagram, Messenger, TikTok…) ---- */
(function(){
 var ua=navigator.userAgent||'',m=ua.match(/FBAN|FBAV|FB_IAB|FBIOS|Instagram|Messenger|MessengerLite|musical_ly|BytedanceWebview|TikTok|Snapchat|Line\/|Twitter/i);
 if(!m&&!/[?&]iab=1/.test(location.search))return;
 var name=!m?I18N.T('esta app'):/Instagram/i.test(m[0])?'Instagram':/Messenger/i.test(m[0])?'Messenger':/musical_ly|Bytedance|TikTok/i.test(m[0])?'TikTok':/Snapchat/i.test(m[0])?'Snapchat':/Line/i.test(m[0])?'LINE':/Twitter/i.test(m[0])?'X':'Facebook';
 $$('[data-iabname]').forEach(function(e){e.textContent=name});
 var box=$('#iab'),bar=$('#iabBar'),pending=null,android=/Android/i.test(ua);
 bar.classList.add('on');document.body.classList.add('has-iab');
 var url=location.href.split('#')[0];
 var chrome=$('#iabChrome');
 if(android){chrome.href='intent://'+url.replace(/^https?:\/\//,'')+'#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url='+encodeURIComponent(url)+';end'}
 else{chrome.style.display='none'}
 function open(){box.classList.add('on')}
 function close(){box.classList.remove('on')}
 $('#iabBarBtn').addEventListener('click',open);
 box.addEventListener('click',function(e){if(e.target===box)close()});
 $('#iabCopy').addEventListener('click',function(){var b=this;function ok(){b.textContent=I18N.T('¡Copiado! Pégalo en Chrome');setTimeout(function(){b.textContent=I18N.T('Copiar enlace')},2500)}
  if(navigator.clipboard)navigator.clipboard.writeText(url).then(ok,ok);else{var t=document.createElement('textarea');t.value=url;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove();ok()}});
 $('#iabSkip').addEventListener('click',function(){close();if(pending)location.href=pending});
 $$('[data-dl]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();pending=a.href;open()})});
})();
/* ---- Descarga directa: el APK de la última versión ---- */
fetch('https://api.github.com/repos/'+REPO+'/releases/latest',{headers:{Accept:'application/vnd.github+json'}}).then(function(r){if(!r.ok)throw r.status;return r.json()}).then(function(r){
 var apk=(r.assets||[]).filter(function(a){return /^StradaOS-\d.*\.apk$/i.test(a.name)})[0]||(r.assets||[]).filter(function(a){return /\.apk$/i.test(a.name)})[0];if(!apk)return;
 var mb=(apk.size/1048576).toLocaleString(document.documentElement.lang,{minimumFractionDigits:1,maximumFractionDigits:1}),v=(r.tag_name||'').replace(/^v/i,'');
 $$('[data-dl]').forEach(function(a){a.href=apk.browser_download_url});
 $$('[data-dlmeta]').forEach(function(s){s.textContent='v'+v+' · APK · '+mb+' MB'});
}).catch(function(){});
})();
