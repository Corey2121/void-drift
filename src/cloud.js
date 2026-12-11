// Cloud saves and moving a save by hand (save code and save file).
// The cloud copy lives in the claude.ai artifact platform's per-player store: data/users/<id>/save is private to
// the signed-in player, so their claude.ai sign-in is the account. Played anywhere else, cloud saves are simply off.
import './sim.js'; // load order: see README, "Code layout"
import {$,fmt,G} from './util.js';
import {CLS,ROM} from './data.js';
import {S,save,normalize,replaceSave,refreshStats} from './save.js';
import {setShip,loadSite} from './world.js';
import {refreshButtons} from './actions.js';
import {render} from './ui.js';
import {toast} from './tutorial.js';
import {native} from './native.js';

const META_KEY='voiddrift.cloud',DEV_KEY='voiddrift.device';
// a random id for this browser, so a device can tell its own uploads from another device's
const dev=(()=>{try{let d=localStorage.getItem(DEV_KEY);if(!d){d=Math.random().toString(36).slice(2,10);localStorage.setItem(DEV_KEY,d)}return d}catch(e){return'x'}})();
// meta.t is the timestamp of the cloud copy this device last wrote or loaded
const meta=()=>{try{return JSON.parse(localStorage.getItem(META_KEY)||'{}')}catch(e){return{}}};
const setMeta=m=>{try{localStorage.setItem(META_KEY,JSON.stringify(m))}catch(e){}};

// state: none (not on claude.ai) · connecting · off (signed out or no write access) · synced · choose (two saves differ) · error
export const CL={state:'none',at:0,msg:'',cloud:null,why:'',pending:null,code:''};
let ref=null,busy=false,lastJson='',dlP=null;

export const hasProgress=o=>o.stats.ore>0||o.ships.length>1||!!o.base;
export function summary(o){const b=o.ships.reduce((a,s)=>s.t>a.t?s:a,o.ships[0]);return`${o.ships.length} ship${o.ships.length>1?'s':''}, best ${CLS[b.c].n} ${ROM[b.t-1]} · ${fmt(o.cr)} cr · ${fmt(o.stats.ore)} ore mined`}
export const when=t=>new Date(t).toLocaleString([],{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
const refresh=()=>{if(G.sheet==='settings')render()};

export async function cloudInit(){
 const C=window.claude;if(!C||typeof C.use!=='function')return;
 CL.state='connecting';dlP=C.use('downloads').catch(()=>null);
 let db=null,uid=null;try{const[d,u]=await Promise.all([C.use('db'),C.use('user')]);db=d;uid=u&&await u.id()}catch(e){}
 if(!db||!uid){CL.state='off';CL.msg='Sign in to claude.ai to keep a cloud save.';refresh();return}
 ref=db.doc(`data/users/${uid}/save`);
 const to=setTimeout(()=>{if(CL.state==='connecting'){CL.state='error';CL.msg='Your cloud save can’t be reached yet.';refresh()}},10000);
 let first=true;
 ref.onSnapshot(snap=>{if(snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;clearTimeout(to);const d=snap.exists?snap.data():null;
   if(first){first=false;onFirst(d)}else onRemote(d)},
  e=>{clearTimeout(to);CL.state='error';CL.msg='Cloud saves are unavailable right now.';refresh()});
 setInterval(()=>{if(G.started)upload()},60000);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.started)upload()})}

function readDoc(d){try{return{t:d.t,o:normalize(JSON.parse(d.save))}}catch(e){return null}}

function onFirst(d){if(!d){CL.state='synced';upload(true);return}
 const c=readDoc(d);if(!c||!c.o){CL.state='error';CL.msg='Your cloud save couldn’t be read.';refresh();return}
 CL.cloud=c;if(d.t===meta().t){CL.state='synced';CL.at=d.t;refresh();return}
 // a fresh device takes the cloud save; otherwise the player chooses
 if(!hasProgress(S)){apply(c.o);setMeta({t:c.t});CL.state='synced';CL.at=c.t;toast('Loaded your cloud save from '+when(c.t));return}
 choose('Your cloud save and this device have different progress.')}
function onRemote(d){if(!d||d.dev===dev||d.t===meta().t||d.t===CL.at)return;const c=readDoc(d);if(!c||!c.o)return;CL.cloud=c;
 choose('Another device saved newer progress to the cloud.')}
function choose(why){CL.state='choose';CL.why=why;ask()}

export async function upload(force){if(!ref||busy)return;if(!force&&CL.state!=='synced'&&CL.state!=='error')return;
 save();const j=JSON.stringify(S);if(!force&&j===lastJson)return;busy=true;const t=Date.now();
 try{await ref.set({v:1,t,dev,sum:summary(S),save:j});lastJson=j;setMeta({t});CL.at=t;CL.state='synced';CL.cloud={t,o:JSON.parse(j)}}
 catch(e){const c=e&&e.code;CL.state=c==='invalid_argument'?'off':'error';
  CL.msg=c==='invalid_argument'?'This page doesn’t let you keep a cloud save. Its owner can give you Contributor access.':c==='quota_exceeded'?'The cloud store is full.':'The last cloud sync failed. It will try again in a minute.'}
 busy=false;refresh()}

function apply(o){replaceSave(o);refreshStats();setShip();loadSite(S.site);refreshButtons();save();
 if(!G.started)$('#go').textContent='Resume flight';refresh()}

/* ---------- the "which save?" prompt ---------- */
function ask(){const c=CL.cloud;$('#cqW').textContent=CL.why;$('#cqC').textContent=`Saved ${when(c.t)}: ${summary(c.o)}`;$('#cqL').textContent=summary(S);
 $('#cq').classList.add('open');G.paused=true}
function answer(useCloud){$('#cq').classList.remove('open');G.paused=false;
 if(useCloud){apply(CL.cloud.o);setMeta({t:CL.cloud.t});CL.at=CL.cloud.t;CL.state='synced';toast('Cloud save loaded')}
 else{CL.state='synced';upload(true);toast('This device’s progress is now your cloud save')}}
$('#cqUse').addEventListener('click',()=>answer(true));$('#cqKeep').addEventListener('click',()=>answer(false));
// starting a new pilot holds uploads, so a fresh start never overwrites the cloud copy by accident
export function cloudNewPilot(){if(CL.cloud&&(CL.state==='synced'||CL.state==='error')){CL.state='choose';CL.why='You started a new pilot. Your cloud save still has your earlier progress.'}}

/* ---------- save code and save file ---------- */
const b64e=s=>{const b=new TextEncoder().encode(s);let r='';for(let i=0;i<b.length;i+=8192)r+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(r)};
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)));
const exportCode=()=>{save();return'VD1.'+b64e(JSON.stringify(S))};
// accepts a save code or the JSON from a save file; returns a checked save or null
export function parseImport(txt){txt=String(txt||'').trim();try{return normalize(JSON.parse(txt.startsWith('VD1.')?b64d(txt.slice(4).replace(/\s+/g,'')):txt))}catch(e){return null}}
async function download(){save();const data=JSON.stringify(S),filename=`void-drift-save-${new Date().toISOString().slice(0,10)}.json`;
 const d=dlP&&await dlP;if(d){try{await d.save({filename,data});toast('Save file downloaded')}catch(e){toast('Download cancelled')}return}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function stage(o){if(!o){toast('That isn’t a Void Drift save');return}CL.pending=o}
document.addEventListener('change',e=>{if(e.target.id!=='impF'||!e.target.files[0])return;e.target.files[0].text().then(t=>{stage(parseImport(t));refresh()})});

export function cloudAct(x){
 if(x==='sync'){CL.state=CL.state==='off'?'off':'synced';upload(true)}
 else if(x==='use'||x==='keep')answer(x==='use');
 else if(x==='code')CL.code=CL.code?'':exportCode();
 else if(x==='copy'){const t=$('#expT');navigator.clipboard&&navigator.clipboard.writeText(CL.code).then(()=>toast('Save code copied'),()=>{t&&t.select();toast('Select the code and copy it')})}
 else if(x==='dl')download();
 else if(x==='imp')stage(parseImport($('#impT')&&$('#impT').value));
 else if(x==='ok'&&CL.pending){const o=CL.pending;CL.pending=null;apply(o);toast('Save imported');if(CL.state==='synced'||CL.state==='choose'){CL.state='synced';upload(true)}}
 else if(x==='no')CL.pending=null}

// the Saves part of the Settings sheet
export function cloudH(){const b=(a,t,cls='')=>`<button class="${cls}" data-a="cl:${a}">${t}</button>`;
 let st;
 if(CL.state==='none')st=native?'<p class="muted">The app keeps your progress on this phone. To move it to or from the claude.ai version of the game, use a save code.</p>':'<p class="muted">Cloud saves work when you play at the game’s claude.ai link: your claude.ai sign-in keeps your progress on every device. Here, use a save code or file to move progress by hand.</p>';
 else if(CL.state==='connecting')st='<p class="muted">Connecting to your cloud save…</p>';
 else if(CL.state==='off')st=`<p class="muted">${CL.msg}</p>`;
 else if(CL.state==='error')st=`<p class="muted">${CL.msg}</p><div class="btns" style="justify-content:flex-start">${b('sync','Try again')}</div>`;
 else if(CL.state==='synced')st=`<p class="muted">Saved to your claude.ai account${CL.at?`, last at ${when(CL.at)}`:''}. Progress uploads every minute while you play.</p><div class="btns" style="justify-content:flex-start">${b('sync','Save to cloud now')}</div>`;
 else st=`<p class="muted">${CL.why}</p><div class="card"><b>Cloud save</b><div class="muted">${CL.cloud?`Saved ${when(CL.cloud.t)}: ${summary(CL.cloud.o)}`:''}</div><div class="btns" style="justify-content:flex-start;margin-top:6px">${b('use','Load the cloud save','act')}</div></div><div class="card"><b>This device</b><div class="muted">${summary(S)}</div><div class="btns" style="justify-content:flex-start;margin-top:6px">${b('keep','Keep this and replace the cloud save')}</div></div>`;
 let h=`<div class="lbl">Cloud save</div>${st}<div class="lbl">Move a save by hand</div><div class="btns" style="justify-content:flex-start">${b('code',CL.code?'Hide save code':'Show save code')}${native?'':b('dl','Download save file')}</div>`;
 if(CL.code)h+=`<textarea id="expT" class="code" readonly rows="3" aria-label="Save code">${CL.code}</textarea><div class="btns" style="justify-content:flex-start">${b('copy','Copy code')}</div>`;
 h+=`<textarea id="impT" class="code" rows="2" placeholder="Paste a save code here" aria-label="Save code to import"></textarea><div class="btns" style="justify-content:flex-start">${b('imp','Import code')}${native?'':'<label class="filebtn">Load a save file<input type="file" id="impF" accept=".json,application/json,text/plain"></label>'}</div>`;
 if(CL.pending)h+=`<div class="card" style="border-color:var(--am)"><b>Replace your current progress?</b><div class="muted">The imported save has ${summary(CL.pending)}. Your current progress will be lost${CL.state==='synced'?', and the cloud save replaced':''}.</div><div class="btns" style="justify-content:flex-start;margin-top:6px">${b('ok','Replace','act')}${b('no','Cancel')}</div></div>`;
 return h}
