// Device preferences and the save game.
import './data.js'; // load order: see README, "Code layout"
import {RES,SYS,sites,CLS,BAL,MR,CDMAX,FIT,PAINT,FAC,STORY,fitArr} from './data.js';
import {sfx} from './audio.js';
import {toast} from './tutorial.js';
/* ---------- device preferences (not part of the save) ---------- */
export const PR={cam:'follow',fx:'full',music:.6,gfx:'auto',ql:0,aa:true,vib:true};try{Object.assign(PR,JSON.parse(localStorage.getItem('voiddrift.prefs')||'{}'))}catch(e){}
export const savePrefs=()=>{try{localStorage.setItem('voiddrift.prefs',JSON.stringify(PR))}catch(e){}};

/* ---------- save state ---------- */
export const KEY='voiddrift.save.v1';
export const DEF=()=>({v:1,cargo:{},stores:{haven:{fer:60},base:{}},mods:{},sk:{mining:0,gunnery:0,shields:0,hacking:0,navigation:0,engineering:0},sp:1,xp:0,ships:[{c:'miner',t:1}],cur:0,site:'0:1',base:null,hp:null,last:Date.now(),acc:{},st:{},stats:{ore:0,kills:0,hacks:0,trades:0,missions:0},cr:500,tut:0,missions:[],mtaken:[],rep:{con:0,com:0,cov:0},story:0,maw:{kills:0,cl:0}});
export function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.v===1){if(o.tut===undefined)o.tut=-1;const d=DEF();return Object.assign(d,o,{sk:Object.assign(d.sk,o.sk),stats:Object.assign(d.stats,o.stats)})}}catch(e){}return DEF()}
export function migrate(o){if(o.store){o.stores={haven:{},base:{}};o.stores[o.base?'base':'haven']=o.store;delete o.store}o.stores.haven=o.stores.haven||{};o.stores.base=o.stores.base||{};if(o.hp&&!(o.hp.h>0))o.hp=null;o.mods=o.mods||{};o.paints=o.paints||[0];o.intel=o.intel||0;o.missions=o.missions||[];o.mtaken=o.mtaken||[];o.rep=Object.assign({con:0,com:0,cov:0},o.rep);o.story=o.story||0;o.maw=Object.assign({kills:0,cl:0},o.maw);for(const sh of o.ships)fitArr(sh);return o}
export let S=migrate(load());
export const newSave=()=>{S=migrate(DEF())};
export const replaceSave=o=>{S=migrate(o)};
// checks a save that came from outside this browser (cloud, save code, file) and rebuilds it from known fields only,
// so a damaged or hand-edited save can't break the game or inject markup; returns null if it isn't a save
export function normalize(o){if(!o||typeof o!=='object'||o.v!==1||!Array.isArray(o.ships))return null;
 const d=DEF(),num=(v,f=0)=>Number.isFinite(+v)?+v:f,obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},okSite=id=>{if(typeof id!=='string'||!/^\d+:\d+$/.test(id))return false;const[a,b]=id.split(':').map(Number);return!!(SYS[a]&&sites(a)[b])};
 const bag=b=>{const r={};b=obj(b);for(const k in RES)if(num(b[k])>0)r[k]=num(b[k]);return r},lvl=v=>Math.max(0,Math.min(5,num(v)|0));
 const ships=o.ships.filter(s=>s&&CLS[s.c]&&num(s.t)>=1&&num(s.t)<=5).map(s=>({c:s.c,t:num(s.t)|0,fit:Array.isArray(s.fit)?s.fit.map(f=>FIT[f]?f:null):[],ins:!!s.ins,p:PAINT[s.p]?num(s.p)|0:0}));if(!ships.length)return null;
 const sk={},stats={},mods={},acc={},st={};for(const k in d.sk)sk[k]=lvl(obj(o.sk)[k]);for(const k in d.stats)stats[k]=Math.max(0,num(obj(o.stats)[k]));
 for(const k in FIT)if(num(obj(o.mods)[k])>0)mods[k]=num(o.mods[k])|0;for(const[k,v]of Object.entries(obj(o.acc)))if(Number.isFinite(v))acc[k]=v;
 for(const[k,v]of Object.entries(obj(o.st)))if(/^\d+:\d+$/.test(k))st[k]=obj(v);
 let base=null;if(o.base&&okSite(o.base.site)){const m={};for(const k of['hub','ref','yard','lab','def'])m[k]=lvl(obj(o.base.m)[k]);m.hub=Math.max(1,m.hub);base={site:o.base.site,n:String(o.base.n||'Base').replace(/[<>&"'`]/g,'').slice(0,40),m}}
 const missions=(Array.isArray(o.missions)?o.missions:[]).filter(m=>m&&['deliver','clear','relic'].includes(m.type)&&okSite(m.site)&&(m.type!=='deliver'||RES[m.k])).slice(0,BAL.missions.active)
  .map(m=>({id:String(m.id),type:m.type,site:m.site,si:+m.site.split(':')[0],...(m.type==='deliver'?{k:m.k,n:Math.max(1,num(m.n,1)|0)}:{}),rew:Math.max(0,num(m.rew)),xp:Math.max(0,num(m.xp))}));
 return{...d,cargo:bag(o.cargo),stores:{haven:bag(obj(o.stores).haven),base:bag(obj(o.stores).base)},mods,sk,sp:Math.max(0,num(o.sp)|0),xp:Math.max(0,num(o.xp)),ships,cur:Math.min(ships.length-1,Math.max(0,num(o.cur)|0)),
  site:okSite(o.site)?o.site:d.site,base,hp:null,last:Date.now(),acc,st,stats,cr:Math.max(0,num(o.cr)),tut:-1,missions,mtaken:Array.isArray(o.mtaken)?o.mtaken.map(String).slice(-40):[],paints:Array.isArray(o.paints)?[...new Set([0,...o.paints.filter(i=>PAINT[i]).map(i=>i|0)])]:[0],intel:num(o.intel),
  rep:Object.fromEntries(Object.keys(FAC).map(k=>[k,Math.max(-100,Math.min(100,num(obj(o.rep)[k])))])),story:Math.max(0,Math.min(STORY.length,num(o.story)|0)),maw:{kills:Math.max(0,num(obj(o.maw).kills)|0),cl:num(obj(o.maw).cl)}}}
export function save(){S.last=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
export let ST;
export function stats(sh){const o=baseStats(sh);for(const f of sh.fit||[])if(f&&FIT[f])FIT[f].f(o);return o}
export function baseStats(sh){const c=CLS[sh.c],T=sh.t-1,m=1+BAL.tier.stat*T,k=S.sk,K=BAL.skill,dg=1+BAL.defGrid*(S.base?S.base.m.def:0);
 return{hull:c.hull*m*dg,sh:c.sh*m*(1+K.shields*k.shields)*dg,spd:c.spd*(1+BAL.tier.spd*T)*(1+K.navigation*k.navigation),dmg:c.dmg*m*(1+K.gunnery*k.gunnery),rng:c.rng*(1+BAL.tier.rng*T),mine:c.mine*m*(1+K.mining*k.mining),cargo:Math.round(c.cargo*m),hack:c.hack+T,mrng:MR,deep:0,regen:BAL.shield.regen,salvoM:BAL.salvo.mult,salvoCd:CDMAX.salvo,boostCd:CDMAX.boost}}
export function refreshStats(){ST=stats(S.ships[S.cur]);if(!S.hp)S.hp={h:ST.hull,s:ST.sh};S.hp.h=Math.min(S.hp.h,ST.hull);S.hp.s=Math.min(S.hp.s,ST.sh)}
refreshStats();
export const used=()=>Object.values(S.cargo).reduce((a,b)=>a+b,0);
export function addCargo(k,n){const a=Math.min(n,ST.cargo-used());if(a<=0)return 0;S.cargo[k]=(S.cargo[k]||0)+a;return a}
export function gainXP(n){S.xp+=n;while(S.xp>=BAL.xp.perSP){S.xp-=BAL.xp.perSP;S.sp++;sfx('skill');toast('Skill point earned. Open Skills to train.')}}
export const afford=(c,bag)=>!!bag&&Object.entries(c).every(([k,v])=>(bag[k]||0)>=v);
export const pay=(c,bag)=>{for(const[k,v]of Object.entries(c))bag[k]-=v};
// the base is paid for from your cargo hold first, then Haven station storage
export const estPool=()=>{const o={};for(const k in RES)o[k]=Math.floor(S.cargo[k]||0)+(S.stores.haven[k]||0);return o};
export function estPay(c){for(const[k,v]of Object.entries(c)){const a=Math.min(v,Math.floor(S.cargo[k]||0));S.cargo[k]=(S.cargo[k]||0)-a;if(S.cargo[k]<1e-6)delete S.cargo[k];S.stores.haven[k]-=v-a}}
export function passive(dt){if(!S.base)return;const m=S.base.m,f=dt/60,a=S.acc;
 const add=(k,v)=>{a[k]=(a[k]||0)+v;const w=Math.floor(a[k]);if(w>0){a[k]-=w;if(k==='sp'){S.sp+=w;toast('Research lab produced a skill point')}else S.stores.base[k]=(S.stores.base[k]||0)+w}};
 const rf=BAL.base.refinery;if(m.ref){add('fer',rf.fer*m.ref*f);if(m.ref>=2)add('cob',rf.cob*m.ref*f);if(m.ref>=3)add('zyr',rf.zyr*m.ref*f);if(m.ref>=4)add('vst',rf.vst*m.ref*f)}
 if(m.lab)add('sp',BAL.base.lab*m.lab*f)}
