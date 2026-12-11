import {test,expect} from '@playwright/test';
import {open,pilot,until} from './helpers.js';

test('guided first flight runs start to finish',async({page})=>{
  test.setTimeout(180_000);
  const g=await open(page,null);
  const step=()=>page.textContent('#tutS');
  expect(await step()).toContain('step 1');
  // 1: fly with the stick
  const bb=await page.locator('#stick').boundingBox();const cx=bb.x+bb.width/2,cy=bb.y+bb.height/2;
  await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx,cy-60,{steps:5});await page.waitForTimeout(3500);await page.mouse.up();
  await expect.poll(step).toContain('step 2');
  // 2: drag to look around
  await page.mouse.move(200,350);await page.mouse.down();await page.mouse.move(280,330,{steps:8});await page.mouse.up();
  await expect.poll(step).toContain('step 3');
  // 3: warp to the belt
  await page.click('[data-s="map"]');await page.click('[data-a="warp:0:5"]');
  await expect.poll(step,{timeout:15_000}).toContain('step 4');
  // 4: mine
  await page.dispatchEvent('#aMine','pointerdown');
  await expect.poll(step,{timeout:45_000}).toContain('step 5');
  // 5: dock at the station
  await g.warp('0:1');await page.click('#ctx');await page.waitForTimeout(400);
  await expect.poll(step).toContain('step 6');
  // 6: sell at the market
  await page.click('[data-a="mkt"]');await page.waitForTimeout(400);await page.click('.hl');
  await expect.poll(step).toContain('step 7');
  // 7: open the shipyard
  await page.click('[data-a="hangar"]');await page.waitForTimeout(400);await page.click('[data-a="tab:yard"]');
  await expect.poll(async()=>(await g.st()).tut).toBe(-1);
  expect(await page.textContent('#obj')).toContain('Next:');
  g.noErrors();
});

test('returning pilots without tutorial state skip it',async({page})=>{
  const old=pilot({stats:{ore:500,kills:1,hacks:0,trades:0},tut:undefined});delete old.tut;
  const g=await open(page,old);
  await expect(page.locator('#tut')).not.toHaveClass(/on/);
  expect((await g.st()).tut).toBe(-1);
  g.noErrors();
});
