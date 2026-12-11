import {test,expect} from '@playwright/test';
import {open,PAGE} from './helpers.js';

test('plays offline: no network requests, bundled fonts and 3D load',async({page})=>{
  const net=[];
  await page.route('**/*',r=>{const u=r.request().url();if(/^(file|data|blob):/.test(u))return r.continue();net.push(u);return r.abort()});
  const g=await open(page,null);
  const fonts=await page.evaluate(async()=>{await document.fonts.ready;return [document.fonts.check('600 16px Saira'),document.fonts.check('700 16px "Saira Condensed"')]});
  expect(fonts).toEqual([true,true]);
  expect(await page.evaluate(()=>document.querySelector('canvas')?.width>0)).toBe(true);
  await page.waitForTimeout(1000);
  expect(net).toEqual([]);
  g.noErrors();
});

test('pauses when hidden and resumes',async({page})=>{
  const g=await open(page,null);
  const setHidden=h=>page.evaluate(h=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>h});document.dispatchEvent(new Event('visibilitychange'))},h);
  await setHidden(true);
  await expect(page.locator('#pz')).toHaveClass(/open/);
  expect(await g.st()).not.toBeNull(); // saved on the way out
  await setHidden(false);
  await expect(page.locator('#pz')).toHaveClass(/open/); // stays paused until the player resumes
  await page.click('#pzGo');
  await expect(page.locator('#pz')).not.toHaveClass(/open/);
  g.noErrors();
});

test('vibration setting toggles and buzzes when turned on',async({page})=>{
  await page.addInitScript(()=>{window.__v=[];navigator.vibrate=x=>{window.__v.push(x);return true}});
  const g=await open(page,null);
  await page.click('#cfg');
  const prefs=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('voiddrift.prefs')).vib);
  await page.click('[data-a="vib"]');expect(await prefs()).toBe(false);
  await page.click('[data-a="vib"]');expect(await prefs()).toBe(true);
  expect(await page.evaluate(()=>window.__v)).toEqual([28]);
  g.noErrors();
});
