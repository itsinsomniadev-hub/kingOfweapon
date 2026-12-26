// Tout ce qui dépend du navigateur (à remplacer par des plugins natifs avec Capacitor)
const mobile=/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches);
const platform={
 load(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},
 save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}},
 async enterGame(){if(!mobile)return;
  try{await document.documentElement.requestFullscreen()}catch(e){}
  try{await screen.orientation.lock('landscape')}catch(e){}}
};
if(mobile)document.documentElement.classList.add('touch');
// Cycle de vie : pause en arrière-plan ou en portrait
const suspend=()=>{if(typeof input==='undefined')return;input.reset();if(playing)pause();if(AC)AC.suspend()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()});
addEventListener('blur',suspend);
matchMedia('(orientation: portrait)').addEventListener('change',e=>{if(e.matches&&mobile)suspend()});
document.addEventListener('gesturestart',e=>e.preventDefault());
// Hors ligne (mode avion)
if('serviceWorker'in navigator)try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}
