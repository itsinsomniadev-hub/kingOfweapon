// Simulation : acteurs, combat et IA. Aucun rendu ici (réutilisable côté serveur).
const G={actors:[],time:0,mode:'tdm',diff:1,score:[0,0],over:false,events:[],nades:[]};
const W=[{damage:24,rate:.11,mag:30,reload:1.8},{damage:34,rate:.28,mag:12,reload:1.2},{damage:60,rate:.6,mag:0,reload:0,range:2.4}];
function switchWeapon(a,i){if(a.dead||i===a.wi)return;a.clips[a.wi]=a.ammo;a.wi=i;a.ammo=a.clips[i];a.reload=0;a.cd=.35}
const rand=(a,b)=>a+Math.random()*(b-a);
const enemies=a=>G.actors.filter(o=>o.team!==a.team&&!o.dead);
const eye=a=>[a.x,a.y+(a.crouch?1:1.6),a.z];

function spawn(a){
 const side=a.team===0?-1:1;let p;
 if(G.mode==='tdm')p={x:side*27,z:rand(-14,14)};
 else{ // FFA : point le plus éloigné des ennemis parmi quelques tirages
  let best=-1;for(let i=0;i<8;i++){const n=NODES[Math.random()*NODES.length|0];
   const d=Math.min(99,...enemies(a).filter(e=>e.x!==undefined).map(e=>Math.hypot(e.x-n.x,e.z-n.z)));if(d>best){best=d;p=n}}}
 Object.assign(a,{x:p.x,z:p.z,y:0,vy:0,hp:100,ammo:CFG.mag,reload:0,cd:0,dead:0,inv:CFG.invuln,
  lastHit:-9,crouch:false,yaw:side*Math.PI/2,pitch:0,state:'Idle',wait:rand(.2,1),path:[],target:null,seen:0,last:null,think:0,nades:2,nadeCd:rand(4,9),stamina:1,sprint:false,slideT:0,slideCd:0,cover:false,kx:0,kz:0,wi:0,clips:[30,12,0],res:[90,48,0]});
}

function move(a,dx,dz,dt){
 dx+=a.kx*dt;dz+=a.kz*dt;const fade=Math.exp(-5*dt);a.kx*=fade;a.kz*=fade;
 if(!blocked(a.x+dx,a.z,a.y))a.x+=dx;
 if(!blocked(a.x,a.z+dz,a.y))a.z+=dz;
 a.vy-=18*dt;a.y+=a.vy*dt;
 const f=floorAt(a.x,a.z,a.y-a.vy*dt);if(a.y<=f){a.y=f;a.vy=0}
}

const startReload=a=>{const w=W[a.wi];if(!a.reload&&a.ammo<w.mag&&(a.isBot||a.res[a.wi]>0)){a.reload=w.reload;sound(160,.2,a.isBot?0:1)}};

// Tir hitscan : dir unitaire, spread en radians approximatifs
function shoot(a,dir,spread){
 if(a.dead||a.cd>0||a.reload||a.sprint)return false;
 const w=W[a.wi];if(w.mag&&!a.ammo){startReload(a);return false}
 if(w.mag)a.ammo--;a.cd=w.rate*(a.isBot?1.8:1);a.inv=0;
 let d=dir.map(v=>v+rand(-spread,spread));const l=Math.hypot(...d);d=d.map(v=>v/l);
 const o=eye(a);let dist=Math.min(rayWorld(o,d),w.range||100),hit=null;
 for(const e of enemies(a)){const t=rayBox(o,d,[e.x-.4,e.y,e.z-.4],[e.x+.4,e.y+(e.crouch?1.2:1.8),e.z+.4]);
  if(t<dist){dist=t;hit=e}}
 if(hit){const head=o[1]+d[1]*dist>hit.y+(hit.crouch?.9:1.45);
  if(!a.isBot)sound(900,.05);hurt(a,hit,w.damage*(head?CFG.head:1),head,a)}
 G.events.push({type:'shot',a,hit,end:o.map((v,i)=>v+d[i]*dist)});
 return true;
}

function kill(k,v,head){
 v.dead=CFG.respawn;v.d++;if(k!==v){k.k++;G.score[k.team]=(G.score[k.team]||0)+1}
 G.events.push({type:'kill',text:`${k.name} ${head?'⌖':'›'} ${v.name}`});
 if(G.score[k.team]>=CFG.limit)G.over=true;
}

// Dégâts : la mise à couvert divise par deux ce qui vient de face
function hurt(k,v,amount,head,src){
 if(v.inv||v.dead)return;
 if(v.cover&&-Math.sin(v.yaw)*(src.x-v.x)-Math.cos(v.yaw)*(src.z-v.z)>0)amount*=.5;
 v.hp-=amount;v.lastHit=G.time;v.last={x:src.x,z:src.z};
 if(v.hp<=0)kill(k,v,head);
}

// Grenades à fragmentation
const solid=p=>p[1]<.12||BOXES.some(b=>p[0]>b.x0&&p[0]<b.x1&&p[2]>b.z0&&p[2]<b.z1&&p[1]<b.h);
function stepNade(n,dt){
 n.v[1]-=14*dt;
 for(let i=0;i<3;i++){const old=n.p[i];n.p[i]+=n.v[i]*dt;
  if(solid(n.p)){n.p[i]=old;n.v[i]*=-.45;if(i===1){n.v[0]*=.8;n.v[2]*=.8}}}
}
function throwNade(a,v){
 if(a.dead||a.nades<1)return;
 a.nades--;a.inv=0;G.nades.push({o:a,p:eye(a),v,t:3});
}
function explode(n){
 G.events.push({type:'boom',p:n.p});
 for(const a of G.actors){
  if(a.dead||(a!==n.o&&a.team===n.o.team))continue;
  const v=[a.x-n.p[0],a.y+1-n.p[1],a.z-n.p[2]],l=Math.hypot(...v)||.1;
  if(l>7||rayWorld(n.p,v.map(c=>c/l))<l-.4)continue;
  const f=1-l/7;a.kx+=v[0]/l*14*f;a.kz+=v[2]/l*14*f;a.vy+=4*f;
  hurt(n.o,a,130*f,false,{x:n.p[0],z:n.p[2]});
 }
}

function canSee(a,e){
 const o=eye(a),t=eye(e),v=t.map((c,i)=>c-o[i]),l=Math.hypot(...v);
 const front=(-Math.sin(a.yaw)*v[0]-Math.cos(a.yaw)*v[2])/l;
 return l<40&&(front>.2||l<7)&&rayWorld(o,v.map(c=>c/l))>l;
}

function think(a){
 const df=DIFF[G.diff],seen=enemies(a).filter(e=>canSee(a,e))
  .sort((p,q)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(q.x-a.x,q.z-a.z))[0];
 if(seen){if(a.target!==seen)a.seen=G.time;a.target=seen;a.last={x:seen.x,z:seen.z};
  // Coopération : signaler l’ennemi aux alliés proches
  for(const m of G.actors)if(m.isBot&&m!==a&&m.team===a.team&&!m.target&&Math.hypot(m.x-a.x,m.z-a.z)<20)m.last={...a.last}}
 else a.target=null;
 if(seen&&a.nades&&a.nadeCd<=0){const dx=seen.x-a.x,dz=seen.z-a.z,l=Math.hypot(dx,dz),T=1.2;
  if(l>9&&l<22&&Math.random()<[.02,.06,.12,.2][G.diff]){a.nadeCd=10;throwNade(a,[dx/T,(7*T*T-1.5)/T,dz/T])}}
 if(!a.ammo||(!seen&&a.ammo<10))startReload(a);
 const prev=a.state;
 a.state=a.hp<45&&a.last?'Cover':a.reload?'Reload':seen?'Attack':a.last?'Chase':a.wait>0?'Idle':'Patrol';
 const dest=p=>a.path=findPath(a,p);
 if(a.state==='Cover'||a.state==='Reload'){
  if(prev!==a.state&&a.last){ // nœud proche hors de vue de la menace
   const from=[a.last.x,1.6,a.last.z];
   const safe=NODES.filter(n=>Math.hypot(n.x-a.x,n.z-a.z)<14).filter(n=>{const v=[n.x-from[0],-.6,n.z-from[2]],l=Math.hypot(...v);return rayWorld(from,v.map(c=>c/l))<l-.5})
    .sort((p,q)=>Math.hypot(p.x-a.x,p.z-a.z)-Math.hypot(q.x-a.x,q.z-a.z))[0];
   if(safe)dest(safe)}
  if(a.hp>75&&!a.reload)a.last=null;
 }else if(a.state==='Chase'){
  if(Math.hypot(a.last.x-a.x,a.last.z-a.z)<2.5)a.last=null;else dest(a.last);
 }else if(a.state==='Patrol'&&!a.path.length)dest(NODES[Math.random()*NODES.length|0]);
 else if(a.state==='Attack'){a.strafe=Math.random()<.5?-1:1;a.crouch=G.diff>1&&Math.random()<.15}
}

function updateBot(a,dt){
 a.wait-=dt;a.nadeCd-=dt;a.think-=dt;if(a.think<=0){a.think=rand(.25,.45);think(a)}
 let vx=0,vz=0,t=a.target;
 if(a.state!=='Attack')a.crouch=false;
 if(t&&!t.dead){
  const dx=t.x-a.x,dz=t.z-a.z,l=Math.hypot(dx,dz)||1;a.yaw=Math.atan2(-dx,-dz);
  if(G.time-a.seen>DIFF[G.diff].react){const o=eye(a),v=[dx,t.y+1.1-o[1],dz],n=Math.hypot(...v);
   shoot(a,v.map(c=>c/n),DIFF[G.diff].err)}
  if(a.state==='Attack'){const f=l>DIFF[G.diff].rush?.7:l<5?-.7:0;
   vx=dx/l*f-dz/l*a.strafe*.8;vz=dz/l*f+dx/l*a.strafe*.8}
 }
 if(a.state!=='Attack'&&a.path.length){const n=a.path[0],dx=n.x-a.x,dz=n.z-a.z,l=Math.hypot(dx,dz);
  if(l<.5)a.path.shift();else{vx=dx/l;vz=dz/l;if(!t)a.yaw=Math.atan2(-dx,-dz)}}
 a.cover=a.state==='Cover'&&!a.path.length;
 const g=G.diff&&G.nades.find(n=>Math.hypot(n.p[0]-a.x,n.p[2]-a.z)<6); // fuir les grenades
 if(g){const dx=a.x-g.p[0],dz=a.z-g.p[2],l=Math.hypot(dx,dz)||1;vx=dx/l;vz=dz/l;a.crouch=false}
 const s=(a.crouch?2:4.2)*dt;move(a,vx*s,vz*s,dt);
}

function update(dt){
 G.time+=dt;if(G.time>=CFG.time)G.over=true;
 for(const n of G.nades){n.t-=dt;stepNade(n,dt);if(n.t<=0)explode(n)}
 G.nades=G.nades.filter(n=>n.t>0);
 for(const a of G.actors){
  if(a.dead){a.dead-=dt;if(a.dead<=0)spawn(a);continue}
  a.cd-=dt;a.inv=Math.max(0,a.inv-dt);
  if(a.reload){a.reload-=dt;if(a.reload<=0){a.reload=0;const n=a.isBot?W[0].mag-a.ammo:Math.min(W[a.wi].mag-a.ammo,a.res[a.wi]);a.ammo+=n;if(!a.isBot)a.res[a.wi]-=n}}
  if(a.hp<100&&G.time-a.lastHit>CFG.regenDelay)a.hp=Math.min(100,a.hp+CFG.regen*dt);
  if(a.isBot)updateBot(a,dt);
 }
}

function newGame(mode,diff,bots){
 Object.assign(G,{mode,diff,time:0,over:false,events:[],nades:[],actors:[],score:[0,0]});
 for(let i=0;i<=bots;i++){const a={name:i?'Bot '+i:'Vous',isBot:i>0,team:mode==='tdm'?i%2:i,k:0,d:0};G.actors.push(a)}
 G.actors.forEach(spawn);
}
