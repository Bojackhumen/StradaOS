/* StradaOS · vistas en vivo de los temas (sin librerías).
   <div data-vivo="aurora" data-modo="oscuro"></div>  → una pantalla de 1024×600 que se mueve sola.
   <div data-tienda></div>                            → la vitrina: pestañas, pantalla, escenas y descripción de cada tema.
   La ciudad del mapa, la ruta, las canciones, los artistas y las carátulas son inventados: no usan mapas ni música reales.
   <div data-pieza>…</div>                            → un bloque propio con las mismas piezas vivas (mapa, reloj, carátula).
   Los textos están en vivo-textos.js y los íconos en iconos.js. Solo se anima lo que está a la vista. */
(function(){
'use strict';
var BASE=(function(){var s=document.currentScript;return s?s.src.replace(/vivo\.js.*$/,''):'/'})();
var IMG=BASE+'img/vivo/';
var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function sitio(){return document.documentElement.getAttribute('data-tema')==='claro'?'claro':'oscuro'}
function lang(){var l=(document.documentElement.lang||'es').slice(0,2);return VTXT[l]?l:'en'}
function t(k){var d=VTXT[lang()];return d[k]!=null?d[k]:(VTXT.en[k]!=null?VTXT.en[k]:k)}

/* ───────── ciudad inventada, periódica (se repite cada W) ───────── */
var W=1400,TAU=Math.PI*2;
function onda(a,k,f){return function(u){return a*Math.sin(u/W*TAU*k+f)+a*.35*Math.sin(u/W*TAU*(k+2)+f*2.3)}}
var VX=[150,480,830,1190],HY=[110,450,790,1130];
var VF=[onda(34,1,.4),onda(26,2,1.7),onda(40,1,3.1),onda(22,2,5)],HF=[onda(28,1,2.2),onda(38,1,4.4),onda(20,2,.9),onda(32,1,5.6)];
function md(i,n){return((i%n)+n)%n}
function vx(i,y){return VX[md(i,4)]+W*Math.floor(i/4)+VF[md(i,4)](y)}
function hy(j,x){return HY[md(j,4)]+W*Math.floor(j/4)+HF[md(j,4)](x)}
function nodo(i,j){var x=vx(i,0),y=hy(j,x);for(var k=0;k<8;k++){x=vx(i,y);y=hy(j,x)}return[x,y]}
var RUTA=[[0,0],[0,-2],[1,-2],[1,-5],[2,-5],[2,-6],[4,-6],[4,-8]],CRUCES=[];
var P=(function(){
  var p=[],i,a,b,A,B,k,n;
  for(i=0;i<RUTA.length-1;i++){a=RUTA[i];b=RUTA[i+1];A=nodo(a[0],a[1]);B=nodo(b[0],b[1]);
    n=Math.round(Math.max(Math.abs(B[0]-A[0]),Math.abs(B[1]-A[1]))/4);
    for(k=0;k<n;k++){var f=k/n;if(a[0]===b[0]){var y=A[1]+(B[1]-A[1])*f;p.push([vx(a[0],y),y])}else{var x=A[0]+(B[0]-A[0])*f;p.push([x,hy(a[1],x)])}}
    if(i<RUTA.length-2)CRUCES.push(p.length)}
  var N=p.length,dx=W,dy=-2*W;
  function at(q){var m=md(q,N),v=Math.floor(q/N);return[p[m][0]+dx*v,p[m][1]+dy*v]}
  var o=[],r=9;for(i=0;i<N;i++){var sx=0,sy=0;for(k=-r;k<=r;k++){var c=at(i+k);sx+=c[0];sy+=c[1]}o.push([sx/(2*r+1),sy/(2*r+1)])}
  return{n:N,p:o,dx:dx,dy:dy}})();
function pt(q){var i=Math.floor(q),f=q-i,a=pt0(i),b=pt0(i+1);return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
function pt0(i){var m=md(i,P.n),v=Math.floor(i/P.n),c=P.p[m];return[c[0]+P.dx*v,c[1]+P.dy*v]}
var GIROS=['der','izq','der','izq','der','izq','der'].slice(0,CRUCES.length);
var CALLES=['h2','v1','h3','v2','h2','v0'];

var PAL={
 oscuro:{f:'#1B1E24',b:'#1E222A',e:'#262B35',p:'#1C3A2B',w:'#15314D',c1:'#3A4250',c2:'#525C6E',av:'#A27C38',l:'#9AA1AD',h:'rgba(16,18,22,.75)'},
 claro:{f:'#ECEAE4',b:'#F6F4EF',e:'#E9E5DC',p:'#CBE6C4',w:'#A9D3EA',c1:'#FFFFFF',c2:'#FFFFFF',av:'#FBD27A',l:'#5D6470',h:'rgba(255,255,255,.85)'},
 gris:{f:'#17181B',b:'#1A1C1F',e:'#22252A',p:'#1B2820',w:'#18232E',c1:'#34383E',c2:'#4B5058',av:'#5A5F68',l:'#8D929A',h:'rgba(16,17,19,.75)'},
 plata:{f:'#E4E6EA',b:'#F1F2F5',e:'#E7E9ED',p:'#DCE7DD',w:'#CFDCE7',c1:'#FFFFFF',c2:'#FFFFFF',av:'#FFFFFF',l:'#7A818C',h:'rgba(255,255,255,.85)'},
 azul:{f:'#0C1730',b:'#0F1C3A',e:'#152648',p:'#10363F',w:'#0B2B66',c1:'#2A4175',c2:'#3D5A97',av:'#86784A',l:'#8FA5CF',h:'rgba(8,16,36,.75)'},
 cielo:{f:'#C9DCEE',b:'#DCEAF7',e:'#CFE0F0',p:'#C4E2D2',w:'#9CC6EA',c1:'#F4F9FF',c2:'#FFFFFF',av:'#FFE3A6',l:'#51698A',h:'rgba(255,255,255,.8)'},
 mar:{f:'#0E1E26',b:'#11242C',e:'#17303A',p:'#143B33',w:'#0A3148',c1:'#2C4B57',c2:'#40697A',av:'#7D7244',l:'#8FB0B8',h:'rgba(8,20,26,.75)'}};
var losas={};
function losa(k){
  if(losas[k])return losas[k];
  var c=PAL[k],cv=document.createElement('canvas'),g,i,j,x,y,s=7;cv.width=cv.height=W;g=cv.getContext('2d');
  function rnd(){s=(s*16807)%2147483647;return s/2147483647}
  g.fillStyle=c.b;g.fillRect(0,0,W,W);
  // edificios
  g.fillStyle=c.e;for(i=0;i<620;i++){x=rnd()*W;y=rnd()*W;var w=14+rnd()*30,h=12+rnd()*26;g.save();g.translate(x,y);g.rotate((rnd()-.5)*.25);g.fillRect(-w/2,-h/2,w,h);g.restore()}
  function linea(fn,v,an,col,desde,hasta){g.strokeStyle=col;g.lineWidth=an;g.lineCap='butt';for(var o=-1;o<=1;o++){g.beginPath();for(var u=(desde||0)-10;u<=(hasta||W)+10;u+=10){var q=fn(u)+o*W;v?(u?g.lineTo(q,u):g.moveTo(q,u)):(u?g.lineTo(u,q):g.moveTo(u,q))}g.stroke()}}
  // parques y río
  g.fillStyle=c.p;[[250,210,170,150],[930,560,210,120],[560,1010,190,90],[1240,880,120,170]].forEach(function(r){g.beginPath();g.moveTo(r[0]+24,r[1]);g.arcTo(r[0]+r[2],r[1],r[0]+r[2],r[1]+r[3],30);g.arcTo(r[0]+r[2],r[1]+r[3],r[0],r[1]+r[3],46);g.arcTo(r[0],r[1]+r[3],r[0],r[1],30);g.arcTo(r[0],r[1],r[0]+r[2],r[1],40);g.fill()});
  linea(function(u){return 640+onda(60,1,1)(u)},0,62,c.w);
  // calles menores
  for(i=0;i<4;i++){[.25,.5,.75].forEach(function(f,n){
    linea(function(u){return vx(i,u)*(1-f)+vx(i+1,u)*f+(n-1)*10*Math.sin(u/W*TAU*3+i)},1,6,c.c1);
    linea(function(u){return hy(i,u)*(1-f)+hy(i+1,u)*f+(n-1)*9*Math.sin(u/W*TAU*2+i*2)},0,6,c.c1)})}
  // avenida diagonal
  g.strokeStyle=c.av;g.lineWidth=20;for(i=-1;i<=1;i++){g.beginPath();for(j=-10;j<=W+10;j+=10){x=j;y=W-j+90*Math.sin(j/W*TAU+.6)+i*W+60;j<0?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
  // principales
  for(i=0;i<4;i++){(function(i){linea(function(u){return vx(i,u)},1,i===2?17:14,c.c2);linea(function(u){return hy(i,u)},0,i===1?17:14,c.c2)})(i)}
  return losas[k]=cv}
var ROTULOS=(function(){var r=[],i;for(i=0;i<4;i++){[.2,.62].forEach(function(f){var y=W*f+i*40;r.push([vx(i,y),y,'v'+i,Math.atan2(20,vx(i,y+10)-vx(i,y-10))]);var x=W*(f+.12)+i*30;r.push([x,hy(i,x),'h'+i,Math.atan2(hy(i,x+10)-hy(i,x-10),20)])})}return r})();

/* ───────── estado común ───────── */
var DISCOS=[{t:'Luces de la Novena',a:'Luna de Asfalto',d:218,c:1,k:'#ff5a36'},{t:'Marea Eléctrica',a:'Coral Voltaje',d:194,c:2,k:'#14b8a6'},{t:'Kilómetro Cero',a:'Motel Zafiro',d:241,c:3,k:'#e0525a'},{t:'Órbita Lenta',a:'Motel Zafiro',d:205,c:4,k:'#6b7bff'}];
var S={q:60,v:48,ang:0,n:0,pos:64,son:true,giro:0,vol:33};
function mmss(s){s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
function paso(dt){
  var m=md(S.q,P.n),d=1e9,g=0,i,c;for(i=0;i<CRUCES.length;i++){c=CRUCES[i]-m;if(c<-14)c+=P.n;if(c<d){d=c;g=i}}
  S.giro=g;S.dg=Math.max(0,d*4*1.9);
  var ob=d<70&&d>-14?22+Math.max(0,d)*.55:Math.min(92,58+18*Math.sin(S.q/90)+10*Math.sin(S.q/37));
  S.v+=(ob-S.v)*Math.min(1,dt*(ob<S.v?1.5:.7));
  S.q+=S.v*.62*dt/4;
  var a=pt(S.q-4),b=pt(S.q+7);var an=Math.atan2(b[0]-a[0],-(b[1]-a[1]));var df=an-S.ang;while(df>Math.PI)df-=TAU;while(df<-Math.PI)df+=TAU;S.ang+=df*Math.min(1,dt*5);
  if(S.son){S.pos+=dt;if(S.pos>=DISCOS[S.n].d||S.pos-S.ini>13&&S.auto!==false)pista(1)}
}
S.ini=S.pos;
function pista(d){S.n=md(S.n+d,DISCOS.length);S.pos=S.ini=20+Math.floor(DISCOS[S.n].d*.28);vivos.forEach(function(v){v.disco()})}
function hora(){var d=new Date(),h=d.getHours(),m=('0'+d.getMinutes()).slice(-2);var l=lang();
  if(l==='fr'||l==='it'||l==='pt'||l==='tr')return{h:('0'+h).slice(-2)+':'+m,s:''};return{h:(h%12||12)+':'+m,s:l==='es'?(h<12?'a. m.':'p. m.'):l==='ar'?(h<12?'ص':'م'):(h<12?'AM':'PM')}}
function fecha(o){try{return new Date().toLocaleDateString(lang()==='ar'?'ar-u-nu-latn':document.documentElement.lang||'es',o)}catch(e){return''}}
function saludo(){var h=new Date().getHours();return t(h<12?'dia':h<19?'tarde':'noche')}

/* ───────── piezas ───────── */
function I(n,s,st){return ico(n,s,st)}
function c(l,tp,w,h,cl,inn,st){return'<div class="'+(cl||'')+'" style="left:'+l+'px;top:'+tp+'px;width:'+w+'px;height:'+h+'px;'+(st||'')+'">'+(inn||'')+'</div>'}
function mapa(l,tp,w,h,cl,o,inn,st){o=o||{};o.w=o.w||w;o.h=o.h||h;return c(l,tp,w,h,'mapa '+(cl||''),'<canvas data-mapa=\''+JSON.stringify(o)+'\' width="'+o.w+'" height="'+o.h+'" style="width:'+o.w+'px;height:'+o.h+'px;margin:'+(-o.h/2)+'px 0 0 '+(-o.w/2)+'px"></canvas>'+(inn||''),st)}
function cov(cl,st){return'<div class="cov '+(cl||'')+'" data-cov style="'+(st||'')+'"></div>'}
function b(k,cl,tag){tag=tag||'span';return'<'+tag+' data-b="'+k+'" class="'+(cl||'')+'"></'+tag+'>'}
function ctl(g,p){return'<div class="ctl">'+'<button type="button" class="tc" data-a="ant" aria-label="⏮">'+I('skip_previous',g)+'</button><button type="button" class="tp" data-a="play" aria-label="⏯" style="width:'+p+'px;height:'+p+'px"><span data-pl>'+I('pause',p*.52)+'</span></button><button type="button" class="tc" data-a="sig" aria-label="⏭">'+I('skip_next',g)+'</button></div>'}
function barra(ola){return'<div class="bar'+(ola?' ola':'')+'"><i data-w></i><u data-x></u></div>'}
function aa(cl){return'<div class="aa '+(cl||'')+'"><div class="aab on">'+I('navigation',26)+'<div><b>Android Auto</b><small>'+t('usb')+'</small></div></div><div class="aab">'+I('phone_iphone',26)+'<div><b>CarPlay</b><small>'+t('adap')+'</small></div></div></div>'}
var DOCK=['radio','bluetooth','photo_camera','public','folder','settings','apps'],DT=['radio','bt','cam','nav','arch','aj','apps'];
function dock(s,rot){return DOCK.map(function(n,i){return'<div class="dk"><span class="di">'+I(n,s)+'</span>'+(rot?'<small>'+t(DT[i])+'</small>':'')+'</div>'}).join('')}
var MANT=[['verified_user','m1','16 '+'%d',.93,'w'],['air','m2','1.800 km',.8,'w'],['water_drop','m3','800 km',.45,''],['local_car_wash','m4','5 %d',.6,'']];
function mv(i){return MANT[i][2].replace('%d',t('dias'))}
function pol(cx,cy,r,a){a=a*Math.PI/180;return[(cx+r*Math.cos(a)).toFixed(1),(cy+r*Math.sin(a)).toFixed(1)]}
function arco(cx,cy,r,a0,a1){var p=pol(cx,cy,r,a0),q=pol(cx,cy,r,a1);return'M'+p[0]+' '+p[1]+'A'+r+' '+r+' 0 '+(a1-a0>180?1:0)+' 1 '+q[0]+' '+q[1]}
/* reloj de aguja: a0=ángulo de 0, sw=barrido, mx=máximo */
function dial(s,o){o=o||{};var a0=o.a0||150,sw=o.sw||240,mx=o.mx||200,r=s/2,R=r-(o.pad||8),h='',i,a,p,q,paso=o.paso||20;
  h+='<svg class="dial '+(o.cl||'')+'" viewBox="0 0 '+s+' '+s+'" width="'+s+'" height="'+s+'">';
  if(o.sector)h+='<path class="sec" data-sec=\'['+[r,R-3,a0,sw,mx]+']\'/>';
  h+='<path class="tr" d="'+arco(r,r,R,a0,a0+sw)+'" style="stroke-width:'+(o.g||4)+'"/>';
  if(o.arc)h+='<path class="ar" data-arc="'+mx+'" pathLength="100" d="'+arco(r,r,R,a0,a0+sw)+'" style="stroke-width:'+(o.g||4)+'"/>';
  if(o.rojo)h+='<path class="rj" d="'+arco(r,r,R-6,a0+sw*.8,a0+sw)+'" style="stroke-width:12"/>';
  for(i=0;i<=mx;i+=paso/2){a=a0+sw*i/mx;var g=i%paso===0;p=pol(r,r,R-(o.tk||6)-(o.arc?o.g/2:0),a);q=pol(r,r,R-(o.tk||6)-(g?12:6)-(o.arc?o.g/2:0),a);if(!o.nt)h+='<path class="tk'+(g?' g':'')+'" d="M'+p+'L'+q+'"/>';if(g&&!o.nn&&(!o.nk||i%o.nk===0)){p=pol(r,r,R-(o.tn||30)-(o.arc?o.g/2:0),a);h+='<text x="'+p[0]+'" y="'+(+p[1]+(o.fs||13)*.36)+'" style="font-size:'+(o.fs||13)+'px">'+i+'</text>'}}
  if(o.aguja!==0)h+='<g data-ag=\'['+[a0,sw,mx]+']\' style="transform-origin:'+r+'px '+r+'px"><path class="ag" d="M'+(r+(o.i0||0))+' '+(r-(o.ga||3))+'L'+(r+R-(o.al||14))+' '+(r-1)+'v2L'+(r+(o.i0||0))+' '+(r+(o.ga||3))+'z"/></g>'+(o.cen?'<circle class="cen" cx="'+r+'" cy="'+r+'" r="'+o.cen+'"/>':'');
  return h+'</svg>'}
function clima(){return'<span class="nube">'+I('cloud',0)+'</span>'}
function giro(cl){return'<div class="giro '+(cl||'')+'"><span class="gi" data-gi></span><div><b data-b="gd"></b><small data-b="gc"></small></div><em data-b="eta"></em></div>'}

/* ───────── los 10 temas ───────── */
var T={};
T.clasico={g:['#FE3211','#3949ab'],pal:['oscuro','claro'],ac:'#FE3211',
 html:function(){return c(24,8,520,46,'fila','<b class="hh">'+b('hora')+'</b><span class="mu">'+b('fecha')+'</span>')+c(560,10,384,40,'fila der','<b>24°</b><span class="mu">Bogotá</span><span class="sep"></span>'+b('hola'))+c(964,10,42,42,'red','<span>'+I('settings',22)+'</span>')
 +c(16,64,300,380,'tj',c(20,16,200,28,'h4',t('veh'))+c(20,46,90,20,'','<span class="chip on">GT LINE</span>')+c(18,78,264,110,'in','<img src="'+IMG+'carro-white.webp" alt="" style="height:235px;transform:translate(-50%,-50%) rotate(90deg);left:50%;top:50%;position:absolute">')+c(30,192,240,190,'',dial(240,{sector:1,cl:'',pad:10,ga:3,i0:52,fs:12})+'<div class="vn"><small>km/h</small><b data-b="v"></b></div>'))
 +mapa(328,64,420,380,'tj',{z:1.15,cy:.44},c(14,14,150,34,'ch',I('my_location',16)+t('mapa'))+aa('pie'))
 +c(760,64,248,380,'tj',c(18,14,100,16,'mu ch0',t('audio'))+c(110,14,120,16,'ac ch0 r','BLUETOOTH')+'<svg class="anillo" viewBox="0 0 180 180" style="left:34px;top:38px;width:180px"><circle cx="90" cy="90" r="82"/><circle cx="90" cy="90" r="82" data-an pathLength="100" transform="rotate(-90 90 90)"/></svg>'+cov('gira','left:52px;top:56px;width:144px;height:144px;border-radius:50%')+c(14,226,220,70,'cen','<b class="ti" data-b="ti"></b><span class="mu" data-b="ar"></span><small class="mu">'+b('t1')+' / '+b('t2')+'</small>')+c(14,300,220,70,'cen',ctl(26,62)))
 +c(0,456,1024,144,'dock d1',dock(28,1))},
 esc:['inicio','acento','plegar'],on:function(v,e){if(e==='acento')ciclo(v,['#FE3211','#2F7CF6','#1AA25B','#8B5CF6','#F5A516'],1150,function(k){v.r.style.setProperty('--ac',k)})}};
T.aurora={g:['#7b4dff','#ff3d6e'],pal:['gris','claro'],
 html:function(){return'<div class="fondo au"><i></i><i></i><i></i></div>'+c(24,20,300,26,'va',b('hola'))+c(24,82,390,70,'va gr',b('hora')+' <small>'+b('ap')+'</small>')+c(24,156,380,28,'va ac',b('fecha'))
 +c(420,58,190,150,'vd va',c(14,10,100,16,'mu ch0',t('mus'))+cov('','left:16px;top:36px;width:44px;height:44px;border-radius:12px')+c(70,34,112,50,'','<b class="ti s" data-b="ti"></b><span class="mu s" data-b="ar"></span>')+c(10,92,170,50,'cen',ctl(20,42)))
 +c(618,58,190,150,'vd va',c(25,2,140,140,'',dial(140,{sector:1,pad:6,i0:32,fs:9,ga:2.4}))+'<div class="vn p"><b data-b="v"></b><small>km/h</small></div>')
 +c(816,58,192,150,'vd va cen',c(0,12,192,130,'cen',I('cloud',38)+'<b class="t30">24°</b><span>'+t('nub')+'</span><small class="mu">28° · 18°</small>'))
 +mapa(16,222,992,288,'tj mp',{z:1.25,cy:.52,w:1024,h:600},c(14,14,150,34,'ch va',I('my_location',16)+t('mapa'))+aa('pie va'))
 +c(208,522,608,64,'dkp va',dock(26))+giro('ga')+'<div class="vpill"><b data-b="v"></b><small>km/h</small></div>'},
 esc:['inicio','solomapa','luces']};
T.cobalto={g:['#1f4fd6','#0b1e4d'],pal:['azul','cielo'],
 html:function(){return'<div class="fondo co"></div>'+c(24,10,520,40,'fila','<b class="hh">'+b('hora')+'</b><span class="ac">'+b('fecha')+'</span>')+c(24,62,400,48,'fila',I('cloud',36)+'<b class="t30">24°</b><span><b>'+t('nub')+'</b><br><small class="mu">28° · 18°</small></span>')
 +mapa(14,122,494,392,'suave',{z:1.2,cy:.44},c(16,12,150,34,'ch',I('my_location',16)+t('mapa')))+giro('gb')+aa('co')
 +c(508,62,236,446,'incl a1','<div>'+c(20,14,90,16,'mu ch0',t('mus'))+c(100,14,116,16,'ac ch0 r','BLUETOOTH')+'<svg class="anillo" viewBox="0 0 180 180" style="left:28px;top:52px;width:180px"><circle cx="90" cy="90" r="82"/><circle cx="90" cy="90" r="82" data-an pathLength="100" transform="rotate(-90 90 90)"/></svg>'+cov('gira','left:46px;top:70px;width:144px;height:144px;border-radius:50%')+c(8,256,220,80,'cen','<b class="ti" data-b="ti"></b><span class="mu" data-b="ar"></span><small class="mu">'+b('t1')+' / '+b('t2')+'</small>')+c(8,356,220,70,'cen',ctl(26,60))+'</div>')
 +c(762,62,236,446,'incl a2','<div>'+c(20,14,160,22,'',t('veh')+' <span class="chip on">GT LINE</span>')+c(18,44,200,200,'',dial(200,{sector:1,cen:8,pad:6,fs:11,ga:4}))+c(18,200,200,40,'cen','<b class="t22"><span data-b="v"></span> <small class="ac">km/h</small></b>')+c(18,256,200,120,'in','<img src="'+IMG+'carro-blue.webp" alt="" style="height:210px;transform:translate(-50%,-50%) rotate(90deg);left:50%;top:50%;position:absolute">')+c(18,390,200,40,'in mt1','<span>'+I('verified_user',16)+t('m1')+'</span><b class="ac">'+mv(0)+'</b><i style="width:93%"></i>')+'</div>')
 +c(208,524,608,62,'dkp',dock(26))},
 esc:['inicio','cambio','guiar'],on:function(v,e){if(e==='cambio')setTimeout(function(){v.e==='cambio'&&pista(1)},700)}};
T.arco={g:['#FE3211','#3a0d05'],pal:['oscuro','claro'],
 html:function(){return c(24,8,560,44,'fila','<b class="hh ac">'+b('hora')+'</b><span class="mu">'+b('fechac')+'</span><span class="sep"></span>'+I('cloud',22)+'<b>24° '+t('nub')+'</b>')+c(640,10,310,40,'fila der','<span class="mu">'+b('hola')+'</span>'+I('wifi',20))+c(964,10,42,42,'red','<span>'+I('settings',22)+'</span>')
 +c(12,60,66,528,'tj lat',dock(24,1))
 +c(90,60,490,240,'esc',c(0,0,490,240,'velo','<span class="fl i">'+I('chevron_left',24)+'</span><span class="fl d">'+I('chevron_right',24)+'</span>'+c(85,2,320,320,'',dial(320,{a0:172,sw:196,g:17,arc:1,nn:1,aguja:0,pad:26,tk:-30}))+'<i class="pto" data-pt=\'[245,162,134,172,196,200]\'></i><div class="vg"><b data-b="v"></b><small>km/h</small></div>')
   +mapa(0,0,490,240,'rad circ',{z:1.2,cy:.5},c(12,10,190,40,'ch',I('search',18)+'<span><b>Bogotá</b></span>')+'<div class="mini">'+dial(120,{a0:172,sw:196,g:8,arc:1,nn:1,nt:1,aguja:0,pad:10})+'<b data-b="v"></b><small>km/h</small><u>'+I('open_in_full',12)+'</u></div>'))
 +c(92,306,400,18,'mu ch0 may',t('mant'))
 +c(90,328,490,76,'carr','<div class="cinta">'+[0,3,1,2].map(function(i){return'<div class="tj mc"><b>'+t(MANT[i][1])+'</b><em class="ac">'+mv(i)+'</em>'+I(MANT[i][0],20)+'<i style="width:'+MANT[i][3]*86+'%"></i></div>'}).join('')+'</div>')
 +c(90,416,490,172,'tj',cov('','left:16px;top:16px;width:80px;height:80px;border-radius:14px')+c(112,18,190,80,'','<small class="ac ch0">BLUETOOTH</small><b class="ti" data-b="ti"></b><span class="mu" data-b="ar"></span>')+c(306,22,176,64,'cen',ctl(26,54))+c(16,122,458,30,'lin','<small class="mu" data-b="t1"></small>'+barra(1)+'<small class="mu" data-b="t2"></small>'))
 +c(592,60,420,158,'tj',c(18,12,200,16,'mu ch0 may',t('con'))+c(12,34,396,116,'',aa('col')))
 +c(592,228,420,56,'tj fila vol','<span class="rv0">'+I('volume_down',18)+'</span><div class="bar"><i data-vol></i></div><b data-b="vol"></b><span class="rv0">'+I('volume_up',18)+'</span>')
 +c(592,294,420,294,'tj',c(18,16,200,26,'h4',t('veh'))+c(290,12,114,32,'chip2',I('photo_camera',16)+t('foto'))+'<div class="piso"></div><img class="lado" data-carro src="'+IMG+'carro-silver.webp" alt="">')},
 esc:['inicio','circulo','agrandar','mantes'],on:function(v,e){if(e==='inicio')subevol()}};
function subevol(){var n=0,k=setInterval(function(){S.vol=33+Math.round(12*Math.sin(n/8));if(++n>50)clearInterval(k)},90)}
T.faro={g:['#c9a06a','#23262c'],pal:['gris','plata'],ac:'#FF9D4D',
 html:function(){return'<div class="fondo fa"></div><div class="haz"><i></i><i></i></div>'
 +c(66,30,190,190,'',dial(190,{arc:1,g:7,pad:8,nk:40,fs:12,ga:2.2,al:52,cen:0,tn:36,tk:12}))+c(66,152,190,24,'cen mu','<small><b data-b="v"></b> km/h</small>')
 +c(66,224,190,20,'cen mu','<small>'+t('veh')+' · <u class="gps"></u> GPS</small>')
 +'<div class="cfaro"><img data-carro src="'+IMG+'faro-silver.webp" alt=""><i class="lz a"></i><i class="lz b"></i><i class="st a"></i><i class="st b"></i></div>'
 +c(320,8,420,34,'fila','<b>'+b('hora')+' '+b('ap')+'</b><span class="mu">'+b('fecha')+'</span>')+c(860,8,150,34,'fila der',I('wifi',20)+I('bluetooth',20)+I('settings',20))
 +mapa(318,48,360,392,'tj',{z:1.1,cy:.46},c(14,12,230,40,'ch',I('search',18)+t('ir'))+c(304,64,44,88,'ch zz',I('add',20)+I('remove',20))+aa('pie nt'))
 +c(690,48,322,212,'tj',c(18,12,130,80,'','<span class="mu">Bogotá</span><b class="t44">24°</b>')+c(180,14,126,70,'r',I('cloud',34)+'<br><b>'+t('nub')+'</b>')+c(8,106,306,96,'hrs',[['9','23','water_drop'],['10','25','cloud'],['11','27','wb_sunny'],['12','28','wb_sunny'],['13','25','cloud'],['14','23','water_drop']].map(function(x){return'<span><small class="mu">'+x[0]+':00</small>'+I(x[2],18)+'<b>'+x[1]+'°</b></span>'}).join('')))
 +c(690,270,322,170,'tj lm',c(18,10,200,20,'','<b>'+t('mantc')+'</b>')+'<div class="lml">'+MANT.map(function(m,i){return'<div><u class="'+m[4]+'"></u>'+I(m[0],16)+'<span>'+t(m[1])+'</span><b class="'+(m[4]?'wa':'mu')+'">'+mv(i)+'</b></div>'}).join('')+'</div>')
 +c(318,452,694,72,'tj',c(8,6,160,60,'cen',ctl(26,48))+cov('','left:176px;top:10px;width:52px;height:52px;border-radius:12px')+c(242,12,180,50,'','<b class="ti" data-b="ti"></b><span class="mu" data-b="ar"></span>')+c(430,10,246,54,'pr','<div><small class="mu ch0">BLUETOOTH</small><small class="mu">'+b('t1')+' / '+b('t2')+'</small></div>'+barra()))
 +c(440,534,450,54,'dkp',dock(24))},
 esc:['faros','colorf','mantes'],on:function(v,e){if(e==='colorf')ciclo(v,['silver','red','blue','black','white'],1100,function(k){v.carro('faro-'+k)})}};
T.carbono={g:['#2aa7b5','#0b2a44'],pal:['mar','cielo'],
 html:function(){return'<div class="fondo ca"></div>'+c(136,6,160,42,'pil',I('navigation',20,'color:var(--ac)')+'<span><b>Android Auto</b></span>')+c(306,6,140,42,'pil',I('phone_iphone',20)+'<span><b>CarPlay</b></span>')+c(640,8,320,38,'fila der','<b>'+b('hora')+' '+b('ap')+'</b><span class="mu">'+b('fechac')+'</span>')+c(970,8,38,38,'red','<span>'+I('settings',20)+'</span>')
 +c(12,106,58,414,'dkv',dock(24))
 +c(84,54,390,534,'tj gc','<img class="grande" data-carro src="'+IMG+'carro-white.webp" alt="">'+c(20,316,160,20,'mu',t('vel')+' · <u class="gps"></u> GPS')+c(18,338,260,72,'t60','<b data-b="v"></b> <small class="mu">km/h</small>')+c(16,420,172,100,'in mt2',I('verified_user',20)+'<u></u><b>'+t('m1')+'</b><small class="wa">'+mv(0)+'</small><i style="width:10%"></i>')+c(200,420,174,100,'in mt2',I('air',20)+'<u></u><b>'+t('m2')+'</b><small class="wa">'+mv(1)+'</small><i style="width:16%"></i>'))
 +mapa(486,54,526,534,'tj',{z:1.25,cy:.42},c(16,14,250,42,'ch',I('search',18)+t('ir'))+c(466,68,44,88,'ch zz',I('add',20)+I('remove',20)))
 +c(502,440,300,134,'tj fl1',cov('','left:14px;top:14px;width:56px;height:56px;border-radius:12px')+c(84,18,200,50,'','<b class="ti" data-b="ti"></b><span class="mu" data-b="ar"></span>')+c(4,80,150,50,'cen',ctl(24,42))+c(160,84,126,40,'pr','<div><small class="mu">'+b('t1')+' / '+b('t2')+'</small></div>'+barra()))
 +c(814,440,184,134,'tj fl1',c(16,10,160,24,'','<small class="mu">Bogotá</small>')+c(16,28,80,40,'','<b class="t30">24°</b>')+c(90,34,86,30,'fila',I('cloud',22)+'<small>'+t('nub')+'</small>')+c(6,76,172,56,'hrs s',[['16','24'],['17','23'],['18','21']].map(function(x){return'<span><small class="mu">'+x[0]+':00</small>'+I('cloud',14)+'<b>'+x[1]+'°</b></span>'}).join('')))},
 esc:['inicio','colorc','soloc'],on:function(v,e){if(e==='colorc')ciclo(v,['white','red','blue','graphite','silver'],1100,function(k){v.carro('carro-'+k)})}};
T.cards={g:['#5b616d','#FE3211'],pal:['gris','plata'],
 html:function(){return'<div class="fondo cd"></div>'+c(12,8,150,42,'pil',I('navigation',20,'color:var(--ac)')+'<span><b>Android Auto</b></span>')+c(172,8,130,42,'pil',I('phone_iphone',20)+'<span><b>CarPlay</b></span>')+c(440,10,180,38,'fila cn','<img src="'+BASE+'img/logo-192.png" alt="" style="width:26px;border-radius:7px"><b>StradaOS</b>')+c(700,10,250,38,'fila der','<b><span data-b="v"></span> km/h</b>'+I('wifi',20)+I('cloud',20)+'<b>24°</b>')+c(964,10,40,38,'red','<span>'+I('settings',20)+'</span>')
 +c(12,58,300,456,'tj pl1',cov('','left:52px;top:42px;width:196px;height:196px;border-radius:26px')+c(258,12,30,30,'chf',I('chevron_left',22))+c(0,248,300,24,'fila cn mu',I('volume_up',16)+'<small>33%</small>')+c(20,276,260,70,'cen',ctl(34,58))+c(16,354,268,24,'lin','<small class="mu" data-b="t1"></small>'+barra()+'<small class="mu" data-b="t2"></small>')+c(10,384,280,64,'cen','<span class="mu" data-b="ar"></span><b class="ti" data-b="ti"></b><small class="mu ch0">BLUETOOTH</small>'))
 +mapa(322,58,376,456,'tj mc1',{z:1.2,cy:.46,w:690,h:456},c(14,12,230,46,'ch',I('search',18)+'<span><b>Bogotá</b></span>'))
 +'<div class="mrep tj">'+cov('','position:relative;width:44px;height:44px;border-radius:10px')+'<div><b class="ti s" data-b="ti"></b><span class="mu s" data-b="ar"></span></div><button type="button" class="tc" data-a="sig">'+I('skip_next',24)+'</button></div>'
 +c(708,58,304,134,'tj cr',c(20,12,280,72,'t60','<b data-b="hora" class="fin"></b> <small data-b="ap"></small>')+c(22,92,270,26,'mu',b('fecha')))
 +c(708,202,304,164,'tj cr',c(20,14,130,110,'','<span class="mu" data-b="dia"></span><b class="t44 fin">24°</b><small class="mu">'+t('nub')+'</small>')+c(150,14,140,140,'dias',[1,2,3,4].map(function(i){return'<div><span class="mu" data-dia="'+i+'"></span><b>'+[29,29,28,27][i-1]+'°</b><span class="mu">18°</span></div>'}).join('')))
 +c(708,376,304,138,'tj cr',c(16,14,272,44,'fila','<span class="qi">'+I('verified_user',20)+'</span><span><b>'+t('m1')+'</b><br><small class="wa">'+mv(0)+'</small></span>')+c(14,78,276,48,'tres','<span>'+I('movie',22)+'</span><span>'+I('music_note',22)+'</span><span>'+I('add',22)+'</span>'))
 +c(0,526,1024,72,'dock d2',dock(24,1))},
 esc:['inicio','esconder','acento'],on:function(v,e){if(e==='acento')ciclo(v,['#FE3211','#2F7CF6','#1AA25B','#8B5CF6','#F5A516'],1150,function(k){v.r.style.setProperty('--ac',k)})}};
T.cockpit={g:['#ff3b30','#1a0a08'],pal:['gris','plata'],
 html:function(){return'<div class="fondo cp"></div>'+c(12,8,150,40,'pil',I('navigation',20,'color:var(--ac)')+'<span><b>Android Auto</b></span>')+c(172,8,130,40,'pil',I('phone_iphone',20)+'<span><b>CarPlay</b></span>')+c(890,8,120,40,'fila der',I('wifi',20)+I('bluetooth',20)+I('settings',20))
 +c(12,56,74,532,'tj lat',dock(24,1))
 +'<div class="pild"><div class="bri"></div>'+c(24,22,300,300,'dc',dial(300,{pad:8,rojo:1,nk:40,fs:15,ga:3,i0:78,tn:42,tk:14,cl:'dep'})+'<div class="vi"><b data-b="v"></b><small>km/h</small></div>')
   +'<img class="lgo" src="'+BASE+'img/logo-192.png" alt="">'+mapa(588,22,300,300,'red1',{z:1.05,cy:.5,w:912,h:344})
   +'<div class="vid"><canvas data-video width="456" height="172"></canvas><div class="vb">'+I('pause',22)+'<i><u></u></i><small>2:14</small></div></div>'
   +'<div class="info"><b>'+b('hora')+' '+b('ap')+'</b><span>'+I('cloud',16)+' 24°</span><span class="mu" data-b="fechac"></span></div><div class="pts"><i></i><i></i><i></i></div></div>'
 +c(100,412,448,176,'tj',cov('gira gl','left:16px;top:20px;width:136px;height:136px;border-radius:50%')+c(170,18,240,50,'','<b class="ti" data-b="ti"></b><span class="mu" data-b="ar"></span>')+c(170,74,262,24,'lin','<small class="mu" data-b="t1"></small>'+barra()+'<small class="mu" data-b="t2"></small>')+c(170,106,262,60,'cen',ctl(26,50)))
 +c(558,412,454,176,'tj',c(18,14,260,26,'','<span class="chip3"><u></u>'+t('mant2')+'</span>')+'<div class="lml k">'+[0,1,2].map(function(i){return'<div><u class="'+MANT[i][4]+'"></u><span>'+t(MANT[i][1])+'</span><b class="'+(MANT[i][4]?'wa':'mu')+'">'+mv(i)+'</b></div>'}).join('')+'</div>')},
 esc:['cabina','pagmapa','pagvideo']};
var FON=['atardecer','ciudad','neon','boreal','oceano','liquido','dunas','bosque'];
T.mirage={g:['#f6a25e','#5b2a86'],pal:['oscuro','claro'],
 html:function(){return'<div class="fondo mi" data-fon><img src="'+IMG+'fondo-atardecer.webp" alt=""></div>'
 +'<div class="vd ventana">'+mapa(8,8,258,500,'red2',{z:1.05,cy:.5},c(10,10,90,34,'ch',I('navigation',16,'color:var(--ac)')+t('ir')))
   +'<div class="cel"><div class="bn"><span data-b="hora"></span><i></i></div>'+mapa(0,26,258,474,'',{z:1.5,cy:.62,p:1})+'<div class="cg"><span data-gi></span><div><b data-b="gd"></b><small data-b="gc"></small></div></div><div class="cp2"><b data-b="eta"></b><small>'+t('lleg')+'</small><u>'+I('add',18,'transform:rotate(45deg)')+'</u></div><div class="toq"></div></div>'
   +c(10,518,256,42,'fila pieV','<small class="nc">○ '+t('sincel')+'</small><small class="cc0"><u class="gps"></u> StradaOS Link</small><span class="chip2">'+I('smartphone',16)+t('conec')+'</span>')+'</div>'
 +c(302,16,390,112,'vd',c(20,10,360,66,'t60','<b data-b="hora"></b> <small data-b="ap"></small>')+c(22,76,200,26,'',b('fechac'))+c(280,74,96,28,'fila der',I('wifi',20)+I('bluetooth',20)+I('settings',20)))
 +c(702,16,306,112,'vd',c(20,24,60,60,'',I('cloud',54))+c(96,14,200,90,'','<b class="t30">24°</b><br>'+t('nub')+'<br><small>28° · 18°</small>'))
 +c(302,138,302,330,'vd',c(20,12,200,22,'',t('vel')+' · GPS')+'<div class="g1">'+dial(270,{arc:1,g:16,nk:40,fs:16,pad:14,nt:1,ga:3,i0:62,al:22,tn:26,a0:155,sw:230})+'<div class="vm"><small>km/h</small><b data-b="v"></b></div></div><div class="g2">'+dial(250,{pad:8,cen:12,ga:5,fs:14,nk:20})+'</div><div class="g3"><b data-b="v"></b><small>km/h</small></div>'+c(18,290,266,24,'fila en','<span>'+I('verified_user',16)+' '+t('m1')+'</span><b>'+mv(0)+'</b>'))
 +c(614,138,394,330,'vd rep',cov('full','inset:0;border-radius:inherit')+'<div class="som"></div>'+c(22,176,350,56,'','<b class="t22" data-b="ti"></b><span data-b="ar" style="display:block"></span>')+c(22,234,350,24,'lin','<small data-b="t1"></small>'+barra()+'<small data-b="t2"></small>')+c(22,262,350,60,'cen',ctl(28,48)))
 +c(302,478,706,108,'vd dkm',dock(28,1))},
 esc:['celular','fondos','relojes'],on:function(v,e){if(e==='fondos')ciclo(v,FON,1050,function(k){v.fondo(k)});if(e==='relojes'){v.r.dataset.g='2';ciclo(v,['2','3','1'],1700,function(k){v.r.dataset.g=k})}else v.r.dataset.g='1'}};
T.cristal={g:['#6fa8dc','#1b2a44'],pal:['oscuro','claro'],
 html:function(){var ap=[['navigation','#1AA25B'],['radio','#F2A516'],['bluetooth','#2F7CF6'],['photo_camera','#E0457B'],['public','#3B82F6'],['folder','#0EA5A4']];
 return mapa(0,0,1024,600,'todo',{z:1.35,cx:.68,cy:.5})
 +c(12,12,60,576,'gl bcr','<b data-b="hora"></b><small class="mu" data-b="ap"></small><hr>'+ap.map(function(a){return'<span class="bo" style="background:'+a[1]+'">'+I(a[0],22)+'</span>'}).join('')+'<em></em><span class="bo g">'+I('apps',20)+'</span><span class="bo t">'+I('settings',20)+'</span>')
 +'<div class="gl pan"><div class="tabs"><i class="mk"></i>'+['music_note','build','cloud','apps','speed'].map(function(n){return'<span>'+I(n,20)+'</span>'}).join('')+'</div>'
   +'<div class="pg p1">'+c(0,14,150,16,'mu ch0 may',t('repr'))+cov('','left:0;top:44px;width:254px;height:254px;border-radius:22px')+c(0,308,254,56,'','<b class="t22 ti" data-b="ti"></b><span class="mu" data-b="ar"></span>')+c(0,374,254,20,'',barra(1))+c(0,398,254,20,'fila en','<small class="mu" data-b="t1"></small><small class="mu" data-b="t2"></small>')+c(0,424,254,90,'cen',ctl(30,76)+''+'')+'</div>'
   +'<div class="pg p2">'+c(0,14,250,24,'h4',t('mantc'))+MANT.map(function(m,i){return c(0,56+i*108,254,96,'in mt2 z',I(m[0],22)+'<b>'+t(m[1])+'</b><small class="'+(m[4]?'wa':'mu')+'">'+mv(i)+'</small><i style="width:'+m[3]*86+'%"></i>')}).join('')+'</div>'
   +'<div class="pg p3">'+c(0,14,250,24,'h4',t('clima'))+c(0,56,254,180,'in cen',I('cloud',64)+'<b class="t44">24°</b><span>'+t('nub')+' · Bogotá</span>')+[1,2,3,4].map(function(i){return c(0,250+(i-1)*56,254,46,'in fila en wd','<span data-dia="'+i+'"></span>'+I(['wb_sunny','cloud','water_drop','wb_sunny'][i-1],22)+'<b>'+[29,27,24,28][i-1]+'°</b><span class="mu">18°</span>')}).join('')+'</div></div>'
 +c(438,16,190,42,'gl fila bus',I('search',18)+t('ir'))+c(820,16,188,42,'gl fila cn',I('cloud',20)+'<b>24°</b>'+I('wifi',20)+I('bluetooth',20))
 +c(530,520,380,66,'gl vel',c(18,4,70,58,'cen','<b class="t30" data-b="v"></b><small>km/h</small>')+'<div class="rayas" data-ray>'+Array(43).join('<i></i>')+'</div>')
 +c(954,330,50,150,'gl zz',I('add',22)+I('remove',22)+I('near_me',22,'color:var(--ac)'))},
 esc:['musica','mantes','clima','ocultar']};
var ORDEN=['clasico','aurora','cobalto','arco','faro','carbono','cards','cockpit','mirage','cristal'],GRATIS={clasico:1,aurora:1,cobalto:1,arco:1};
var NOM={clasico:null,aurora:'Aurora',cobalto:'Cobalto',arco:'Arco',faro:'Faro',carbono:'Carbono',cards:'Premium Cards',cockpit:'Sport Cockpit',mirage:'Mirage Glass',cristal:'Cristal'};
function ciclo(v,l,ms,f){var i=0;clearInterval(v.ci);f(l[0]);v.ci=setInterval(function(){if(!v.vis)return;i=(i+1)%l.length;f(l[i])},ms)}

/* ───────── una pantalla ───────── */
var vivos=[];
function Vivo(host,o){o=o||{};this.h=host;this.tema=o.tema||host.getAttribute('data-vivo')||'clasico';this.modo=o.modo||host.getAttribute('data-modo')||sitio();this.cb=o.escena;this.dur=+(host.getAttribute('data-dur')||5200);this.fija=host.getAttribute('data-escena');this.vis=false;this.f=0;vivos.push(this);
  host.classList.add('vv-h');var s=this;if('ResizeObserver'in window)new ResizeObserver(function(){s.esc()}).observe(host);else addEventListener('resize',function(){s.esc()});
  if('IntersectionObserver'in window)new IntersectionObserver(function(e){s.vis=e[e.length-1].isIntersecting;if(s.vis){if(!s.r)s.pon(s.tema,s.modo);arranca()}},{rootMargin:'160px'}).observe(host);else s.vis=true;
  host.addEventListener('click',function(e){var x=e.target.closest('[data-a]');if(!x)return;var a=x.getAttribute('data-a');if(a==='sig')pista(1);else if(a==='ant')pista(-1);else{S.son=!S.son;vivos.forEach(function(v){v.play()})}});
  if(!('IntersectionObserver'in window))this.pon(this.tema,this.modo)}
Vivo.prototype={
 esc:function(){var w=this.h.clientWidth;if(w&&this.r)this.r.style.transform='scale('+w/1024+')'},
 pon:function(tm,modo){var ant=this.r,d=T[tm];clearInterval(this.ci);this.tema=tm;this.modo=modo;if(!ant&&!this.vis&&'IntersectionObserver'in window)return;
  var r=document.createElement('div');r.className='vv t-'+tm+' '+modo;r.dir='ltr';r.setAttribute('data-g','1');r.setAttribute('aria-hidden','true');if(d.ac)r.style.setProperty('--ac',d.ac);r.innerHTML=d.html();this.h.appendChild(r);this.r=r;this.esc();this.liga(r);
  this.disco(1);this.play();this.escena(this.fija||d.esc[0]);this.pinta(true);
  if(ant){r.classList.add('entra');setTimeout(function(){ant.remove();r.classList.remove('entra')},quieto?0:900)}},
 liga:function(r){var q=function(x){return[].slice.call(r.querySelectorAll(x))};this.bs=q('[data-b]').map(function(e){return[e,e.getAttribute('data-b'),null]});
  this.mp=q('[data-mapa]').map(function(cv){return{cv:cv,g:cv.getContext('2d'),o:JSON.parse(cv.getAttribute('data-mapa'))}});
  this.wd=q('[data-w]');this.xs=q('[data-x]');this.an=q('[data-an]');this.ar=q('[data-arc]');this.ag=q('[data-ag]').map(function(e){return[e,JSON.parse(e.getAttribute('data-ag'))]});this.sc=q('[data-sec]').map(function(e){return[e,JSON.parse(e.getAttribute('data-sec'))]});this.pp=q('[data-pt]').map(function(e){return[e,JSON.parse(e.getAttribute('data-pt'))]});this.gi=q('[data-gi]');this.gk=null;this.vl=q('[data-vol]');this.ry=q('[data-ray]');this.vd=q('[data-video]')[0];
  q('[data-dia]').forEach(function(e){var x=new Date();x.setDate(x.getDate()+ +e.getAttribute('data-dia'));try{e.textContent=x.toLocaleDateString(document.documentElement.lang,{weekday:'short'}).replace('.','')}catch(_){}});},
 carro:function(k){[].forEach.call(this.r.querySelectorAll('[data-carro]'),function(im){if(im.src.indexOf(k)>0)return;var n=im.cloneNode();n.src=IMG+k+'.webp';n.classList.add('brota');im.parentNode.insertBefore(n,im.nextSibling);im.removeAttribute('data-carro');setTimeout(function(){im.remove()},620)})},
 fondo:function(k){var f=this.r.querySelector('[data-fon]');if(!f)return;var n=new Image();n.alt='';n.className='brota';n.onload=function(){f.appendChild(n);while(f.children.length>2)f.removeChild(f.firstChild)};n.src=IMG+'fondo-'+k+'.webp'},
 disco:function(ya){if(!this.r)return;var d=DISCOS[S.n];this.r.style.setProperty('--dk',d.k);[].forEach.call(this.r.querySelectorAll('[data-cov]'),function(e){var n=new Image();n.alt='';n.src=IMG+'disco-'+d.c+'.webp';if(!ya)n.className='nueva';e.appendChild(n);while(e.children.length>2)e.removeChild(e.firstChild)})},
 play:function(){if(!this.r)return;this.r.classList.toggle('pausa',!S.son);if(this.r.getAnimations)this.r.getAnimations({subtree:true}).forEach(function(a){if(/^vv(Gira|Ola)$/.test(a.animationName))S.son?a.play():a.pause()});[].forEach.call(this.r.querySelectorAll('[data-pl] path'),function(p){p.setAttribute('d',ICO[S.son?'pause':'play_arrow'])})},
 escena:function(e){if(!this.r)return;clearInterval(this.ci);var d=T[this.tema];if(this.tema==='carbono'&&e!=='colorc')this.carro('carro-white');if(this.tema==='faro'&&e!=='colorf')this.carro('faro-silver');if(e!=='acento'&&d.esc.indexOf('acento')>=0)this.r.style.setProperty('--ac',d.ac||'#FE3211');
  this.e=e;this.r.setAttribute('data-e',e);this.te=0;if(d.on)d.on(this,e);if(this.cb)this.cb(this.tema,e)},
 sigue:function(dt){if(this.fija||this.para)return;this.te+=dt*1000;if(this.te>this.dur){var l=T[this.tema].esc,i=l.indexOf(this.e)+1;if(i>=l.length&&this.fin){this.te=0;this.fin();return}this.escena(l[i%l.length])}},
 pinta:function(todo){if(!this.r)return;var d=DISCOS[S.n],h=hora(),gi=GIROS[S.giro],i,v=Math.round(S.v),k=this;
  var x={v:v,ti:d.t,ar:d.a,t1:mmss(S.pos),t2:mmss(d.d),hora:h.h,ap:h.s,vol:S.vol,gd:S.dg<18?t('ahora'):Math.round(S.dg/10)*10+' m',gc:t(gi)+' · '+t(CALLES[S.giro]),eta:(9-Math.floor(md(S.q,P.n)/P.n*7))+' min'};
  this.bs.forEach(function(a){var n=x[a[1]];if(n===undefined){if(a[2]!==null)return;n=a[1]==='hola'?saludo():a[1]==='fecha'?fecha({weekday:'long',day:'numeric',month:'long'}):a[1]==='fechac'?fecha({weekday:'short',day:'numeric',month:'short'}):a[1]==='dia'?fecha({weekday:'long'}):''}if(n!==a[2]){a[0].textContent=n;a[2]=n}});
  var p=S.pos/d.d*100;this.wd.forEach(function(e){e.style.width=p+'%'});this.xs.forEach(function(e){e.style.left=p+'%'});this.an.forEach(function(e){e.style.strokeDasharray=p+' 200'});this.vl.forEach(function(e){e.style.width=S.vol+'%'});
  this.ar.forEach(function(e){e.style.strokeDasharray=Math.max(.01,S.v/+e.getAttribute('data-arc')*100)+' 200'});
  this.ag.forEach(function(a){a[0].style.transform='rotate('+(a[1][0]+a[1][1]*S.v/a[1][2])+'deg)'});
  this.sc.forEach(function(a){var o=a[1],q=o[2]+o[3]*S.v/o[4];var A=pol(o[0],o[0],o[1],o[2]),B=pol(o[0],o[0],o[1],q),C=pol(o[0],o[0],o[1]*.62,q),D=pol(o[0],o[0],o[1]*.62,o[2]),g=q-o[2]>180?1:0;a[0].setAttribute('d','M'+A+'A'+o[1]+' '+o[1]+' 0 '+g+' 1 '+B+'L'+C+'A'+o[1]*.62+' '+o[1]*.62+' 0 '+g+' 0 '+D+'z')});
  this.pp.forEach(function(a){var o=a[1],q=pol(o[0],o[1],o[2],o[3]+o[4]*S.v/o[5]);a[0].style.transform='translate('+q[0]+'px,'+q[1]+'px)'});
  if(this.gi.length&&this.gk!==gi){this.gk=gi;this.gi.forEach(function(e){e.innerHTML=I(gi==='der'?'turn_right':'turn_left',34)})}
  this.ry.forEach(function(e){var n=Math.round(S.v/200*42);if(e._n===n)return;e._n=n;for(i=0;i<42;i++)e.children[i].className=i<n?'s':i===n?'k':''});
  this.mp.forEach(function(m){if(m.cv.offsetParent!==null||todo)k.mapa(m)});if(this.vd&&(this.e==='pagvideo'||todo))video(this.vd)},
 mapa:function(m,md0){var g=m.g,w=m.cv.width,h=m.cv.height,o=m.o,z=(o.z||1)*.7,cl=(md0||this.modo)==='claro',pal=(this.pals||T[this.tema].pal)[cl?1:0],C=PAL[pal],q=pt(S.q),R=Math.sqrt(w*w+h*h)/z,cx=w*(o.cx||.5),cy=h*(o.cy||.5),ac=getComputedStyle(this.r).getPropertyValue('--ac').trim()||'#FE3211',i,p;
  if(!m.pt||m.pk!==pal){m.pt=g.createPattern(losa(pal),'repeat');m.pk=pal}
  g.setTransform(1,0,0,1,0,0);g.translate(cx,cy);g.scale(z,z);g.rotate(-S.ang);g.translate(-q[0],-q[1]);g.fillStyle=m.pt;g.fillRect(q[0]-R,q[1]-R,2*R,2*R);
  g.lineJoin=g.lineCap='round';g.beginPath();p=pt(S.q);g.moveTo(p[0],p[1]);for(i=3;i<230;i+=3){p=pt0(Math.floor(S.q)+i);g.lineTo(p[0],p[1])}
  g.strokeStyle='rgba(0,0,0,'+(cl?.18:.45)+')';g.lineWidth=14;g.stroke();g.strokeStyle=ac;g.lineWidth=9;g.stroke();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.stroke();
  // rótulos
  var ca=Math.cos(-S.ang),sa=Math.sin(-S.ang);g.font='500 12px R,sans-serif';g.textAlign='center';g.textBaseline='middle';
  ROTULOS.forEach(function(r){for(var ox=-1;ox<=1;ox++)for(var oy=-1;oy<=1;oy++){var X=r[0]+(Math.floor(q[0]/W)+ox)*W-q[0],Y=r[1]+(Math.floor(q[1]/W)+oy)*W-q[1],sx=cx+z*(X*ca-Y*sa),sy=cy+z*(X*sa+Y*ca);if(sx<-60||sy<-20||sx>w+60||sy>h+20||Math.abs(sx-cx)+Math.abs(sy-cy)<46)continue;var a=r[3]-S.ang;while(a>Math.PI/2)a-=Math.PI;while(a<-Math.PI/2)a+=Math.PI;g.setTransform(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),sx,sy);var tx=t(r[2]);g.lineWidth=3;g.strokeStyle=C.h;g.strokeText(tx,0,0);g.fillStyle=C.l;g.fillText(tx,0,0)}});
  // carro
  g.setTransform(1,0,0,1,cx,cy);var pu=(performance.now()/1600)%1;g.globalAlpha=(1-pu)*.4;g.fillStyle=ac;g.beginPath();g.arc(0,0,16+pu*22,0,TAU);g.fill();g.globalAlpha=.24;g.beginPath();g.arc(0,0,22,0,TAU);g.fill();g.globalAlpha=1;
  g.beginPath();g.moveTo(0,-16);g.lineTo(11,13);g.lineTo(0,7);g.lineTo(-11,13);g.closePath();g.fillStyle=ac;g.fill();g.lineWidth=2.4;g.strokeStyle='#fff';g.stroke()}};
/* video de muestra (dibujado aquí): carretera al atardecer */
function video(cv){var g=cv.getContext('2d'),w=cv.width,h=cv.height,n=performance.now()/1000,i,hz=h*.52,s=g.createLinearGradient(0,0,0,hz);s.addColorStop(0,'#2b1450');s.addColorStop(.6,'#c2415a');s.addColorStop(1,'#ffb069');g.fillStyle=s;g.fillRect(0,0,w,hz);g.fillStyle='#ffe2a0';g.beginPath();g.arc(w*.5,hz-14,34,0,TAU);g.fill();
  [[.25,'#7c2a52',26,18],[.6,'#4d1a45',38,40]].forEach(function(l,k){g.fillStyle=l[1];g.beginPath();g.moveTo(0,hz);for(i=0;i<=w;i+=8)g.lineTo(i,hz-6-l[2]*Math.abs(Math.sin((i+n*l[3])/(70-k*18))*.7+Math.sin((i+n*l[3])/31)*.3));g.lineTo(w,hz);g.fill()});
  s=g.createLinearGradient(0,hz,0,h);s.addColorStop(0,'#3a1836');s.addColorStop(1,'#14091a');g.fillStyle=s;g.fillRect(0,hz,w,h-hz);g.fillStyle='#1d1322';g.beginPath();g.moveTo(w*.49,hz);g.lineTo(w*.51,hz);g.lineTo(w*.86,h);g.lineTo(w*.14,h);g.fill();
  for(i=0;i<9;i++){var u=((i/9+n*.55)%1),y=hz+(h-hz)*u*u,y2=hz+(h-hz)*Math.pow(Math.min(1,u+.05),2),a=1+6*u*u;g.fillStyle='#ffd9a0';g.fillRect(w/2-a/2,y,a,y2-y+1);[-1,1].forEach(function(d){var X=w/2+d*(w*.02+w*.42*u*u);g.fillStyle='#160a1c';g.fillRect(X,y-34*u*u-4,2+4*u*u,34*u*u+4)})}}

/* pieza suelta: cualquier bloque con [data-mapa], [data-b], [data-cov], [data-arc]… se mueve con el mismo estado (data-pieza="gris,plata" elige el mapa) */
function Pieza(h){this.h=this.r=h;this.te=0;this.vis=false;this.pals=(h.getAttribute('data-pieza')||'oscuro,claro').split(',');vivos.push(this);var s=this;
  [].forEach.call(h.querySelectorAll('[data-dial]'),function(e){e.innerHTML=dial(+e.getAttribute('data-dial'),JSON.parse(e.getAttribute('data-o')||'{}'))});
  this.liga(h);this.disco(1);new IntersectionObserver(function(e){s.vis=e[e.length-1].isIntersecting;if(s.vis){s.pinta(true);arranca()}},{rootMargin:'60px'}).observe(h);
  h.addEventListener('click',function(e){if(e.target.closest('[data-a=sig]'))pista(1)})}
Pieza.prototype=Object.create(Vivo.prototype);Pieza.prototype.sigue=function(){};Pieza.prototype.pon=function(){this.bs.forEach(function(b0){b0[2]=null})};
Object.defineProperty(Pieza.prototype,'modo',{get:function(){return document.documentElement.getAttribute('data-tema')==='claro'&&!this.h.hasAttribute('data-noche')?'claro':'oscuro'}});

/* ───────── reloj de animación: unos 30 cuadros por segundo y solo lo visible ───────── */
var ult=0,cor=false,ra=0,rn=0,rs=0; /* si el equipo va justo (menos de ~24 cuadros por segundo), .lento apaga desenfoques y halos */
function arranca(){if(!cor){cor=true;ult=0;requestAnimationFrame(cuadro)}}
function cuadro(n){if(window.Vivo.quieto){ult=ra=0;requestAnimationFrame(cuadro);return}
  if(document.hidden||!vivos.some(function(v){return v.vis})){cor=false;return}
  if(ra&&n-ra<400){rs+=n-ra;if(++rn>=60){if(rs/rn>42)document.documentElement.classList.add('lento');rs=rn=0}}ra=n;
  if(!ult)ult=n-33;if(n-ult>=30){var dt=Math.min(.1,(n-ult)/1000);ult=n;if(!quieto)paso(dt);vivos.forEach(function(v){if(v.vis){v.pinta();if(!quieto)v.sigue(dt)}})}
  requestAnimationFrame(cuadro)}
document.addEventListener('visibilitychange',function(){if(!document.hidden)arranca()});

/* cambio claro/oscuro de la página: la pantalla sigue donde iba y solo cambia de colores */
function relumbra(v,m){v.modo=m;if(!v.r)return;v.r.classList.remove('oscuro','claro');v.r.classList.add(m);v.pinta(true)}

/* ───────── vitrina de temas ───────── */
function luz(el,m){el.querySelectorAll('[data-md]').forEach(function(x){x.classList.toggle('on',x.getAttribute('data-md')===m)})}
function tienda(el){
  var modo=sitio(),act=el.getAttribute('data-tienda')||'arco',v,tocado=0;
  el.classList.add('tv');
  el.innerHTML='<div class="tv-halo"></div><div class="tv-tabs" role="tablist">'+ORDEN.map(function(k){return'<button type="button" role="tab" data-tm="'+k+'"><i style="background:linear-gradient(135deg,'+T[k].g[0]+','+T[k].g[1]+')"></i><span></span></button>'}).join('')+'</div>'
   +'<div class="tv-esc"><div class="unidad"><div class="unidad-p"></div><i class="brillo"></i></div><div class="tv-ref"></div></div>'
   +'<div class="tv-pie"><div class="tv-inf"><div class="tv-nm"><h3></h3><em></em></div><p></p></div><div class="tv-scs"></div><div class="tv-md seg" role="group"><button type="button" data-md="oscuro">'+I('dark_mode',18)+'<span></span></button><button type="button" data-md="claro">'+I('light_mode',18)+'<span></span></button></div></div>';
  var q=function(s){return el.querySelector(s)},tabs=q('.tv-tabs'),scs=q('.tv-scs');
  function info(){tabs.querySelectorAll('button').forEach(function(b0){var k=b0.getAttribute('data-tm'),on=k===act;b0.classList.toggle('on',on);b0.setAttribute('aria-selected',on);b0.lastChild.textContent=NOM[k]||t('clasico')});
    var a=tabs.querySelector('.on');if(a&&tabs.scrollWidth>tabs.clientWidth)tabs.scrollTo({left:a.offsetLeft-tabs.clientWidth/2+a.offsetWidth/2,behavior:quieto?'auto':'smooth'});
    q('h3').textContent=NOM[act]||t('clasico');var e=q('.tv-nm em');e.textContent=t(GRATIS[act]?'gratis':'don');e.className=GRATIS[act]?'g':'d';q('.tv-inf p').textContent=t('d_'+act);
    q('[data-md=oscuro] span').textContent=t('osc');q('[data-md=claro] span').textContent=t('cla');luz(el,modo);
    scs.innerHTML=T[act].esc.map(function(s){return'<button type="button" data-sc="'+s+'"><i><u></u></i><b>'+t('e_'+s)+'</b><span>'+t('x_'+act+'_'+s)+'</span></button>'}).join('');marca(v&&v.e||T[act].esc[0]);
    el.style.setProperty('--g1',T[act].g[0]);el.style.setProperty('--g2',T[act].g[1])}
  function marca(s){scs.querySelectorAll('button').forEach(function(b0){var on=b0.getAttribute('data-sc')===s;b0.classList.remove('on');if(on){void b0.offsetWidth;b0.classList.add('on');if(scs.scrollWidth>scs.clientWidth+4)scs.scrollTo({left:b0.offsetLeft-20,behavior:quieto?'auto':'smooth'})}})}
  v=new Vivo(q('.unidad-p'),{tema:act,modo:modo,escena:function(tm,s){if(v)marca(s)}});
  v.fin=function(){if(tocado){v.escena(T[act].esc[0]);return}act=ORDEN[(ORDEN.indexOf(act)+1)%ORDEN.length];v.pon(act,modo);info()};
  el.addEventListener('click',function(e){var x=e.target.closest('[data-tm],[data-md],[data-sc]');if(!x)return;
    if(x.hasAttribute('data-tm')){act=x.getAttribute('data-tm');tocado=1;v.pon(act,modo);info()}
    else if(x.hasAttribute('data-md')){modo=x.getAttribute('data-md');tocado=1;v.pon(act,modo);info()}
    else{tocado=1;v.escena(x.getAttribute('data-sc'))}});
  el.style.setProperty('--dur',v.dur+'ms');info();document.addEventListener('langchange',function(){v.pon(act,modo);info()});document.addEventListener('temachange',function(){modo=sitio();relumbra(v,modo);luz(el,modo)});el._v=v;return v}

var LISTA=['arco','cockpit','mirage','carbono','aurora','cristal'];
function inicia(){document.querySelectorAll('[data-tienda]').forEach(tienda);document.querySelectorAll('[data-vivo]').forEach(function(h){var v=new Vivo(h);h._v=v;document.addEventListener('langchange',function(){v.pon(v.tema,v.modo)});if(!h.hasAttribute('data-modo'))document.addEventListener('temachange',function(){relumbra(v,sitio())});if(h.hasAttribute('data-gira'))v.fin=function(){v.pon(LISTA[(LISTA.indexOf(v.tema)+1)%LISTA.length],v.modo)}});
 document.querySelectorAll('[data-pieza]').forEach(function(h){var p=new Pieza(h);document.addEventListener('langchange',function(){p.pon();p.pinta(true)});document.addEventListener('temachange',function(){if(p.vis)p.pinta(true)})})}
/* para la copia que usa web.js al cambiar de tema: dibuja el mismo mapa con los colores del otro modo y viste las pantallas */
function copia(cv,k,modo){for(var i=0;i<vivos.length;i++){var v=vivos[i],l=v.mp||[];for(var j=0;j<l.length;j++)if(l[j].cv===cv){var fijo=v.h.hasAttribute('data-noche')||(v.h.hasAttribute('data-vivo')&&v.h.hasAttribute('data-modo'));v.mapa({cv:k,g:k.getContext('2d'),o:l[j].o},fijo?v.modo:modo);return true}}return false}
function viste(o,m){[].forEach.call(o.querySelectorAll('[data-vivo]:not([data-modo])>.vv,[data-tienda] .vv'),function(r){r.classList.remove('oscuro','claro');r.classList.add(m)});luz(o,m)}
window.Vivo={copia:copia,viste:viste,nuevo:function(h,o){return new Vivo(h,o)},tienda:tienda,estado:S,temas:T,orden:ORDEN,nombre:function(k){return NOM[k]||t('clasico')},t:t,gratis:GRATIS,pista:pista,paso:paso,todos:vivos};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',inicia);else inicia();
})();
