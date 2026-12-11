// Phone feedback and native-app glue (Capacitor): vibration, pausing and saving when the game goes to the
// background, the Android back button and the splash screen. In a browser the Capacitor calls fall back to the web.
import './cloud.js'; // load order: see README, "Code layout"
import {Capacitor} from '@capacitor/core';
import {Haptics,ImpactStyle} from '@capacitor/haptics';
import {App} from '@capacitor/app';
import {SplashScreen} from '@capacitor/splash-screen';
import {$,G} from './util.js';
import {PR,save} from './save.js';
import {AC,muted} from './audio.js';
import {dead} from './world.js';
import {closeSheet} from './ui.js';
import {upload} from './cloud.js';

export const native=Capacitor.isNativePlatform();
export const canVibrate=native||typeof navigator.vibrate==='function';

// light: a shield hit · medium: a hull hit · heavy: an explosion or losing your ship
let lastV=0;
export function vibe(kind){if(!PR.vib||!canVibrate)return;const t=performance.now();if(t-lastV<(kind==='light'?250:90))return;lastV=t;
 if(native)Haptics.impact({style:kind==='heavy'?ImpactStyle.Heavy:kind==='medium'?ImpactStyle.Medium:ImpactStyle.Light}).catch(()=>{});
 else try{navigator.vibrate(kind==='heavy'?[45,30,70]:kind==='medium'?28:12)}catch(e){}}

/* ---------- pause screen: shown when the game goes to the background mid-flight ---------- */
export function pauseGame(){if(!G.started||dead||G.pz||G.sheet||G.hacking)return;G.pz=true;$('#pz').classList.add('open')}
function resume(){G.pz=false;$('#pz').classList.remove('open')}
$('#pzGo').addEventListener('click',resume);
function toBackground(){save();upload();pauseGame();if(AC&&AC.state==='running')AC.suspend()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseGame()});

if(native){
 App.addListener('appStateChange',({isActive})=>{if(!isActive)toBackground();else if(AC&&!muted)AC.resume()});
 // back closes whatever is open, then pauses, then leaves the app
 App.addListener('backButton',()=>{if($('#cq.open'))return;if(G.pz)App.minimizeApp();else if(G.hacking)$('#hX').click();else if(G.sheet)closeSheet();else if(G.started)pauseGame();else App.exitApp()});
}
export const hideSplash=()=>{if(native)SplashScreen.hide().catch(()=>{})};
