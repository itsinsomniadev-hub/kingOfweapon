// Tout ce qui dépend du navigateur (à remplacer par des plugins natifs avec Capacitor)
const mobile=/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches);
let rotated=false;
const platform={
 load(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
 save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 w:()=>rotated?innerHeight:innerWidth,h:()=>rotated?innerWidth:innerHeight,
 // Conversion écran -> repère du jeu quand la rotation CSS est active
 vec:(x,y)=>rotated?[y,-x]:[x,y],
 point:e=>rotated?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY],
 layout(){rotated=mobile&&innerHeight>innerWidth;const root=document.documentElement,s=document.body.style;
  root.classList.toggle('rot',rotated);root.classList.toggle('short',this.h()<600);
  s.width=rotated?innerHeight+'px':'';s.height=rotated?innerWidth+'px':'';
  s.transform=rotated?`translate(${innerWidth}px,0) rotate(90deg)`:'';
  document.getElementById('note').textContent=rotated?'Paysage simulé : tenez l’appareil à l’horizontale':''},
 async enterGame(){const el=document.documentElement;
  try{await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}catch(e){}
  try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape');else if(screen.lockOrientation)screen.lockOrientation('landscape')}catch(e){}}
};
if(mobile)document.documentElement.classList.add('touch');
// Essai au chargement (souvent refusé sans geste), puis au premier toucher
if(mobile){platform.enterGame();addEventListener('pointerup',()=>platform.enterGame(),{once:true,capture:true})}
document.getElementById('full').onclick=()=>platform.enterGame();
// Cycle de vie : pause en arrière-plan
const suspend=()=>{if(typeof input==='undefined')return;input.reset();if(playing)pause();if(AC)AC.suspend()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
addEventListener('blur',suspend);
document.addEventListener('gesturestart',e=>e.preventDefault());
// Hors ligne (mode avion)
if('serviceWorker'in navigator)try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
