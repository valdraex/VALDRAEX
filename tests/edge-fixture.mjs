import {test as base, chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';

// Windows app containers can launch Edge over a localhost debugging port when Chromium's pipe transport is unavailable.
export const test = process.env.VX_EDGE_PORT ? base.extend({
  browser: [async ({}, use) => {
    const port=Number(process.env.VX_EDGE_PORT),profile=await mkdtemp(path.join(tmpdir(),'vx-isolated-edge-'));
    const proc=spawn(process.env.BROWSER_PATH||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      ['--headless','--no-sandbox','--disable-gpu','--no-first-run','--user-data-dir='+profile,'--remote-debugging-port='+port,'about:blank'],{windowsHide:true});
    let browser;
    try{
      for(let tries=0;tries<90&&!browser;tries++){
        try{browser=await chromium.connectOverCDP('http://127.0.0.1:'+port,{timeout:1000})}catch{await new Promise(r=>setTimeout(r,150))}
      }
      if(!browser)throw Error('Edge did not start.');
      await use(browser);
    }finally{
      await browser?.close();proc.kill();
      await rm(profile,{recursive:true,force:true,maxRetries:3,retryDelay:150}).catch(()=>{});
    }
  },{scope:'worker'}]
}):base;
export {expect} from '@playwright/test';
