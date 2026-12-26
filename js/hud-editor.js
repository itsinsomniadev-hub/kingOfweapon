// Éditeur de HUD : profils, glisser-déposer, taille, opacité, miroir
(()=>{
['joy','map','hp','bottom'].forEach(id=>$(id).dataset.hud=id);
const els=[...document.querySelectorAll('[data-hud]')],base=new Map(els.map(e=>[e,e.style.cssText]));
const fresh=()=>({active:'Défaut',locked:false,profiles:{'Défaut':{items:{},left:false}}});
let store=platform.load('hud')||fresh(),backup,sel=null,dragId=null;
const prof=()=>store.profiles[store.active],root=document.documentElement;
function apply(){
 for(const el of els){el.style.cssText=base.get(el);const p=prof().items[el.dataset.hud];if(!p)continue;
  Object.assign(el.style,{position:'fixed',left:p.x+'%',top:p.y+'%',right:'auto',bottom:'auto',transform:el.classList.contains('t')?'':'none',translate:'-50% -50%',scale:p.s,opacity:p.o})}
 $('look').style.left=prof().left?'0':'';$('look').style.right=prof().left?'auto':'';
}
// Position actuelle d’un élément, en % de l’écran de jeu
function item(el){
 const id=el.dataset.hud;if(prof().items[id])return prof().items[id];
 const r=el.getBoundingClientRect(),[x,y]=platform.point({clientX:r.left+r.width/2,clientY:r.top+r.height/2});
 return prof().items[id]={x:x/platform.w()*100,y:y/platform.h()*100,s:1,o:1};
}
function panel(){
 $('prof').replaceChildren(...Object.keys(store.profiles).map(n=>new Option(n,n,false,n===store.active)));
 $('elock').textContent=store.locked?'Déverrouiller le HUD':'Verrouiller le HUD';
}
function open(){if(playing)pause();backup=JSON.stringify(store);root.classList.add('editing');root.classList.toggle('grid',$('egrid').checked);$('menu').style.display='none';panel()}
function close(save){if(save)platform.save('hud',store);else store=JSON.parse(backup);
 root.classList.remove('editing','grid');els.forEach(e=>e.classList.remove('sel'));sel=null;$('menu').style.display='flex';apply()}
const editing=()=>root.classList.contains('editing');
addEventListener('pointerdown',e=>{if(!editing())return;const el=e.target.closest('[data-hud]');if(!el)return;
 e.stopPropagation();e.preventDefault();els.forEach(x=>x.classList.toggle('sel',x===el));sel=el;
 const p=prof().items[el.dataset.hud];$('esize').value=p?p.s:1;$('eop').value=p?p.o:1;if(!store.locked)dragId=e.pointerId},true);
addEventListener('pointermove',e=>{if(!editing()||e.pointerId!==dragId)return;
 const[x,y]=platform.point(e),p=item(sel),g=$('egrid').checked?2.5:.1,snap=v=>clamp(Math.round(v/g)*g,4,96);
 p.x=snap(x/platform.w()*100);p.y=snap(y/platform.h()*100);apply()},true);
addEventListener('pointerup',()=>dragId=null,true);
const tune=(id,key)=>$(id).oninput=e=>{if(sel&&!store.locked){item(sel)[key]=+e.target.value;apply()}};
tune('esize','s');tune('eop','o');
$('egrid').onchange=e=>root.classList.toggle('grid',e.target.checked);
$('prof').onchange=e=>{store.active=e.target.value;apply()};
$('pnew').onclick=()=>{let i=1;while(store.profiles['Perso '+i])i++;store.profiles['Perso '+i]=JSON.parse(JSON.stringify(prof()));store.active='Perso '+i;panel()};
$('mirror').onclick=()=>{if(store.locked)return;const moved=els.filter(el=>el.offsetParent||el.getClientRects().length).map(item);moved.forEach(p=>p.x=100-p.x);prof().left=!prof().left;apply()};
$('elock').onclick=()=>{store.locked=!store.locked;panel()};
$('ereset').onclick=()=>{if(store.locked)return;store.profiles[store.active]={items:{},left:false};apply()};
$('export').onclick=()=>{$('json').value=JSON.stringify(prof());$('json').select();try{navigator.clipboard.writeText($('json').value).catch(()=>{})}catch(e){}};
$('import').onclick=()=>{try{const d=JSON.parse($('json').value),items={};
 for(const el of els){const p=d.items[el.dataset.hud];if(p&&[p.x,p.y,p.s,p.o].every(Number.isFinite))items[el.dataset.hud]={x:clamp(p.x,4,96),y:clamp(p.y,4,96),s:clamp(p.s,.6,1.8),o:clamp(p.o,.2,1)}}
 store.profiles[store.active]={items,left:!!d.left};apply()}catch(e){$('json').value='JSON invalide : collez un profil exporté.'}};
$('esave').onclick=()=>close(true);$('ecancel').onclick=()=>close(false);
$('edit').onclick=$('gear').onclick=open;
addEventListener('resize',apply);apply();
})();
