// Couche d'entrée : la logique de jeu ne lit que input.down(action) et input.axis()
class InputProvider{
 constructor(){this.reset()}
 reset(){this.held={};this.stick=[0,0]}
 down(a){return !!this.held[a]}
 set(a,v){if(v&&!this.held[a]&&playing){if(a==='reload')startReload(me);if(a==='inspect')inspectT=1.6;if(a==='pause')return pause()}this.held[a]=v}
 axis(){const f=this.down('up')-this.down('down')-this.stick[1],r=this.down('right')-this.down('left')+this.stick[0],n=Math.max(1,Math.hypot(f,r));return[f/n,r/n]}
}
class DesktopInput extends InputProvider{
 constructor(){super();
  const K={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',Space:'jump',ShiftLeft:'sprint',KeyC:'crouch',ControlLeft:'crouch',KeyQ:'cover',KeyG:'nade',KeyR:'reload',KeyV:'inspect',Escape:'pause'};
  let drag=false;
  addEventListener('keydown',e=>{if(playing&&K[e.code]){e.preventDefault();this.set(K[e.code],true)}});
  addEventListener('keyup',e=>{if(K[e.code])this.set(K[e.code],false)});
  R.domElement.addEventListener('mousedown',e=>{drag=true;this.set(e.button===2?'ads':'fire',true);lock()});
  addEventListener('mouseup',()=>{drag=false;this.set('fire',false);this.set('ads',false)});
  addEventListener('mousemove',e=>{if(playing&&(document.pointerLockElement||drag))aim(e.movementX,e.movementY)});
  addEventListener('contextmenu',e=>e.preventDefault());
 }
}
class TouchInput extends InputProvider{
 constructor(){super();
  const box=$('touch'),pos=platform.load('buttons')||{};let editing=false;box.style.display='block';$('map').style.zoom=.7;
  // Chaque élément suit son propre doigt (multi-touch)
  const drags=(el,start,move,end)=>{let id=null,x,y;
   el.onpointerdown=e=>{e.preventDefault();id=e.pointerId;x=e.clientX;y=e.clientY;el.setPointerCapture(id);start(e)};
   el.onpointermove=e=>{if(e.pointerId!==id)return;move(e,e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY};
   el.onpointerup=el.onpointercancel=e=>{if(e.pointerId===id){id=null;end()}}};
  const stick=e=>{const b=$('joy').getBoundingClientRect();this.stick=[clamp((e.clientX-b.left)/65-1,-1,1),clamp((e.clientY-b.top)/65-1,-1,1)]};
  drags($('joy'),stick,stick,()=>this.stick=[0,0]);
  drags($('look'),()=>{},(e,dx,dy)=>{if(playing)aim(dx*2,dy*2)},()=>{});
  // [icône, action, bascule, colonne, rangée] : ancrés au coin inférieur droit
  for(const[icon,act,toggle,c,r]of[['🔫','fire',0,0,1],['🎯','ads',1,1,1],['⤴','jump',0,0,2],['🏃','sprint',1,1,2],['⬇','crouch',1,2,1],['⛸','slide',0,3,1],['🛡','cover',1,2,2],['🔄','reload',0,0,3],['💣','nade',0,1,3],['🔍','inspect',0,2,3],['⏸','pause',0,3,3]]){
   const b=document.createElement('button');b.className='t';b.textContent=icon;b.ariaLabel=act;
   const place=()=>{const p=pos[act];
    b.style.left=p?p[0]+'%':'';b.style.top=p?p[1]+'%':'';
    b.style.right=p?'':`calc(${c} * (var(--b) + 8px) + 10px + env(safe-area-inset-right,0px))`;
    b.style.bottom=p?'':`calc(${r-1} * (var(--b) + 8px) + 20px)`};
   place();
   const set=v=>{this.set(act,v);b.style.background=this.down(act)?'#ffb22ecc':''};
   drags(b,()=>{if(!editing)set(toggle?!this.down(act):true)},
    e=>{if(editing){pos[act]=[clamp(e.clientX/innerWidth*100-4,3,90),clamp(e.clientY/innerHeight*100-7,0,85)];place()}},
    ()=>{if(editing)platform.save('buttons',pos);else if(!toggle)set(false)});
   box.append(b)}
  const size=()=>box.style.setProperty('--b',$('bsize').value+'px');$('bsize').oninput=size;size();
  $('edit').hidden=false;
  const edit=v=>{editing=v;$('menu').style.display=v?'none':'flex';$('done').style.display=v?'block':'none'};
  $('edit').onclick=()=>edit(true);$('done').onclick=()=>edit(false);
 }
 reset(){super.reset();document.querySelectorAll('.t').forEach(b=>b.style.background='')}
}
const input=mobile?new TouchInput():new DesktopInput();
