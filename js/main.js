// Rendu, entrées, HUD et boucle de jeu
const $=id=>document.getElementById(id);
const R=new THREE.WebGLRenderer({antialias:true});document.body.prepend(R.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9fb8c8);scene.fog=new THREE.Fog(0x9fb8c8,30,90);
const cam=new THREE.PerspectiveCamera(75,1,.05,200);cam.rotation.order='YXZ';scene.add(cam);
scene.add(new THREE.HemisphereLight(0xffffff,0x555044,.9));
const sun=new THREE.DirectionalLight(0xffe2b0,.6);sun.position.set(10,20,5);scene.add(sun);
const mesh=(w,h,d,c,x=0,y=0,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshLambertMaterial({color:c}));m.position.set(x,y,z);return m};
scene.add(mesh(62,.2,42,0x55595e,0,-.1,0));
for(const b of BOXES)scene.add(mesh(b.x1-b.x0,b.h,b.z1-b.z0,b.h>3?0xb8a48a:b.h>2?0x8d6e5a:0x6f7d4e,(b.x0+b.x1)/2,b.h/2,(b.z0+b.z1)/2));
// Arme du joueur et flash de bouche
const gun=new THREE.Group();gun.add(mesh(.08,.1,.5,0x222222),mesh(.05,.14,.07,0x333333,0,-.1,.08));
const flash=mesh(.09,.09,.09,0xffdd55,0,0,-.3);flash.material.emissive.set(0xffaa00);gun.add(flash);cam.add(gun);
const resize=()=>{R.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};
addEventListener('resize',resize);resize();

let me,playing=false,keys={},firing=false,drag=false,recoil=0,flashT=0,models=[],tracers=[];
addEventListener('keydown',e=>{keys[e.code]=true;if(playing){e.preventDefault();if(e.code==='KeyR')startReload(me);if(e.code==='Escape')pause()}});
addEventListener('keyup',e=>keys[e.code]=false);
R.domElement.addEventListener('mousedown',e=>{if(mobile)return;firing=e.button===0;drag=true;if(e.button===2)keys.ADS=true;lock()});
addEventListener('mouseup',()=>{firing=drag=false;keys.ADS=false});
addEventListener('blur',()=>{keys={};firing=drag=false});
function lock(){try{const p=R.domElement.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(e){}}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&playing)pause()});

function pause(){playing=false;document.exitPointerLock();$('menu').style.display='flex';$('resume').hidden=G.over}
function resume(){AC=AC||new AudioContext();AC.resume();playing=true;$('menu').style.display='none';document.activeElement.blur();lock()}
$('resume').onclick=resume;
$('play').onclick=()=>{
 newGame($('mode').value,+$('diff').value,+$('bots').value);me=G.actors[0];
 models.forEach(m=>scene.remove(m));
 models=G.actors.map(a=>{const g=new THREE.Group(),c=G.mode==='tdm'&&a.team===0?0x3b82f6:0xe0533d;
  g.add(mesh(.7,1.35,.45,c,0,.68,0),mesh(.42,.42,.42,0xe8b98f,0,1.57,0),mesh(.1,.1,.7,0x222222,.25,1.15,-.4));scene.add(g);return g});
 $('result').textContent='';$('feed').textContent='';resume()};
$('vol').oninput=e=>VOL=+e.target.value;

function drainEvents(){
 for(const e of G.events){
  if(e.type==='kill'){const d=document.createElement('div');d.textContent=e.text;$('feed').append(d);setTimeout(()=>d.remove(),4000)}
  else if(e.type==='boom')boom(e.p);
  else{puff(e.end,0xffc060,4);const dist=Math.hypot(e.a.x-me.x,e.a.z-me.z);sound(e.a.isBot?220:320,.1,e.a.isBot?Math.max(0,1-dist/40)*.6:1,pan(e.a.x,e.a.z));
   const o=new THREE.Vector3(...eye(e.a));o.y-=.2;
   const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([o,new THREE.Vector3(...e.end)]),new THREE.LineBasicMaterial({color:0xffd27a}));
   if(e.a.isBot){scene.add(l);tracers.push({l,t:.06})}}
 }
 G.events=[];
}

const mc=$('map').getContext('2d');
function hud(){
 const left=Math.max(0,CFG.time-G.time),mine=G.score[me.team]||0;
 const other=G.mode==='tdm'?G.score[1]||0:Math.max(0,...G.actors.slice(1).map(a=>a.k));
 $('top').textContent=`${mine} : ${other}   |   ${left/60|0}:${String(left%60|0).padStart(2,'0')}   |   K/D ${me.k}/${me.d}`;
 healthHud();
 $('ammo').textContent=me.reload?'Rechargement…':`${me.ammo} / ${CFG.mag}`;
 $('ammo').textContent+=`  ●${me.nades}`;
 const gap=5+recoil*120;
 [...$('cross').children].forEach((c,i)=>{const h=i<2,s=i%2?1:-1;
  c.style.cssText=`width:${h?8:2}px;height:${h?2:8}px;left:${h?s*(gap+4)-4:-1}px;top:${h?-1:s*(gap+4)-4}px`});
 mc.clearRect(0,0,180,120);mc.fillStyle='#8a8f98';
 for(const b of BOXES)mc.fillRect(90+b.x0*2.9,60+b.z0*2.9,(b.x1-b.x0)*2.9,(b.z1-b.z0)*2.9);
 for(const a of G.actors){ // alliés toujours visibles ; ennemis seulement quand ils tirent
  if(a.dead||(a.team!==me.team&&a.cd<-.6))continue;
  mc.fillStyle=a===me?'#fff':a.team===me.team?'#3b82f6':'#ff5a44';mc.fillRect(88+a.x*2.9,58+a.z*2.9,4,4)}
}

function end(){
 pause();$('resume').hidden=true;
 const t=document.createElement('table');
 const rows=[['Joueur','Éliminations','Morts'],...[...G.actors].sort((a,b)=>b.k-a.k).map(a=>[a.name,a.k,a.d])];
 for(const r of rows){const tr=t.insertRow();r.forEach(v=>tr.insertCell().textContent=v)}
 const best=Math.max(...G.actors.map(a=>a.k));
 const won=G.mode==='tdm'?G.score[me.team]>G.score[1-me.team]:me.k===best;
 $('result').replaceChildren(won?'Victoire !':'Partie terminée',t);
}

let prev=performance.now();
function loop(now){
 requestAnimationFrame(loop);const dt=Math.min(.05,(now-prev)/1000);prev=now;
 if(!me){cam.position.set(0,28,34);cam.lookAt(0,0,0);gun.visible=false;R.render(scene,cam);return}
 if(playing){control(dt);update(dt);drainEvents();
  fx(dt);recoil=Math.max(0,recoil-dt*.35);flashT-=dt;
  tracers=tracers.filter(t=>(t.t-=dt)>0||(scene.remove(t.l),t.l.geometry.dispose(),false));
  if(G.over)end()}
 G.actors.forEach((a,i)=>{const m=models[i];m.visible=i>0&&!a.dead;m.position.set(a.x,a.y,a.z);m.rotation.y=a.yaw;m.scale.y=a.crouch?.7:1});
 view(dt);
 gun.visible=!me.dead;flash.visible=flashT>0;
 const dip=me.reload?Math.sin((1-me.reload/CFG.reload)*Math.PI):0;
 gun.position.set(.22,-.2-dip*.25,-.45+recoil*.4);gun.rotation.x=-dip*.9+recoil*.5;
 hud();R.render(scene,cam);
}
requestAnimationFrame(loop);
