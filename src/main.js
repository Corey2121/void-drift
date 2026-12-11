// Boot: offline production, timers and the launch screen.
import './native.js'; // load order: see README, "Code layout"
import {$,fmt,G} from './util.js';
import {RES,BAL} from './data.js';
import {KEY,S,newSave,save,refreshStats,passive} from './save.js';
import {AC,MG,muted,setMuted,aInit,mInit} from './audio.js';
import {P,setShip,loadSite} from './world.js';
import {refreshButtons} from './actions.js';
import {openSheet,closeSheet} from './ui.js';
import {tutShow,toast} from './tutorial.js';
import {loop} from './sim.js';
import {cloudInit,cloudNewPilot} from './cloud.js';
import {hideSplash} from './native.js';
/* ---------- boot ---------- */
export const before=JSON.stringify(S.stores.base),away=Math.min((Date.now()-(S.last||Date.now()))/1000,BAL.base.offlineCap);if(away>60)passive(away);
export let awayMsg='';if(away>60&&S.base){const b=JSON.parse(before),g=Object.entries(S.stores.base).map(([k,v])=>[k,v-(b[k]||0)]).filter(([,v])=>v>0);if(g.length)awayMsg='While you were away your refinery stored '+g.map(([k,v])=>`${fmt(v)} ${RES[k][0]}`).join(', ')}
setShip();loadSite(S.site);refreshButtons();
export let lp=Date.now();setInterval(()=>{const n=Date.now();if(G.started)passive((n-lp)/1000);lp=n},1000);
setInterval(()=>{if(G.started)save()},5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.started)save()});
export const hasSave=S.stats.ore>0||S.ships.length>1||!!S.base;if(hasSave)$('#go').textContent='Resume flight';
$('#cfg').addEventListener('click',()=>G.sheet==='settings'?closeSheet():openSheet('settings'));
export const sndB=$('#snd');sndB.classList.toggle('off',muted);
sndB.addEventListener('click',()=>{aInit();mInit();setMuted(!muted);try{localStorage.setItem('voiddrift.mute',muted?'1':'0')}catch(e){}sndB.classList.toggle('off',muted);if(AC){AC.resume&&AC.resume();MG.gain.setTargetAtTime(muted?0:.55,AC.currentTime,.05)}});
document.addEventListener('visibilitychange',()=>{if(!AC)return;if(document.hidden)AC.suspend();else AC.resume()});
$('#go').addEventListener('click',()=>{aInit();mInit();if(AC&&AC.resume)AC.resume();G.started=true;$('#intro').classList.remove('open');lp=Date.now();G.camYaw=P.yaw;if(awayMsg)toast(awayMsg);else if(S.tut<0)toast(hasSave?'Welcome back, pilot':'Open the Map and warp to an asteroid belt to start mining');tutShow()});
if(S.tut<0&&hasSave)$('#tutR').hidden=false;
$('#tutR').addEventListener('click',()=>{S.tut=0;$('#go').click()});
export let rs=0;$('#reset').addEventListener('click',()=>{if(!rs){rs=1;$('#reset').textContent='Tap again to erase progress';setTimeout(()=>{rs=0;$('#reset').textContent='New pilot'},3000);return}
 try{localStorage.removeItem(KEY)}catch(e){}newSave();cloudNewPilot();$('#tutR').hidden=true;refreshStats();setShip();loadSite(S.site);refreshButtons();rs=0;$('#reset').textContent='New pilot';$('#go').textContent='Launch'});
requestAnimationFrame(loop);
cloudInit();hideSplash();
