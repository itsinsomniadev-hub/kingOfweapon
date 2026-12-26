// Assistance de visée : réservée au joueur humain, elle aligne le réticule sans jamais tirer
let aimSlow=1,aimTarget=null;
const AIM=Object.assign({amode:mobile?'auto':'off',aforce:'1',arange:30,apart:'torso',amark:true},platform.load('aim'));
for(const id in AIM){const el=$(id),key=el.type==='checkbox'?'checked':'value';el[key]=AIM[id];
 el.addEventListener('change',()=>{AIM[id]=el[key];platform.save('aim',AIM)})}
const AIM_Y={head:[1.62,1.05],torso:[1.15,.75],center:[.9,.6]};
function assist(dt){
 const prev=aimTarget;aimSlow=1;aimTarget=null;
 if(AIM.amode!=='off'&&!me.dead){
  const o=eye(me),force=+AIM.aforce*(mobile?1:.5);let best=9;
  for(const e of enemies(me)){
   const v=[e.x-o[0],e.y+AIM_Y[AIM.apart][e.crouch?1:0]-o[1],e.z-o[2]],l=Math.hypot(...v);
   if(l>+AIM.arange||rayWorld(o,v.map(c=>c/l))<l-.2)continue; // hors portée ou masqué
   let dy=Math.atan2(-v[0],-v[2])-me.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));
   const dp=Math.asin(v[1]/l)-me.pitch,ang=Math.hypot(dy,dp);
   if(ang<(e===prev?.24:.15)&&ang<best){best=ang;aimTarget=e;var want=[dy,dp]}
  }
  if(aimTarget){
   aimSlow=Math.max(.35,1-.35*force);
   const snap=AIM.amode==='auto'&&(input.down('ads')||input.down('fire'));
   const active=snap||input.down('fire')||input.down('ads')||input.axis().some(Boolean)||Math.abs(look.x)+Math.abs(look.y)>.002;
   const k=active?Math.min(1,dt*(snap?9:1.3)*force):0; // calage progressif
   me.yaw+=want[0]*k;me.pitch+=want[1]*k;
  }
 }
 $('cross').classList.toggle('lock',!!aimTarget&&AIM.amark);
}
