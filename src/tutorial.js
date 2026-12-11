// The guided first flight and toasts.
import './missions.js'; // load order: see README, "Code layout"
import {$,G} from './util.js';
import {S,save,used} from './save.js';
import {sfx} from './audio.js';
import {dead,curSite,P} from './world.js';
import {refreshButtons} from './actions.js';
import {shB,shipTab,render} from './ui.js';
/* ---------- guided first flight ---------- */
export const TUT=[
 {t:'Drag the left stick to fly. Your ship turns toward where you push.',hl:'#stick',ok:()=>P.pos.length()>40},
 {t:'Drag anywhere on the sky to look around. Pinch, or use the mouse wheel, to zoom.',ok:()=>G.lastDrag>tutAt},
 {t:'Tap Map, then warp to Asteroid belt A.',hl:'[data-s="map"]',sh:'[data-a="warp:0:5"]',ok:()=>curSite.t==='belt'},
 {t:'Tap Mine. Your ship picks the nearest asteroid, flies into range and starts its laser. Fill 30 units of your hold.',hl:'#aMine',ok:()=>used()>=30},
 {t:'Open the Map and warp back to Haven station, then tap Dock.',hl:()=>curSite.t==='station'?'#ctx':'[data-s="map"]',sh:'[data-a="warp:0:1"]',ok:()=>G.docked&&curSite.t==='station'},
 {t:'Docking moved your ore into Haven storage and repaired your ship. Open the market and sell something.',sh:()=>G.sheet==='market'?'[data-a$=":all"]:not([disabled])':'[data-a="mkt"]',ok:()=>S.stats.trades>tutB},
 {t:'Now open the Shipyard. Hulls in five tiers and fitting modules are built there from dock storage.',hl:'[data-s="ship"]',sh:()=>G.sheet==='market'?'[data-a="hangar"]':'[data-a="tab:yard"]',ok:()=>G.sheet==='ship'&&shipTab==='yard'}];
export let tutAt=0,tutB=0,tutI=-2;
export const tv_=v=>typeof v==='function'?v():v;
export function tutStep(){tutAt=performance.now();tutB=S.stats.trades}
export function tutTick(){if(!G.started)return;
 if(S.tut>=0&&S.tut!==tutI){tutI=S.tut;tutStep()}
 if(S.tut>=0&&TUT[S.tut]&&TUT[S.tut].ok()){S.tut++;sfx('coin');if(G.sheet)setTimeout(render,0);if(S.tut>=TUT.length){S.tut=-1;toast('Tutorial complete. The Next line under your bars suggests what to do from here.');refreshButtons()}save()}
 tutShow()}
export function tutShow(){document.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));const st=S.tut>=0&&TUT[S.tut],el=$('#tut');
 el.classList.toggle('on',!!st&&!G.sheet&&!G.hacking&&!dead);if(!st)return;
 $('#tutS').textContent=`First flight · step ${S.tut+1} of ${TUT.length}`;$('#tutT').textContent=st.t;
 const h=G.sheet?tv_(st.sh):tv_(st.hl),e=h&&(G.sheet?shB:document).querySelector(h);if(e)e.classList.add('hl')}
$('#tutX').addEventListener('click',()=>{S.tut=-1;tutShow();refreshButtons();save();toast('Tutorial skipped. You can replay it from the start screen.')});

/* ---------- toasts ---------- */
export const recent={};
export function toast(m){const t=performance.now();if(recent[m]&&t-recent[m]<1500)return;recent[m]=t;const box=$('#toasts');const d=document.createElement('div');d.className='toast';d.textContent=m;box.append(d);while(box.children.length>3)box.firstChild.remove();setTimeout(()=>d.remove(),2800)}
