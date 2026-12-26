// Configuration, map, géométrie et sons
const CFG={damage:24,head:2,rate:.11,mag:30,reload:1.8,regenDelay:4,regen:25,respawn:3,invuln:1.5,limit:30,time:300};
const DIFF=[{react:.9,err:.09,rush:14},{react:.55,err:.055,rush:12},{react:.3,err:.032,rush:10},{react:.18,err:.018,rush:8}];

// Boîtes [x, z, largeur, profondeur, hauteur] ; chaque boîte est reflétée (map symétrique)
const HALF=[[-20,-10,6,6,5],[-20,10,6,6,5],[-12,0,1,8,3],[-8,-13,8,1,3],[-8,13,8,1,3],[-9,-6,2,2,1.2],[-9,6,2,2,1.2],[-24,0,1.5,4,1.2]];
const BOXES=[...HALF,...HALF.map(([x,z,w,d,h])=>[-x,z,w,d,h]),[0,0,5,5,4],[0,-9,4,1.5,1.2],[0,9,4,1.5,1.2],
 [0,-20.5,62,1,6],[0,20.5,62,1,6],[-30.5,0,1,42,6],[30.5,0,1,42,6]]
 .map(([x,z,w,d,h])=>({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h}));

// Hauteur du sol sous un cercle (parmi ce qui est franchissable depuis y)
const overlaps=(b,x,z,r=.4)=>x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1;
const floorAt=(x,z,y)=>BOXES.reduce((f,b)=>overlaps(b,x,z)&&b.h<=y+.3?Math.max(f,b.h):f,0);
const blocked=(x,z,y)=>BOXES.some(b=>overlaps(b,x,z)&&b.h>y+.3);

// Intersection rayon / boîte (méthode des tranches) : distance ou Infinity
function rayBox(o,d,min,max){let t0=0,t1=Infinity;
 for(let i=0;i<3;i++){const inv=1/(d[i]||1e-9);let a=(min[i]-o[i])*inv,b=(max[i]-o[i])*inv;
  if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return Infinity}
 return t0}
const rayWorld=(o,d)=>BOXES.reduce((m,b)=>Math.min(m,rayBox(o,d,[b.x0,0,b.z0],[b.x1,b.h,b.z1])),d[1]<0?-o[1]/d[1]:100);

// Grille de navigation et recherche de chemin (BFS)
const NODES=[];
for(let x=-28;x<=28;x+=2)for(let z=-18;z<=18;z+=2)if(!blocked(x,z,0))NODES.push({x,z,n:[]});
for(const a of NODES)for(const b of NODES)
 if(a!==b&&Math.hypot(a.x-b.x,a.z-b.z)<=2.9&&!blocked((a.x+b.x)/2,(a.z+b.z)/2,0))a.n.push(b);
const nearest=p=>NODES.reduce((m,n)=>Math.hypot(n.x-p.x,n.z-p.z)<Math.hypot(m.x-p.x,m.z-p.z)?n:m);
function findPath(from,to){const s=nearest(from),g=nearest(to),prev=new Map([[s,null]]),q=[s];
 for(let i=0;i<q.length&&!prev.has(g);i++)for(const n of q[i].n)if(!prev.has(n)){prev.set(n,q[i]);q.push(n)}
 const path=[];for(let n=prev.has(g)?g:null;n;n=prev.get(n))path.unshift(n);return path}

// Sons synthétisés (aucun fichier audio)
let AC,VOL=.5;
function sound(freq,dur,gain=1,pan=0){if(!AC||gain*VOL<.01)return;
 const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;o.type='sawtooth';
 o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(40,t+dur);
 g.gain.setValueAtTime(.25*gain*VOL,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 const p=AC.createStereoPanner();p.pan.value=pan;o.connect(g).connect(p).connect(AC.destination);o.start(t);o.stop(t+dur)}
