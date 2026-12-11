// Browser tests for the built page (dist/index.html). Run with `npm test`, which builds first.
import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'tests',
  timeout:120_000,
  expect:{timeout:10_000},
  fullyParallel:true,
  workers:process.env.CI?2:4,
  retries:process.env.CI?1:0,
  reporter:process.env.CI?[['github'],['list']]:'list',
  use:{
    viewport:{width:390,height:844},
    hasTouch:true,
    trace:'off',
    launchOptions:{args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']},
  },
});
