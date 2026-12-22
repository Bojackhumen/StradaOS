/* StradaOS · comportamiento común de la portada y las páginas: modo claro/oscuro, menú, aparición al bajar, profundidad,
   galería que pasa de lado, contadores y datos de GitHub (datos.json lo escribe paginas.py al publicar). */
(function(){
'use strict';
var D=document,R=D.documentElement,BASE=(function(){var s=D.currentScript;return s?s.src.replace(/web\.js.*$/,''):'/'})();
var quieto=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function $$(s,r){return[].slice.call((r||D).querySelectorAll(s))}function $(s,r){return(r||D).querySelector(s)}
R.classList.add('js');if(window.icos)icos();
/* modo claro */
var cor=0;
function tema(t,e){
  function f(){R.classList.add('cambia');R.setAttribute('data-tema',t);try{localStorage.setItem('tema',t)}catch(_){}var m=$('meta[name=theme-color]');if(m)m.content=t==='claro'?'#F5F6F9':'#0A0B0E';D.dispatchEvent(new CustomEvent('temachange',{detail:t}));requestAnimationFrame(function(){requestAnimationFrame(function(){R.classList.remove('cambia')})})}
  if(quieto||!e||!D.body.animate){f();return}
  if(cor)return;cor=1;
  var b=e.currentTarget.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2,r=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))+20;
  var cir=[{clipPath:'circle(0px at '+x+'px '+y+'px)'},{clipPath:'circle('+r+'px at '+x+'px '+y+'px)'}],op={duration:650,easing:'cubic-bezier(.65,0,.2,1)',fill:'forwards'};
  if(D.startViewTransition&&matchMedia('(hover:hover) and (pointer:fine)').matches&&innerWidth>900){
    var vt=D.startViewTransition(f);vt.finished.then(function(){cor=0},function(){cor=0});
    vt.ready.then(function(){op.pseudoElement='::view-transition-new(root)';R.animate(cir,op)}).catch(function(){});return}
  /* Celulares y tablets: el mismo círculo, pero con una copia propia de lo que se ve (Samsung Internet aplasta las «fotos» de startViewTransition).
     Hay dos formas de moverlo y NO son intercambiables (probado por Andrés en su celular, 22 dic. 2026):
     · Chrome y los demás: circulo(), con clip-path. Con transform, Chrome deja la pantalla vacía unos 100 ms al terminar.
     · Samsung Internet: circuloSamsung(), solo con transform. Con clip-path va a tirones. */
  /SamsungBrowser/i.test(navigator.userAgent)?circuloSamsung():circulo();
  function circulo(){
  var c;if(window.Vivo)Vivo.quieto=true;
  function fin(){f();if(window.Vivo)Vivo.quieto=false;requestAnimationFrame(function(){requestAnimationFrame(function(){if(c)c.remove();cor=0})})}
  try{c=copiar(t)}catch(_){c=null;fin();return}
  requestAnimationFrame(function(){requestAnimationFrame(function(){c.style.visibility='';c.animate(cir,op).onfinish=fin})})}
  function circuloSamsung(){
  /* el marco redondo crece con transform y lo de adentro se encoge al revés: la página se ve quieta y todo lo mueve la GPU. Lo demás se congela. */
  var c,q=[];if(window.Vivo)Vivo.quieto=true;
  if(D.getAnimations)q=D.getAnimations().filter(function(a){return a.animationName&&a.playState==='running'});q.forEach(function(a){a.pause()});
  function suelta(){if(!cor)return;removeEventListener('scroll',suelta);if(c)c.remove();q.forEach(function(a){try{if(a.effect&&a.effect.target.isConnected)a.play()}catch(_){}});if(window.Vivo)Vivo.quieto=false;cor=0}
  /* El navegador no pinta lo que está tapado: si se quita la copia de golpe, la página de abajo sale un instante sin textos. Por eso la copia queda
     primero casi opaca (ya no «tapa» y la página se pinta debajo) y después se desvanece. Si la persona desliza, se quita de una vez. */
  function fin(){f();if(!c)return suelta();c.style.opacity='.99';addEventListener('scroll',suelta,{passive:true});
    setTimeout(function(){if(!cor)return;c.animate([{opacity:.99},{opacity:0}],{duration:160,easing:'ease-in',fill:'forwards'}).onfinish=suelta},220)}
  try{c=copiar(t,x,y,r)}catch(_){c=null;fin();return}
  var N=120,ka=[],kb=[],k;for(k=0;k<=N;k++){var u=k/N,e1=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2,z=Math.max(.012,e1);ka.push({transform:'scale('+z+')'});kb.push({transform:'scale('+1/z+')'})}
  /* primero se dibuja, casi transparente, para que el arranque no espere a la GPU */
  c.style.opacity='.004';c.style.visibility='';
  var n=0;(function ya(){if(++n<4)return requestAnimationFrame(ya);c.style.opacity='';var o={duration:620,fill:'both'};c.firstChild.animate(kb,o);c.animate(ka,o).onfinish=fin})()}}
/* copia, en el tema t, solo de las partes de la página que están en pantalla, cada una en su mismo sitio */
function copiar(t,x,y,r){
  var g=D.createElement('div'),o=D.createElement('div'),w=R.clientWidth,h=innerHeight,ma=D.createElement('main'),par=[];
  o.className='copia';o.setAttribute('data-tema',t);o.setAttribute('aria-hidden','true');o.style.cssText='visibility:hidden;width:'+w+'px;height:'+h+'px';
  if(r){g.className='copia-r';g.setAttribute('aria-hidden','true');g.style.cssText='visibility:hidden;left:'+(x-r)+'px;top:'+(y-r)+'px;width:'+2*r+'px;height:'+2*r+'px';
    o.style.cssText='left:'+(r-x)+'px;top:'+(r-y)+'px;width:'+w+'px;height:'+h+'px;transform-origin:'+x+'px '+y+'px';g.appendChild(o)}else g=o;
  function pon1(n,donde){var q=n.getBoundingClientRect(),cs=getComputedStyle(n);if(q.bottom<-60||q.top>h+60||!q.height||cs.visibility==='hidden')return;
    var k=n.cloneNode(true),s=k.style;s.position='absolute';s.margin='0';s.left=q.left+'px';s.right='auto';s.top=q.top+'px';s.bottom='auto';s.width=q.width+'px';s.height=q.height+'px';if(cs.position==='fixed')s.transform='none';s.zIndex=cs.zIndex;donde.appendChild(k);par.push([n,k])}
  var m0=$('body>main');if(m0){[].forEach.call(m0.children,function(n){pon1(n,ma)});o.appendChild(ma)}
  [].forEach.call(D.body.children,function(n){if(n!==m0&&n!==g&&!/^(SCRIPT|STYLE|MAIN)$/.test(n.tagName))pon1(n,o)});
  $$('img',o).forEach(function(i){i.loading='eager';i.decoding='sync'});
  D.body.appendChild(g);
  par.forEach(function(p){
    /* un margen que se salía del bloque ya no se sale en la copia: se corrige con el primer hijo */
    var h1=p[0].firstElementChild,h2=p[1].firstElementChild,dy=h1&&h2?h1.getBoundingClientRect().top-h2.getBoundingClientRect().top:0;if(Math.abs(dy)>.4&&Math.abs(dy)<140)p[1].style.top=(parseFloat(p[1].style.top)+dy)+'px';
    var a=$$('*',p[0]),b=$$('*',p[1]);
    a.forEach(function(n,i){var k=b[i];if(!k)return;
      if(n.scrollLeft)k.scrollLeft=n.scrollLeft;
      if(n.tagName==='CANVAS'){if(!(window.Vivo&&Vivo.copia(n,k,t)))try{k.getContext('2d').drawImage(n,0,0)}catch(_){}}
      if(n.classList.contains('gale-p')){k.style.position='relative';var q=n.getBoundingClientRect(),z=k.getBoundingClientRect();k.style.top=(q.top-z.top)+'px'}});
    /* las animaciones siguen en el mismo punto que en la página */
    if(p[0].getAnimations){var id=function(x,l,r0){var e=x.effect;return(e.target===r0?-1:l.indexOf(e.target))+'|'+(e.pseudoElement||'')+'|'+x.animationName},M={};
      p[0].getAnimations({subtree:true}).forEach(function(x){if(x.animationName)M[id(x,a,p[0])]=x.currentTime});
      p[1].getAnimations({subtree:true}).forEach(function(x){if(!x.animationName)return;var c0=M[id(x,b,p[1])];if(r)x.pause();if(c0!=null)x.currentTime=c0})}});
  if(window.Vivo)Vivo.viste(o,t);
  return g}
$$('[data-sol]').forEach(function(b){b.addEventListener('click',function(e){tema(R.getAttribute('data-tema')==='claro'?'oscuro':'claro',e)})});
/* menú del celular */
var mb=$('.menu-b'),mm=$('.menu-m');if(mb&&mm){var ab=function(o){mm.classList.toggle('on',o);mb.setAttribute('aria-expanded',o)};mb.addEventListener('click',function(e){e.stopPropagation();ab(!mm.classList.contains('on'))});D.addEventListener('click',function(e){if(!mm.contains(e.target)||e.target.closest('a'))ab(false)});D.addEventListener('keydown',function(e){if(e.key==='Escape')ab(false)})}
/* el menú del celular copia los enlaces de la cabecera */
function copia(){if(!mm)return;mm.innerHTML='';$$('.cab ul a').forEach(function(a){var n=a.cloneNode(true);n.removeAttribute('data-i18n');mm.appendChild(n)})}copia();D.addEventListener('langchange',copia);
/* menú de idiomas de las páginas de contenido (en la portada lo maneja i18n.js) */
var lg=$('.lang[data-enlaces]');if(lg){var lb=$('.lang-btn',lg);lb.addEventListener('click',function(e){e.stopPropagation();lb.setAttribute('aria-expanded',lg.classList.toggle('open'))});D.addEventListener('click',function(e){if(!lg.contains(e.target))lg.classList.remove('open')});D.addEventListener('keydown',function(e){if(e.key==='Escape')lg.classList.remove('open')})}
/* aparición */
var ver=$$('.rv,.graf,[data-count]');
if('IntersectionObserver'in window&&!quieto){var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;io.unobserve(e.target);e.target.classList.add('in');cuenta(e.target)})},{threshold:.12,rootMargin:'0px 0px -6% 0px'});ver.forEach(function(e){io.observe(e)})}else ver.forEach(function(e){e.classList.add('in');cuenta(e,1)});
function num(v,d){return v.toLocaleString(R.lang||'es',{minimumFractionDigits:d,maximumFractionDigits:d})}
function cuenta(e,ya){if(!e.hasAttribute('data-count'))return;var v=+e.getAttribute('data-count'),d=+(e.getAttribute('data-dec')||0),t0;e._ok=1;if(ya||v===0||quieto){e.textContent=num(v,d);return}(function f(n){t0=t0||n;var p=Math.min(1,(n-t0)/1300);e.textContent=num(v*(1-Math.pow(1-p,4)),d);if(p<1)requestAnimationFrame(f)})(performance.now())}
/* todo lo que se mueve con la página, en un solo cuadro */
var cab=$('.cab'),px=$$('[data-px]'),inc=$$('[data-incl]'),gals=$$('.gale'),pr=$('[data-lee]'),uy=0,ped=false,vh=innerHeight,vw=innerWidth;
function mide(){vh=innerHeight;vw=innerWidth;px.forEach(function(e){e.style.transform='';var r=e.getBoundingClientRect();e._y=r.top+scrollY+r.height/2});inc.forEach(function(e){var r=e.parentNode.getBoundingClientRect();e._y=r.top+scrollY;e._h=r.height});
  gals.forEach(function(g){var c=$('.gale-c',g),gt=$('.gale-t',g),col=vw<860;if(gt&&col!==g.classList.contains('col')){g.classList.toggle('col',col);if(col)c.parentNode.insertBefore(gt,c);else c.insertBefore(gt,c.firstChild)}
    if(quieto){g.classList.add('quieta');return}g._d=Math.max(0,c.scrollWidth-vw);g.style.height=(g._d*1.05+$('.gale-p',g).offsetHeight)+'px';g._f=$$('.fo,.gale-f',c).map(function(f){return[f,f.offsetLeft,f.offsetWidth]})});mueve()}
function mueve(){ped=false;var y=scrollY;
  if(cab){if(y>420&&y>uy+6)cab.classList.add('baja');else if(y<uy-6||y<420)cab.classList.remove('baja')}uy=y;
  if(pr){var h=R.scrollHeight-vh;pr.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')'}
  if(quieto)return;
  px.forEach(function(e){var d=e._y-y-vh/2;if(Math.abs(d)<vh*1.3)e.style.transform='translate3d(0,'+(d*+e.getAttribute('data-px')*(vw<860?.3:1)).toFixed(1)+'px,0)'});
  inc.forEach(function(e){var p=Math.max(0,Math.min(1,(e._y-y-vh*.12)/(vh*.72)));e.style.transform='perspective(1500px) rotateX('+(p*+e.getAttribute('data-incl')).toFixed(2)+'deg) scale('+(1-p*.09).toFixed(3)+')'});
  gals.forEach(function(g){if(!g._f)return;var top=g.offsetTop,t=(y-top)/(g.offsetHeight-vh);if(y<top-vh||y>top+g.offsetHeight)return;t=Math.max(0,Math.min(1,t));var x=-g._d*t;$('.gale-c',g).style.transform='translate3d('+x.toFixed(1)+'px,0,0)';g.style.setProperty('--p',t);
    g._f.forEach(function(f){var c=(f[1]+f[2]/2+x-vw/2)/vw,k=Math.max(-1.2,Math.min(1.2,c));if(f[0].className==='gale-f'){f[0].style.setProperty('--e',Math.max(0,Math.min(1,c*1.5)).toFixed(3));return}f[0].style.setProperty('--ix',(-k*f[2]*.055).toFixed(1)+'px');f[0].style.setProperty('--ry',(k*-9).toFixed(2)+'deg');f[0].style.setProperty('--sc',(1-Math.abs(k)*.06).toFixed(3))})})}
addEventListener('scroll',function(){if(!ped){ped=true;requestAnimationFrame(mueve)}},{passive:true});
var aw=innerWidth;addEventListener('resize',function(){if(innerWidth!==aw||innerWidth>900){aw=innerWidth;mide()}});addEventListener('load',mide);D.addEventListener('langchange',function(){setTimeout(mide,60)});if('ResizeObserver'in window)new ResizeObserver(function(){clearTimeout(mide.t);mide.t=setTimeout(function(){if(Math.abs((mide.h||0)-D.body.offsetHeight)>4){mide.h=D.body.offsetHeight;mide()}},120)}).observe(D.body);mide();
/* volver arriba */
var arr=$('.arriba');if(arr){arr.addEventListener('click',function(){scrollTo({top:0,behavior:quieto?'auto':'smooth'})});var sube=function(){var h=R.scrollHeight-innerHeight;arr.classList.toggle('on',scrollY>innerHeight*1.2);arr.style.setProperty('--av',h>0?Math.min(1,scrollY/h):0)};addEventListener('scroll',sube,{passive:true});sube()}
/* tarjetas que siguen el puntero */
if(matchMedia('(hover:hover)').matches&&!quieto)$$('.foco').forEach(function(c){c.addEventListener('pointermove',function(e){var r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;c.style.setProperty('--mx',x*100+'%');c.style.setProperty('--my',y*100+'%')})});
/* datos de GitHub */
var gd=$$('[data-gh]'),cj=$$('.barras');
function pon(k,v){$$('[data-gh="'+k+'"]').forEach(function(e){if(typeof v==='number'){e.setAttribute('data-count',v);if(e._ok||!('IntersectionObserver'in window)||quieto)e.textContent=num(v,0);else io.observe(e)}else e.textContent=v})}
if(gd.length||cj.length)fetch(BASE+'datos.json').then(function(r){return r.json()}).then(function(d){
  ['estrellas','forks','descargas','personas','version'].forEach(function(k){if(d[k]!=null)pon(k,d[k])});
  cj.forEach(function(b){var l=d.versiones,m=Math.max.apply(null,l.map(function(x){return x[1]})),im=l.findIndex(function(x){return x[1]===m});b.innerHTML=l.map(function(x,i){var fin=i===l.length-1;return'<div class="'+(i===im?'top':fin?'fin':'')+'" style="--h:'+Math.max(2,x[1]/m*88).toFixed(1)+';--dd:'+i*45+'ms"><i></i>'+(i===im||(fin&&im<l.length-2)?'<b>'+num(x[1],0)+'</b>':'')+'<em><strong>'+num(x[1],0)+'</strong> · '+x[0]+'</em></div>'}).join('');b.setAttribute('role','img');b.setAttribute('aria-label',l.map(function(x){return x[0]+': '+x[1]}).join(', '));var e=b.nextElementSibling;if(e)e.innerHTML='<span>'+l[0][0]+'</span><span>'+l[l.length-1][0]+'</span>'});
  return fetch('https://api.github.com/repos/lordnordic-debug/StradaOS').then(function(r){return r.ok?r.json():null}).then(function(r){if(r){pon('estrellas',r.stargazers_count);pon('forks',r.forks_count)}})}).catch(function(){});
window.Web={copiar:copiar,num:num,tema:tema,mide:mide};
})();
/* índice de las guías: marca la sección que se está leyendo */
(function(){var l=[].slice.call(document.querySelectorAll('.toc:not([hidden]) a'));if(!l.length||!('IntersectionObserver'in window))return;var m={};l.forEach(function(a){m[a.getAttribute('href').slice(1)]=a});
var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){l.forEach(function(a){a.classList.remove('on')});m[e.target.id].classList.add('on')}})},{rootMargin:'-12% 0px -74% 0px'});Object.keys(m).forEach(function(i){var h=document.getElementById(i);if(h)o.observe(h)})})();
