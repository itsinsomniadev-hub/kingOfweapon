// Couche d'entrée : la logique de jeu ne lit que input.down(action) et input.axis()
class InputProvider{
 constructor(){this.reset()}
 reset(){this.held={};this.stick=[0,0]}
 down(a){return !!this.held[a]}
 set(a,v){if(v&&!this.held[a]&&playing){if(a==='reload')startReload(me);if(a==='inspect')inspectT=1.6;if(a==='pause')return pause();if(a[0]==='w')switchWeapon(me,+a[1])}this.held[a]=v}
 axis(){const f=this.down('up')-this.down('down')-this.stick[1],r=this.down('right')-this.down('left')+this.stick[0],n=Math.max(1,Math.hypot(f,r));return[f/n,r/n]}
}
class DesktopInput extends InputProvider{
 constructor(){super();
  const K={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Space:'jump',ShiftLeft:'sprint',KeyC:'crouch',ControlLeft:'crouch',KeyQ:'cover',KeyG:'nade',KeyR:'reload',KeyV:'inspect',Escape:'pause',Digit1:'w0',Digit2:'w1',Digit3:'w2'};
  let drag=false;
  addEventListener('keydown',e=>{if(playing&&K[e.code]){e.preventDefault();this.set(K[e.code],true)}});
  addEventListener('keyup',e=>{if(K[e.code])this.set(K[e.code],false)});
  R.domElement.addEventListener('mousedown',e=>{drag=true;this.set(e.button===2?'ads':'fire',true);lock()});
  addEventListener('mouseup',()=>{drag=false;this.set('fire',false);this.set('ads',false)});
  addEventListener('mousemove',e=>{if(playing&&(document.pointerLockElement||drag))aim(e.movementX,e.movementY)});
  addEventListener('contextmenu',e=>e.preventDefault());
 }
}
// Icônes vectorielles (tracés SVG 24×24)
const ICON={fire:'M9 21h6v-9c0-4-1.500-7-3-9-1.500 2-3 5-3 9zM9 17h6',ads:'M12 4a8 8 0 100 16 8 8 0 000-16zM12 1v7M12 16v7M1 12h7M16 12h7',
 jump:'M14 3a2 2 0 110 4 2 2 0 010-4M5 9l5 1 3-1 5 3M11 10l1 5 5 2M12 15l-6 3',crouch:'M13 4a2 2 0 110 4 2 2 0 010-4M12 9l-3 6 7 1v5M9 15l-4 6M12 10l6 3',
 reload:'M19 12a7 7 0 11-2-5M18 2v6h-6',nade:'M12 8a7 7 0 100 14 7 7 0 000-14zM10 8V4h4v4M14 4l5 1v5',cover:'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5z',
 sprint:'M5 5l7 7-7 7M12 5l7 7-7 7',inspect:'M10 4a6 6 0 100 12 6 6 0 000-12zM15 15l6 6'};
class TouchInput extends InputProvider{
 constructor(){super();
  const box=$('touch'),pos={};box.style.display='block';
  const drags=(el,start,move,end)=>{let id=null,x,y;
   el.onpointerdown=e=>{e.preventDefault();id=e.pointerId;x=e.clientX;y=e.clientY;el.setPointerCapture(id);start(e)};
   el.onpointermove=e=>{if(e.pointerId!==id)return;move(e,...platform.vec(e.clientX-x,e.clientY-y));x=e.clientX;y=e.clientY};
   el.onpointerup=el.onpointercancel=e=>{if(e.pointerId===id){id=null;end()}}};
  const knob=$('joy').firstChild;
  const stick=e=>{const b=$('joy').getBoundingClientRect(),v=platform.vec(e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2);
   this.stick=v.map(c=>clamp(c/55,-1,1));knob.style.transform=`translate(${this.stick[0]*40}px,${this.stick[1]*40}px)`};
  drags($('joy'),stick,stick,()=>{this.stick=[0,0];knob.style.transform=''});
  drags($('look'),()=>{},(e,dx,dy)=>{if(playing)aim(dx*2,dy*2)},()=>{});
  // [action, droite, bas, échelle, bascule] en multiples de la taille d’un bouton
  for(const[act,r,u,k,toggle]of[['fire',.4,.6,1.4],['ads',.3,2.2,1,1],['crouch',2.1,.3,1,1],['jump',2,1.6,1],['reload',3.3,.3,1],['nade',.3,3.3,1],['cover',1.6,2.9,1,1],['inspect',3.3,1.5,.8],['sprint',0,3,1,1]]){
   const b=document.createElement('button');b.className='t';b.ariaLabel=act;b.dataset.hud=act;b.style.setProperty('--k',k);
   b.innerHTML=`<svg viewBox="0 0 24 24"><path d="${ICON[act]}"/></svg>`;
   const place=()=>{const p=pos[act],left=act==='sprint'; // sprint : au-dessus du joystick
    Object.assign(b.style,p?{left:p[0]+'%',top:p[1]+'%',right:'',bottom:''}:{top:'',left:left?'calc(60px + var(--sl))':'',right:left?'':`calc(${r} * var(--b) + 8px + var(--sr))`,bottom:left?'170px':`calc(${u} * var(--b))`})};
   place();
   const set=v=>{this.set(act,v);b.classList.toggle('on',this.down(act))};
   drags(b,()=>set(toggle?!this.down(act):true),()=>{},()=>{if(!toggle)set(false)});
   box.append(b)}
  const size=()=>document.documentElement.style.setProperty('--b',Math.min(+$('bsize').value,platform.h()/7)+'px');
  $('bsize').oninput=size;addEventListener('resize',size);size();
 }
 reset(){super.reset();document.querySelectorAll('.t').forEach(b=>b.classList.remove('on'));$('joy').firstChild.style.transform=''}
}
const input=mobile?new TouchInput():new DesktopInput();
[...$('slots').children].forEach((b,i)=>b.onpointerdown=()=>{if(playing)switchWeapon(me,i)});
$('mute').onclick=()=>{VOL=VOL?0:+$('vol').value||.5;$('mute').textContent=VOL?'🔊':'🔇'};
$('hold').onclick=()=>{if(playing)pause()};
$('quit').onclick=()=>{if(playing)pause();$('resume').hidden=true};
