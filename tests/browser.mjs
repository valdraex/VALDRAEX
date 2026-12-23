import {spawn} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const profile = await mkdtemp(path.join(tmpdir(), 'valdraex-test-'));
const edge = process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const server = spawn(process.execPath, ['serve.mjs'], {env: {...process.env, PORT: '4187'}, windowsHide: true});
const browser = spawn(edge, [
  '--headless',
  '--disable-gpu',
  '--no-first-run',
  '--no-sandbox',
  '--disable-extensions',
  '--remote-debugging-port=9437',
  '--user-data-dir='+profile,
  'about:blank'
], {windowsHide: true});
const delay = n => new Promise(r => setTimeout(r, n));
let sock;
try{
  let page;
  for (let i = 0;i<100 && !page;i++){
    try{
      page = (await(await fetch('http://127.0.0.1:9437/json/list')).json()).find(p => p.type === 'page')
    }catch{}
    await delay(100)
  }
  assert.ok(page, 'Browser debug connection');
  sock = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => sock.onopen = r);
  let seq = 0;
  const wait = new Map(), errors = [];
  sock.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id){
      wait.get(m.id)?.(m);
      wait.delete(m.id)
    }
    if (m.method === 'Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
  };
  const cmd = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq;
    wait.set(id, m => m.error ? reject(Error(m.error.message)): resolve(m.result));
    sock.send(JSON.stringify({id, method, params}))
  });
  const js = async expression => {
    const r = await cmd('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value
  };
  const click = async(act, arg) => {
    await js("document.querySelector("+JSON.stringify('[data-act="'+act+'"]'+(arg == null ? '': '[data-arg="'+arg+'"]'))+").click()");
    if (['nav','group','desk','openDate'].includes(act)){
      const page=act==='openDate'?'Calendar':act==='group'?'Protocols':act==='desk'?'Trading':arg;
      for(let i=0;i<50&&await js("document.body.dataset.page")!==page;i++)await delay(35);
      assert.equal(await js("document.body.dataset.page"),page,JSON.stringify(errors));
      await delay(80);
    }
  };
  const form = async values => {
    await js("Object.entries("+JSON.stringify(values)+").forEach(([k,v])=>document.querySelector('dialog form').elements[k].value=v);document.querySelector('dialog form').requestSubmit()");
    await delay(100);
    assert.ok(await js("!document.querySelector('dialog').open"), 'form saved')
  };
  await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await cmd('Page.enable');
  await cmd('Runtime.enable');
  await cmd('Page.addScriptToEvaluateOnNewDocument', {source: "sessionStorage.setItem('valdraex.classic','1');const RealDate=Date;window.__qaNow=RealDate.parse('2026-12-11T13:00Z');window.Date=class extends RealDate {constructor(...a){super(...(a.length?a:[window.__qaNow]))}static now(){return window.__qaNow}};const nativeInterval=window.setInterval;window.setInterval=(fn,delay,...rest)=>nativeInterval(fn,delay===15000?80:delay,...rest)"});
  await cmd('Page.navigate', {url: 'http://127.0.0.1:4187/os/index.html'});
  for (let i = 0;i<60 && !await js("!!document.querySelector('h1')");i++)await delay(100);
  assert.equal(await js("document.querySelector('h1').textContent"), 'Good evening, Captain');
  assert.equal(await js("document.body.dataset.scene"), 'dawn');
  assert.ok(await js("document.querySelector('#cover').open"));
  async function coverShot(tag){
    if(!process.env.VALDRAEX_PREVIEW)return;
    await js("document.fonts.ready.then(()=>true)");
    await delay(1150);
    const shot=await cmd('Page.captureScreenshot',{format:'png'});
    await writeFile(path.join(path.dirname(process.env.VALDRAEX_PREVIEW),'pirate-'+tag+'.png'),Buffer.from(shot.data,'base64'));
  }
  await coverShot('cover');
  for(const width of [320,390,768,1440]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height:width===320?568:width===1440?900:844,deviceScaleFactor:1,mobile:width<1000});
    await delay(80);
    assert.ok(await js("document.querySelector('#cover').scrollWidth<=innerWidth && document.querySelector('.embark').getBoundingClientRect().bottom<document.querySelector('.frames').getBoundingClientRect().top"),'Cover at '+width);
    if(width===390)await coverShot('cover-mobile');
  }
  await js("document.querySelector('[data-frame=\"1\"]').click()");
  await delay(650);
  assert.ok(await js("document.querySelector('#cover video')?.currentTime>0"),'Zoro motion playback');
  await js("document.querySelector('[data-pause]').click()");
  assert.ok(await js("document.querySelector('#cover video').paused"));
  await js("document.querySelector('[data-frame=\"2\"]').click()");
  assert.ok(await js("document.querySelector('.cover-art.crew') && !document.querySelector('#cover video')"));
  await js("document.querySelector('.embark').click()");
  await click('scene');
  await js("document.querySelector('[data-replay]').click()");
  assert.ok(await js("document.querySelector('#cover').open"));
  await js("document.querySelector('.embark').click()");
  assert.ok(await js("!document.querySelector('#cover')"));
  assert.equal(await js("document.querySelectorAll('nav .relic').length"),9);
  await js("Promise.all(['relics','emblems','haki'].map(async n=>{const im=new Image();im.src='/os/'+n+'.webp';await im.decode()}))");
  await js("window.__qaNow=Date.parse('2026-12-11T02:00:00Z')");
  for(const width of [320,350,390,430]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height:810,deviceScaleFactor:2,mobile:true});
    await click('nav','Protocols');
    await js("document.querySelector('.quest').open=true;scrollTo(0,0)");
    await delay(430);
    assert.equal(await js("document.querySelectorAll('.routine-tools button .relic').length"),3);
    const dock=await js("Array.from(document.querySelectorAll('nav button:not(.desktop-nav)'),b=>[b.innerText,b.querySelector('i').offsetWidth,b.querySelector('span').getBoundingClientRect().width,b.clientWidth])");
    assert.ok(await js("document.querySelector('.quest progress') && document.querySelector('.quest .check') && document.documentElement.scrollWidth<=innerWidth"),'Open protocol at '+width);
    if(process.env.VX_ICON_PREVIEW && (width===320 || width===390)){
      const shot=await cmd('Page.captureScreenshot',{format:'png'});
      await writeFile(process.env.VX_ICON_PREVIEW+'-'+width+'.png',Buffer.from(shot.data,'base64'));
    }
    assert.ok(dock.length===5 && dock.every(([,size,label,button])=>size>=32 && label<=button+1),'Dock at '+width+JSON.stringify(dock));
  }
  await js("window.__qaNow=Date.parse('2026-12-11T13:00:00Z')");
  await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await click('nav','Home');
  if(process.env.VX_HAKI_PREVIEW){
    await cmd('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await js("document.fonts.ready.then(()=>true)");
    await delay(600);
    const {default:sharp}=await import('sharp');
    const frames=[],times=[];
    const shot=async()=>{
      times.push(performance.now());
      const img=await cmd('Page.captureScreenshot',{format:'png',clip:{x:0,y:0,width:390,height:538,scale:1}});
      frames.push(Buffer.from(img.data,'base64'));
    };
    await shot();
    await delay(460);
    await click('haki');
    const start=performance.now();
    while(performance.now()-start<2060){await shot();await delay(20)}
    const raw=await Promise.all(frames.map(buf=>sharp(buf).removeAlpha().raw().toBuffer()));
    await sharp(Buffer.concat(raw),{raw:{width:390,height:538*raw.length,channels:3,pageHeight:538}})
      .gif({delay:times.map((t,i)=>i===times.length-1?800:Math.round(times[i+1]-t)),loop:0,effort:4})
      .toFile(process.env.VX_HAKI_PREVIEW);
    await cmd('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  }
  await click('haki');
  assert.ok(await js("!!document.querySelector('.haki-cut .haki-arc')"));
  await click('haki');
  assert.equal(await js("document.querySelectorAll('.haki-cut').length"),1);
  await delay(1980);
  assert.ok(await js("!document.querySelector('.haki-cut,.haki-arc')"));
  await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await click('haki');
  assert.ok(await js("!document.querySelector('.haki-arc,.haki-cut video')"));
  await cmd('Emulation.setEmulatedMedia',{features:[]});
  // Reproduce a same-day upgrade using a disposable local profile.
  await js(`(()=>{
    const key='day~2026-12-11';
    const original=JSON.parse(localStorage.getItem('valdraex.v1.device.'+key));
    const legacy=structuredClone(original);
    delete legacy.rules;
    delete legacy.completedAt;
    window.vxSwitch(null,null,{[key]:legacy});
    const score=document.querySelector('.scorebox');
    score.focus({preventScroll:true});
    scrollTo(0,310);
    window.idleCheck={score,y:scrollY,restore:()=>window.vxSwitch(null,null,{[key]:original})};
  })()`);
  await delay(2300);
  assert.ok(await js("idleCheck.score.isConnected && document.activeElement===idleCheck.score && scrollY===idleCheck.y"), 'No idle remount, focus loss or scroll jump on a legacy day');
  assert.equal(await js("document.querySelectorAll('[data-until]').length"),0);
  await js("idleCheck.restore();delete window.idleCheck;scrollTo(0,0)");
  assert.ok(await js("document.querySelectorAll('[data-until]').length>0"), 'Timed checklists still show live countdowns');
  for (const scene of ['ridges','waikato','chamonix','stars','auto']){
    await click('scene');
    await js(`document.querySelector('dialog button[data-scene="${scene}"]').click()`);
    assert.equal(await js("document.body.dataset.scene"),scene==='auto'?'alpenglow':scene);
    assert.ok(await js("getComputedStyle(document.body,'::before').backgroundImage.includes(document.body.dataset.scene+'.webp')"));
  }
  await click('scene');
  await js("document.querySelector('dialog button[data-scene=dawn]').click()");
  await click('collapse');
  assert.ok(await js("document.body.classList.contains('slim')"));
  await click('collapse');
  if (process.env.VALDRAEX_PREVIEW) {
    await delay(450);
    const shot=await cmd('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.VALDRAEX_PREVIEW,Buffer.from(shot.data,'base64'));
  }
  await cmd('Browser.grantPermissions',{origin:'http://127.0.0.1:4187',permissions:['notifications']});
  await js("navigator.serviceWorker.ready.then(r=>r.active.state)");
  await click('reminders');
  assert.ok(await js("document.querySelector('input[name=enabled]').checked"));
  await js("document.querySelector('[data-alert-test]').click()");
  assert.ok(await js("document.querySelector('#reminderBanner').innerText.includes('Test reminder')"));
  await js("document.querySelector('#reminderBanner button').click()");
  await click('reminders');
  await js("document.querySelector('[data-alert-edit]').click()");
  await form({title:'Stretch break', time:'18:31', repeat:'Daily'});
  await js("window.__qaNow=Date.parse('2026-12-11T13:02:00Z')");
  for (let i=0;i<20 && !await js("document.querySelector('#reminderBanner').innerText.includes('Stretch break')");i++)await delay(80);
  assert.ok(await js("document.querySelector('#reminderBanner').innerText.includes('Stretch break')"), 'timed reminder catches up after a delayed timer');
  const hasAlert = "navigator.serviceWorker.ready.then(async r=>(await r.getNotifications()).some(n=>n.title==='Stretch break' && n.tag.startsWith('valdraex.reminder.')))";
  for (let i=0;i<20 && !await js(hasAlert);i++)await delay(100);
  assert.ok(await js(hasAlert),'system notification registered, permission '+await js('Notification.permission'));
  await js("document.querySelector('#reminderBanner button').click(); window.__qaNow=Date.parse('2026-12-11T13:02:35Z')");
  await delay(200);
  assert.equal(await js("document.querySelectorAll('#reminderBanner .reminder-banner').length"),0,'duplicate suppressed');
  await click('reminders');
  await form({quietStart:'18:33', quietEnd:'18:36'});
  await click('reminders');
  await js("document.querySelector('[data-alert-edit]').click()");
  await form({title:'Quiet-time reminder', time:'18:34', repeat:'Daily'});
  await js("window.__qaNow=Date.parse('2026-12-11T13:04:00Z')");
  await delay(200);
  await js("window.__qaNow=Date.parse('2026-12-11T13:06:00Z')");
  await delay(200);
  assert.equal(await js("document.querySelectorAll('#reminderBanner .reminder-banner').length"),0,'quiet hours suppress queued alerts');
  await click('openDate','2026-12-11');
  assert.equal(await js("document.body.dataset.page"),'Calendar');
  await click('nav','Home');
  await click('group', 'Morning');
  assert.ok(await js("!document.querySelector('[data-act=check][data-arg=\"0-0\"]')"));
  await click('nav','Home');
  await click('group','Evening Reset');
  await click('check','2-0');
  assert.ok(await js("document.querySelector('.task.late')?.innerText.includes('Yoga')"));
  await click('nav', 'Home');
  await click('reflect');
  await form({note: 'Weekly review', book: 'Trading in the Zone', pages: '45'});
  await click('account');
  await form({name: 'QA account', firm: 'Journal test'});
  await click('trade');
  await js("(async()=>{const file=new File([await(await fetch('/os/icon-192.png')).blob()],'chart.png',{type:'image/png'});const dt=new DataTransfer();dt.items.add(file);document.querySelector('input[name=before]').files=dt.files})()");
  await form({source:'QA contract verification',point:1,preBalance:5000,entry: 100, stop: 99, target: 102, qty: 1, pnl: 2, model: 'Sweep', rules: 'Followed'});
  await click('nav', 'Trading');
  assert.ok(await js("document.querySelector('#tradeRows').innerText.includes('NAS100')"));
  await click('trade', await js("document.querySelector('#tradeRows button').dataset.arg"));
  assert.ok(await js("!!document.querySelector('img.preview')"));
  await js("document.querySelector('img.preview').decode().then(()=>document.querySelector('img.preview').click())");
  assert.ok(await js("document.querySelector('.zoom').open"));
  await js("document.querySelector('.zoom button').click()");
  await form({pnl: 4});
  await click('section', 'Execution review');
  await click('pair');
  await form({model: 'Planned replay', r: 2, plan: 'Wait for sweep'});
  assert.ok(await js("document.body.innerText.includes('Planned replay')"));
  await click('nav', 'Home');
  await click('goal');
  await form({name: 'Read book', deadline: '2027-02-10', target: 200, progress: 45});
  await click('nav', 'Calendar');
  await click('calMode', 'Week');
  assert.equal(await js("document.querySelectorAll('.calendar button').length"), 7);
  await click('nav', 'Analytics');
  assert.ok(await js("document.body.innerText.includes('$4.00')"));
  await click('nav', 'Trading');
  await click('section', 'Premarket');
  await click('premarket');
  await form({bias:'Bullish', primary:'Retest'});
  assert.ok(await js("document.body.innerText.includes('Bullish')"));
  await click('nav', 'Journal');
  await click('entry');
  await js("const title=document.querySelector('input[name=title]');title.value='Practice notes';title.dispatchEvent(new Event('input',{bubbles:true}))");
  await delay(600);
  await js("document.querySelector('#close').click()");
  await delay(100);
  assert.ok(await js("document.body.innerText.includes('Practice notes')"));
  await click('nav', 'Fitness');
  await click('fitnessLog');
  await form({duration: 30, weight: 70.5, hydration: 2.4, sleep: 8, exercises: 'Squat 3 × 8'});
  assert.ok(await js("document.body.innerText.includes('70.5 kg')"));
  await click('nav','Profile');
  await click('reading','0');
  await form({page:15,total:100});
  assert.ok(await js("document.body.innerText.includes('Page 15')"));
  await click('nav','Voyage');
  assert.equal(await js("document.querySelectorAll('.island').length"),8);
  await click('island','7');
  assert.ok(await js("document.querySelector('dialog').innerText.includes('180')"));
  await js("document.querySelector('#close').click()");
  await click('nav','Profile');
  await click('dashboard');
  await js("document.querySelector('input[data-home-key=consistency]').click();document.querySelector('dialog form').requestSubmit()");
  await delay(120);
  await click('nav','Home');
  assert.ok(await js("!document.querySelector('[data-module=consistency]')"));
  for (const width of [768, 1024, 320, 375, 390, 430]){
    await cmd('Emulation.setDeviceMetricsOverride', {width, height: 844, deviceScaleFactor: 1, mobile: true});
    for (const n of ['Home', 'Protocols', 'Trading', 'Calendar', 'Analytics', 'Journal', 'Fitness', 'Profile','Voyage']){
      await click('nav', n);
      assert.ok(await js("document.documentElement.scrollWidth<=innerWidth"), n+' at '+width+'px')
    }
    if (width === 390 && process.env.VALDRAEX_MOBILE_PREVIEW){
      await click('nav', 'Home');
      await delay(500);
      const shot=await cmd('Page.captureScreenshot',{format:'png'});
      await writeFile(process.env.VALDRAEX_MOBILE_PREVIEW,Buffer.from(shot.data,'base64'));
    }
  }
  await cmd('Page.reload');
  await delay(650);
  assert.ok(await js("!document.querySelector('#cover')"));
  assert.ok(await js("document.body.innerText.includes('Read book')"));
  await click('nav', 'Protocols');
  await click('template');
  await js("document.querySelector('#addTask').click();document.querySelector('.editor:last-child [data-name]').value='Review study notes'");
  await form({weight: 30});
  assert.ok(await js("JSON.parse(localStorage.getItem('valdraex.v1.device.template'))[0].tasks.some(t=>t.name==='Review study notes')"));
  await click('nav', 'Home');
  await click('settings');
  await form({theme: 'Light', threshold: 85});
  assert.ok(await js("document.body.classList.contains('light')"));
  if (process.env.VALDRAEX_SCENES_PREVIEW) {
    await click('scene');
    await delay(400);
    const shot = await cmd('Page.captureScreenshot',{format:'png'});
    await writeFile(process.env.VALDRAEX_SCENES_PREVIEW,Buffer.from(shot.data,'base64'));
    await js("document.querySelector('#close').click()");
  }
  await js("navigator.serviceWorker.ready.then(r=>r.active.state)");
  await cmd('Network.enable');
  await cmd('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0});
  await cmd('Page.reload');
  await delay(700);
  assert.equal(await js("document.querySelector('h1')?.textContent"), 'Good evening, Captain');
  assert.ok(await js("document.querySelector('nav .ico') && document.querySelector('.dial')"));
  assert.ok(await js("caches.match('/os/alpenglow.webp').then(r => !!r?.ok)"));
  await js("window.__qaNow=Date.parse('2026-12-12T13:00Z')");
  for (let i = 0;i<40 && !await js("document.querySelector('.scorebox').textContent.includes('0%')");i++)await delay(100);
  assert.ok(await js("document.querySelector('.scorebox').textContent.includes('0%')"), JSON.stringify(await js("[new Date().toISOString(),document.querySelector('.scorebox').textContent,Object.keys(localStorage)]"))+JSON.stringify(errors));
  await click('nav', 'Trading');
  await click('section', 'Trades');
  await click('noTrade');
  await form({reason: 'No valid setup'});
  assert.ok(await js("document.body.textContent.includes('Recorded for today')"));
  await click('nav', 'Calendar');
  await click('date', '2026-12-11');
  await click('datedProtocol');
  assert.ok(await js("document.body.textContent.includes('Weekly review')"));
  assert.equal(await js("document.querySelectorAll('[data-state]').length"), 0);
  await click('correct');
  await form({task:'0-0',value:'Done',reason:'Confirmed from my log'});
  assert.ok(await js("document.body.innerText.includes('Adjusted score')"));
  await click('nav','Trading');
  await click('section','Trades');
  await js("const picker=document.querySelector('#deskRange');picker.value='All dates';picker.dispatchEvent(new Event('change',{bubbles:true}))");
  await js("window.confirm=()=>false");
  await click('deleteTrade');
  assert.ok(await js("document.querySelector('#tradeRows').innerText.includes('NAS100')"));
  await js("window.confirm=()=>true");
  await click('deleteTrade');
  assert.ok(await js("!document.querySelector('#tradeRows').innerText.includes('NAS100')"));
  await click('restoreTrade');
  assert.ok(await js("document.querySelector('#tradeRows').innerText.includes('NAS100')"));
  await click('section','Premarket');
  await click('editPlan','');
  await form({instrument:'TEST INDEX',date:'2026-12-11',bias:'Bullish',trigger:'Sweep then displacement',entry:100,stop:80,target:140});
  const planKey=await js("document.querySelector('[data-act=fromPlan]').dataset.arg");
  await click('fromPlan',planKey);
  assert.equal(await js("document.querySelector('dialog [name=entry]').value"),'100');
  await form({date:'2026-12-11',qty:0.5,point:10,source:'Hypothetical QA contract',estimatedCosts:2,preBalance:5000,pnl:200,fees:2,rules:'Followed'});
  await click('editPlan',planKey);await form({trigger:'Changed after execution'});
  await js("const input=document.querySelector('#deskDate');input.value='2026-12-11';input.dispatchEvent(new Event('change',{bubbles:true}))");
  await click('section','Execution review');
  assert.ok(await js("document.querySelector('.compare-grid').innerText.includes('Sweep then displacement')"));
  assert.ok(await js("document.querySelector('.compare-grid').innerText.includes('1.94')"));
  await click('section','Trades');await click('csvImport');
  const uploadCsv=()=>js("(()=>{const d=new DataTransfer();d.items.add(new File(['ticket,date,instrument,net\\nT1,2026-12-11,CSVTEST,-3'], 'trades.csv'));document.querySelector('input[name=csv]').files=d.files;document.querySelector('dialog form').requestSubmit()})()");
  await uploadCsv();await delay(250);await click('csvImport');await uploadCsv();await delay(200);
  assert.ok(await js("document.querySelector('dialog').open"));await js("document.querySelector('#close').click()");
  assert.equal(await js("Object.keys(localStorage).filter(k=>k.includes('trade~mt-')).length"),1);
  await click('section','Overview');
  for(const [width,height] of [[1440,900],[390,844]]){
    await cmd('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500});await delay(350);
    assert.ok(await js("document.documentElement.scrollWidth<=innerWidth"));
    await writeFile('release/journal-qa/after-'+width+'.png',Buffer.from((await cmd('Page.captureScreenshot',{format:'png'})).data,'base64'));
  }
  if (process.argv[2]) {
    await cmd('Page.navigate', {url:pathToFileURL(path.resolve(process.argv[2])).href});
    for (let i=0;i<50 && !await js("document.querySelector('h1')?.textContent === 'Good evening, Captain'");i++) await delay(100);
    assert.equal(await js("document.querySelector('h1')?.textContent"), 'Good evening, Captain');
    assert.ok(await js("document.querySelector('#cover')?.open"));
    await js("document.querySelector('.embark').click()");
    assert.ok(await js("getComputedStyle(document.querySelector('.today-view .heading'),'::before').backgroundImage.includes('data:image/webp;base64,')"));
    await click('scene');
    await js("document.querySelector('dialog button[data-scene=stars]').click()");
    await click('reminders');
    assert.ok(await js("document.querySelector('.alert-delivery').innerText.includes('In-app alerts')"));
    await js("document.querySelector('[data-alert-test]').click()");
    assert.ok(await js("document.querySelector('#reminderBanner').innerText.includes('Test reminder')"));
    await js("document.querySelector('#reminderBanner button').click()");
    await click('group','Evening Reset');
    await click('check','2-0');
    assert.ok(await js("document.querySelector('.task.late')?.innerText.includes('Yoga')"));
    await cmd('Page.reload');
    await delay(400);
    assert.equal(await js("document.body.dataset.scene"),'stars');
    await click('group','Evening Reset');
    assert.ok(await js("document.querySelector('.task.late')?.innerText.includes('Yoga')"));
  }
  assert.deepEqual(errors, []);
  console.log('Desktop and mobile workflows passed.');
}finally{
  sock?.close();
  browser.kill();
  server.kill();
  await delay(300);
  await rm(profile, {recursive: true, force: true, maxRetries: 3, retryDelay: 100}).catch (() => {})
}


