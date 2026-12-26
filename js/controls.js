// Contrôles (clavier, souris, tactile), caméra et effets visuels
const look={x:0,y:0},joy={x:0,y:0},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let camH=1.6,bob=0,shake=0,roll=0,cooking=false,wasCrouch=false,oldHp=100,parts=[];
addEventListener('mousemove',e=>{if(playing&&(document.pointerLockElement||drag))aim(e.movementX,e.movementY)});
addEventListener('contextmenu',e=>e.preventDefault());
function aim(dx,dy){const s=$('sens').value*.001*(keys.ADS?.5:1);look.x-=dx*s;look.y-=dy*s}
const nadeVel=()=>{const p=Math.min(1.4,me.pitch+.2),s=13+Math.max(0,me.pitch)*6,c=Math.cos(p)*s;
 return[-Math.sin(me.yaw)*c,Math.sin(p)*s,-Math.cos(me.yaw)*c]};

function control(dt){
 const k=Math.min(1,dt*25); // lissage de la visée
 me.yaw+=look.x*k;me.pitch=clamp(me.pitch+look.y*k,-1.5,1.5);look.x*=1-k;look.y*=1-k;
 if(me.dead){cooking=false;return}
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-joy.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+joy.x;
 const n=Math.max(1,Math.hypot(f,r));f/=n;r/=n;
 const down=!!(keys.KeyC||keys.ControlLeft),sin=Math.sin(me.yaw),cos=Math.cos(me.yaw);
 me.slideCd-=dt;
 if(down&&!wasCrouch&&me.sprint&&me.slideCd<=0){me.slideT=.7;me.slideCd=2.5;me.slide=[-sin,-cos];sound(90,.5,.5)}
 wasCrouch=down;me.slideT-=dt;
 const sliding=me.slideT>0;
 me.cover=false;
 if(keys.KeyQ&&!sliding){ // se coller à l’obstacle le plus proche
  let best=1.5,px,pz;
  for(const b of BOXES){const x=clamp(me.x,b.x0,b.x1),z=clamp(me.z,b.z0,b.z1),d=Math.hypot(x-me.x,z-me.z);if(d<best){best=d;px=x;pz=z}}
  if(best<1.5){me.cover=true;const s=Math.max(0,best-.45)/(best||1)*Math.min(1,dt*10);move(me,(px-me.x)*s,(pz-me.z)*s,0)}}
 me.crouch=down||sliding;
 me.sprint=!!keys.ShiftLeft&&f>.5&&!me.crouch&&!me.cover&&me.stamina>(me.sprint?0:.2);
 me.stamina=clamp(me.stamina+(me.sprint?-.25:.2)*dt,0,1);
 const v=(me.crouch||me.cover?2.4:me.sprint?7.8:keys.ADS?3:5)*dt;
 let dx=(-sin*f+cos*r)*v,dz=(-cos*f-sin*r)*v;
 if(sliding){const s=(4+me.slideT*11)*dt;dx=me.slide[0]*s+dx*.3;dz=me.slide[1]*s+dz*.3}
 if(keys.Space&&me.vy===0){me.vy=6;me.slideT=0}
 move(me,dx,dz,dt);
 if(me.vy===0&&(f||r)&&!sliding){const before=Math.sin(bob);bob+=dt*(me.sprint?13:me.crouch?6:9);
  if(before*Math.sin(bob)<0)sound(70,.08,me.crouch?.1:.4)}
 if(firing){const cp=Math.cos(me.pitch),dir=[-sin*cp,Math.sin(me.pitch),-cos*cp];
  let spread=.012+(f||r?.018:0)+recoil*.15+(me.vy?.05:0)+(sliding?.04:0);
  spread*=(me.crouch?.65:1)*(keys.ADS?.35:1);
  if(shoot(me,dir,spread)){recoil=Math.min(.2,recoil+.025);me.pitch+=.008;shake+=.006;flashT=.04}}
 if(keys.KeyG&&me.nades)cooking=true;
 else if(cooking){cooking=false;throwNade(me,nadeVel());sound(200,.15)}
}

// Caméra : hauteur progressive, balancement, inclinaison, tremblement, FOV
function view(dt){
 const k=Math.min(1,dt*10);
 camH+=((me.crouch?1:1.6)-camH)*k;roll+=((me.cover?.07:0)-roll)*k;
 if(me.hp<oldHp){shake+=.04;const h=$('hurt');h.animate([{opacity:.9},{opacity:h.style.opacity}],300);
  R.domElement.animate([{filter:'saturate(2) blur(2px)'},{filter:'none'}],250)}
 oldHp=me.hp;shake*=Math.exp(-7*dt);
 const b=me.sprint?.07:.03;
 cam.position.set(me.x,me.y+camH+Math.sin(bob*2)*b*.6+rand(-shake,shake),me.z);
 cam.rotation.set(me.pitch+rand(-shake,shake),me.yaw+Math.sin(bob)*b*.08,roll);
 cam.fov+=((keys.ADS?50:me.sprint||me.slideT>0?86:me.crouch?70:75)-cam.fov)*k;cam.updateProjectionMatrix();
}

function healthHud(){
 const hp=Math.max(0,me.hp)+'%';$('life').style.width=$('lag').style.width=hp;
 $('bar').classList.toggle('low',hp!=='0%'&&me.hp<35);
 $('num').textContent=me.dead?`Retour dans ${Math.ceil(me.dead)} s`:$('shownum').checked?Math.ceil(me.hp):'';
 $('stam').firstChild.style.width=me.stamina*100+'%';
 $('hurt').style.opacity=clamp(1-me.hp/100,0,.85);
}

const pan=(x,z)=>{const dx=x-me.x,dz=z-me.z;return clamp((Math.cos(me.yaw)*dx-Math.sin(me.yaw)*dz)/(Math.hypot(dx,dz)||1),-1,1)};
function puff(p,color,count,size=.06,speed=3){
 for(let i=0;i<count;i++){const m=mesh(size,size,size,color,...p);m.material.emissive.set(color);scene.add(m);
  parts.push({m,t:rand(.2,.7),v:[rand(-speed,speed),rand(0,speed),rand(-speed,speed)]})}
}
function boom(p){
 puff(p,0xffaa22,30,.3,8);puff(p,0x666666,25,.5,3);puff(p,0x332211,20,.1,11);
 const d=Math.hypot(p[0]-me.x,p[2]-me.z),g=Math.max(.15,1-d/50);
 sound(110,1,g*3,pan(p[0],p[2]));shake+=Math.max(0,.15-d*.008);
}
const balls=new Map(),arc=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xffffff}));
scene.add(arc);arc.frustumCulled=false;
function fx(dt){
 parts=parts.filter(q=>{q.t-=dt;q.v[1]-=9*dt;q.m.position.x+=q.v[0]*dt;q.m.position.y+=q.v[1]*dt;q.m.position.z+=q.v[2]*dt;
  if(q.t>0)return true;scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();return false});
 for(const n of G.nades){if(!balls.has(n)){const m=mesh(.2,.25,.2,0x3d5a2a);scene.add(m);balls.set(n,m)}balls.get(n).position.set(...n.p)}
 for(const[n,m]of balls)if(!G.nades.includes(n)){scene.remove(m);balls.delete(n)}
 arc.visible=cooking;
 if(cooking){const n={p:eye(me),v:nadeVel()},pts=[];
  for(let i=0;i<45;i++){stepNade(n,.03);pts.push(new THREE.Vector3(...n.p))}
  arc.geometry.setFromPoints(pts)}
}

// Tactile
const mobile=/Android|iPhone|iPad|Mobi/i.test(navigator.userAgent)||(navigator.maxTouchPoints>0&&matchMedia('(pointer:coarse)').matches);
if(mobile){
 $('touch').style.display='block';$('map').style.zoom=.7;
 const drags=(el,move,end)=>{let id=null,x,y;
  el.onpointerdown=e=>{id=e.pointerId;x=e.clientX;y=e.clientY;el.setPointerCapture(id)};
  el.onpointermove=e=>{if(e.pointerId!==id)return;move(e,e.clientX-x,e.clientY-y);x=e.clientX;y=e.clientY};
  el.onpointerup=el.onpointercancel=()=>{id=null;end&&end()}};
 drags($('look'),(e,dx,dy)=>{if(playing)aim(dx*2,dy*2)});
 drags($('joy'),e=>{const b=$('joy').getBoundingClientRect();
  joy.x=clamp((e.clientX-b.left)/65-1,-1,1);joy.y=clamp((e.clientY-b.top)/65-1,-1,1)},()=>joy.x=joy.y=0);
 // [icône, nom, code, bascule, colonne, rangée]
 for(const[icon,label,code,toggle,c,r]of[['🔫','Tir','FIRE',0,0,1],['🎯','Viser','ADS',1,1,1],['⤴','Saut','Space',0,0,2],['🏃','Courir','ShiftLeft',1,1,2],['⬇','S’accroupir, glisser','KeyC',1,2,1],['🛡','Se couvrir','KeyQ',1,2,2],['🔄','Recharger','R',0,0,3],['💣','Grenade','KeyG',0,1,3],['⏸','Pause','P',0,2,3]]){
  const b=document.createElement('button');b.className='t';b.textContent=icon;b.ariaLabel=label;
  b.style.right=`calc(${c} * (var(--b) + 8px) + 10px)`;b.style.bottom=`calc(${r-1} * (var(--b) + 8px) + 54px)`;
  const set=v=>{if(code==='FIRE')firing=v;else keys[code]=v;b.style.background=v?'#ffb22ecc':''};
  b.onpointerdown=e=>{e.preventDefault();if(code==='R')startReload(me);else if(code==='P')pause();else set(toggle?!keys[code]:true)};
  b.onpointerup=b.onpointercancel=b.onpointerleave=()=>{if(!toggle)set(false)};
  $('touch').append(b)}
 const size=()=>$('touch').style.setProperty('--b',$('bsize').value+'px');$('bsize').oninput=size;size();
}
