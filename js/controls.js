// Contrôles (clavier, souris, tactile), caméra et effets visuels
const look={x:0,y:0},joy={x:0,y:0},clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let camH=1.6,bob=0,shake=0,roll=0,cooking=false,wasCrouch=false,wasSlide=false,inspectT=0,decals=[],oldHp=100,parts=[];
function aim(dx,dy){const s=$('sens').value*.001*(input.down('ads')?.5:1)*aimSlow;look.x-=dx*s;look.y-=dy*s}
const nadeVel=()=>{const p=Math.min(1.4,me.pitch+.2),s=13+Math.max(0,me.pitch)*6,c=Math.cos(p)*s;
 return[-Math.sin(me.yaw)*c,Math.sin(p)*s,-Math.cos(me.yaw)*c]};

function control(dt){
 const k=Math.min(1,dt*25); // lissage de la visée
 me.yaw+=look.x*k;me.pitch=clamp(me.pitch+look.y*k,-1.5,1.5);look.x*=1-k;look.y*=1-k;
 assist(dt);
 if(me.dead){cooking=false;return}
 let[f,r]=input.axis();
 const down=input.down('crouch'),sin=Math.sin(me.yaw),cos=Math.cos(me.yaw);
 me.slideCd-=dt;
 const sl=input.down('slide'),go=down&&!wasCrouch||sl&&!wasSlide;wasSlide=sl;
 if(go&&me.sprint&&me.slideCd<=0){me.slideT=.7;me.slideCd=2.5;me.slide=[-sin,-cos];sound(90,.5,.5)}
 wasCrouch=down;me.slideT-=dt;
 const sliding=me.slideT>0;
 me.cover=false;
 if(input.down('cover')&&!sliding){ // se coller à l’obstacle le plus proche
  let best=1.5,px,pz;
  for(const b of BOXES){const x=clamp(me.x,b.x0,b.x1),z=clamp(me.z,b.z0,b.z1),d=Math.hypot(x-me.x,z-me.z);if(d<best){best=d;px=x;pz=z}}
  if(best<1.5){me.cover=true;const s=Math.max(0,best-.45)/(best||1)*Math.min(1,dt*10);move(me,(px-me.x)*s,(pz-me.z)*s,0)}}
 me.crouch=down||sliding;
 me.sprint=input.down('sprint')&&f>.5&&!me.crouch&&!me.cover&&me.stamina>(me.sprint?0:.2);
 me.stamina=clamp(me.stamina+(me.sprint?-.25:.2)*dt,0,1);
 const v=(me.crouch||me.cover?2.4:me.sprint?7.8:input.down('ads')?3:5)*dt;
 let dx=(-sin*f+cos*r)*v,dz=(-cos*f-sin*r)*v;
 if(sliding){const s=(4+me.slideT*11)*dt;dx=me.slide[0]*s+dx*.3;dz=me.slide[1]*s+dz*.3}
 if(input.down('jump')&&me.vy===0){me.vy=6;me.slideT=0}
 const d=Math.min(1,dt*14); // amortissement des changements de direction
 me.mx=(me.mx||0)+(dx/dt-(me.mx||0))*d;me.mz=(me.mz||0)+(dz/dt-(me.mz||0))*d;
 move(me,me.mx*dt,me.mz*dt,dt);
 if(me.vy===0&&(f||r)&&!sliding){const before=Math.sin(bob);bob+=dt*(me.sprint?13:me.crouch?6:9);
  if(before*Math.sin(bob)<0)sound(70,.08,me.crouch?.1:.4)}
 if(input.down('fire')){const cp=Math.cos(me.pitch),dir=[-sin*cp,Math.sin(me.pitch),-cos*cp];
  let spread=.012+(f||r?.018:0)+recoil*.15+(me.vy?.05:0)+(sliding?.04:0);
  spread*=(me.crouch?.65:1)*(input.down('ads')?.35:1);
  if(shoot(me,dir,spread)){recoil=Math.min(.2,recoil+.025);me.pitch+=.008;shake+=.006;flashT=.04}}
 if(input.down('nade')&&me.nades)cooking=true;
 else if(cooking){cooking=false;throwNade(me,nadeVel());sound(200,.15)}
}

// Caméra : hauteur progressive, balancement, inclinaison, tremblement, FOV
function view(dt){
 const k=Math.min(1,dt*10);
 camH+=((me.crouch?1:1.6)-camH)*k;roll+=((me.cover?.07:0)-roll)*k;
 if(me.hp<oldHp){shake+=.04;const h=$('hurt');h.animate([{opacity:.9},{opacity:h.style.opacity}],300);
  R.domElement.animate([{filter:'drop-shadow(5px 0 0 #f005) drop-shadow(-5px 0 0 #0ff5)'},{filter:'none'}],250)}
 oldHp=me.hp;shake*=Math.exp(-7*dt);
 const b=me.sprint?.07:.03;
 cam.position.set(me.x,me.y+camH+Math.sin(bob*2)*b*.6+rand(-shake,shake),me.z);
 cam.rotation.set(me.pitch+rand(-shake,shake),me.yaw+Math.sin(bob)*b*.08,roll);
 cam.fov+=((input.down('ads')?50:me.sprint||me.slideT>0?86:me.crouch?70:75)-cam.fov)*k;cam.updateProjectionMatrix();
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
function slotsHud(){
 [...$('slots').children].forEach((b,i)=>{b.className=i===me.wi?'on':'';
  b.textContent=['Fusil ','Pistolet ','Couteau'][i]+(i<2?`${i===me.wi?me.ammo:me.clips[i]}/${me.res[i]}`:'')+(i===me.wi&&me.reload?' ⟳':'')});
 $('nades').textContent=`Grenades ${me.nades}`;
}
function fx(dt){
 for(const[i,a]of G.actors.entries()){ // pas spatialisés des bots et ombres des personnages
  if(!a.isBot||a.dead)continue;
  a.walked=(a.walked||0)+Math.min(1,Math.hypot(a.x-(a.ox??a.x),a.z-(a.oz??a.z)));a.ox=a.x;a.oz=a.z;
  if(a.walked>1.8){a.walked=0;const g=1-Math.hypot(a.x-me.x,a.z-me.z)/18;if(g>0)sound(65,.08,g*.5,pan(a.x,a.z))}
  if(!mobile)models[i].traverse(o=>o.castShadow=true)}
 parts=parts.filter(q=>{q.t-=dt;q.v[1]-=9*dt;q.m.position.x+=q.v[0]*dt;q.m.position.y+=q.v[1]*dt;q.m.position.z+=q.v[2]*dt;
  if(q.t>0)return true;scene.remove(q.m);q.m.geometry.dispose();q.m.material.dispose();return false});
 for(const n of G.nades){if(!balls.has(n)){const m=mesh(.2,.25,.2,0x3d5a2a);scene.add(m);balls.set(n,m)}balls.get(n).position.set(...n.p)}
 for(const[n,m]of balls)if(!G.nades.includes(n)){scene.remove(m);balls.delete(n)}
 arc.visible=cooking;
 if(cooking){const n={p:eye(me),v:nadeVel()},pts=[];
  for(let i=0;i<45;i++){stepNade(n,.03);pts.push(new THREE.Vector3(...n.p))}
  arc.geometry.setFromPoints(pts)}
}

// Impacts, traces, sang et étuis
function shotFx(e){
 if(e.a.wi===2&&!e.hit)return;
 if(e.hit)puff(e.end,0xaa0000,8,.07,2);
 else if(Math.hypot(...e.end.map((v,i)=>v-eye(e.a)[i]))<90){puff(e.end,0xffc060,4);
  const m=mesh(.09,.09,.09,0x111111,...e.end);scene.add(m);decals.push(m);
  if(decals.length>40){const o=decals.shift();scene.remove(o);o.geometry.dispose();o.material.dispose()}}
 if(e.a===me)puff([me.x+Math.cos(me.yaw)*.25,me.y+camH-.2,me.z-Math.sin(me.yaw)*.25],0xc9a227,1,.04,1.5);
}
// Ombres statiques (désactivées sur mobile pour tenir 60 FPS)
if(mobile)R.setPixelRatio(Math.min(devicePixelRatio,1.5));
else{R.shadowMap.enabled=true;sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-35,right:35,top:30,bottom:-30});
 sun.shadow.mapSize.set(2048,2048);scene.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})}
