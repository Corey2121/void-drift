// Shared helpers: open the built game with a given save and start flying.
import {expect} from '@playwright/test';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

export const PAGE=pathToFileURL(path.resolve(import.meta.dirname,'../dist/index.html')).href;
export const SAVE_KEY='voiddrift.save.v1';

// A mid-game pilot at Haven station; tests override the fields they care about.
export const pilot=(o={})=>({v:1,cargo:{},stores:{haven:{},base:{}},mods:{},sk:{},sp:0,xp:0,ships:[{c:'miner',t:1}],cur:0,site:'0:1',base:null,hp:null,
  last:Date.now(),acc:{},st:{},stats:{ore:100,kills:9,hacks:1,trades:1,missions:0},cr:500,tut:-1,missions:[],mtaken:[],...o});

// Load the page (with `save` in local storage, or a fresh device if null).
export async function load(page,save){
  const errs=[];page.on('pageerror',e=>errs.push(e.message));
  if(save)await page.addInitScript(([k,s])=>{if(!sessionStorage.done){localStorage.setItem(k,s);sessionStorage.done=1}},[SAVE_KEY,JSON.stringify(save)]);
  await page.goto(PAGE);
  await expect(page.locator('#go')).toBeVisible();
  const g={page,errs,
    st:()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'null'),SAVE_KEY),
    warp:async id=>{await page.click('[data-s="map"]');await page.click(`[data-a="warp:${id}"]`);await page.waitForTimeout(4600)},
    noErrors:()=>expect(errs,'page errors').toEqual([]),
  };
  return g;
}

// Load and press Launch.
export async function open(page,save){
  const g=await load(page,save);
  await page.waitForTimeout(300);
  await page.click('#go');
  await page.waitForTimeout(300);
  return g;
}

// Poll until fn() is truthy or the time runs out; returns the last value.
export async function until(fn,ms=30_000,step=500){
  const end=Date.now()+ms;let v;
  while(Date.now()<end){v=await fn();if(v)return v;await new Promise(r=>setTimeout(r,step))}
  return v;
}
