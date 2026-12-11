// Device preferences and the save game.
import './data.js'; // load order: see README, "Code layout"
import {RES,CLS,BAL,MR,CDMAX,FIT,fitArr} from './data.js';
import {sfx} from './audio.js';
import {toast} from './tutorial.js';
/* ---------- device preferences (not part of the save) ---------- */
export const PR={cam:'follow',fx:'full',music:.6,gfx:'auto',ql:0,aa:true};try{Object.assign(PR,JSON.parse(localStorage.getItem('voiddrift.prefs')||'{}'))}catch(e){}
export const savePrefs=()=>{try{localStorage.setItem('voiddrift.prefs',JSON.stringify(PR))}catch(e){}};

/* ---------- save state ---------- */
export const KEY='voiddrift.save.v1';
export const DEF=()=>({v:1,cargo:{},stores:{haven:{fer:60},base:{}},mods:{},sk:{mining:0,gunnery:0,shields:0,hacking:0,navigation:0,engineering:0},sp:1,xp:0,ships:[{c:'miner',t:1}],cur:0,site:'0:1',base:null,hp:null,last:Date.now(),acc:{},st:{},stats:{ore:0,kills:0,hacks:0,trades:0,missions:0},cr:500,tut:0,missions:[],mtaken:[]});
export function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.v===1){if(o.tut===undefined)o.tut=-1;const d=DEF();return Object.assign(d,o,{sk:Object.assign(d.sk,o.sk),stats:Object.assign(d.stats,o.stats)})}}catch(e){}return DEF()}
export function migrate(o){if(o.store){o.stores={haven:{},base:{}};o.stores[o.base?'base':'haven']=o.store;delete o.store}o.stores.haven=o.stores.haven||{};o.stores.base=o.stores.base||{};if(o.hp&&!(o.hp.h>0))o.hp=null;o.mods=o.mods||{};o.paints=o.paints||[0];o.intel=o.intel||0;o.missions=o.missions||[];o.mtaken=o.mtaken||[];for(const sh of o.ships)fitArr(sh);return o}
export let S=migrate(load());
export const newSave=()=>{S=migrate(DEF())};
export function save(){S.last=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
export let ST;
export function stats(sh){const o=baseStats(sh);for(const f of sh.fit||[])if(f&&FIT[f])FIT[f].f(o);return o}
export function baseStats(sh){const c=CLS[sh.c],T=sh.t-1,m=1+BAL.tier.stat*T,k=S.sk,K=BAL.skill,dg=1+BAL.defGrid*(S.base?S.base.m.def:0);
 return{hull:c.hull*m*dg,sh:c.sh*m*(1+K.shields*k.shields)*dg,spd:c.spd*(1+BAL.tier.spd*T)*(1+K.navigation*k.navigation),dmg:c.dmg*m*(1+K.gunnery*k.gunnery),rng:c.rng*(1+BAL.tier.rng*T),mine:c.mine*m*(1+K.mining*k.mining),cargo:Math.round(c.cargo*m),hack:c.hack+T,mrng:MR,regen:BAL.shield.regen,salvoM:BAL.salvo.mult,salvoCd:CDMAX.salvo,boostCd:CDMAX.boost}}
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
