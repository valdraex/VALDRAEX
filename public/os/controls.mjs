// Shared by the hosted app and single-file edition. The clock belongs to this
// tab and account. A timer can never check a task or modify a discipline score.
// Schedule sound on the audio clock at Start, independent of the display loop.
// The desktop host has a separate wall clock that keeps running when minimized.
function focusSound(notice) {
  const native = window.vxNativeAlarm && window.chrome?.webview;
  let context, target = 0, scheduledAt = 0, cleanup;
  function stop() {
    clearTimeout(cleanup);
    if (native && target) native.postMessage('vx-focus:0');
    target = 0;
    if (context) context.close().catch(()=>{});
    context = null;
  }
  function unable() {
    notice('Sound unavailable. Use a device timer as a backup.');
  }
  function unlock() {
    if (context && context.state !== 'running') context.resume().catch(unable);
  }
  function play(end) {
    const test = !end;
    if (!test) stop();
    if (native) {
      if (!test) target = end;
      native.postMessage('vx-focus:'+(test?'test':end));
      return;
    }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      context ??= new Audio();
      unlock();
      const start = context.currentTime + Math.max(0, (end - Date.now()) / 1000);
      if (!test) {
        target = end;
        scheduledAt = start;
      }
      // A soft attack and a decaying upper note keep the repeating bell distinct.
      for (let i = 0; i < (test ? 1 : 5); i++) {
        [659.25, 880, 1318.51].forEach((hz, j) => {
          const at = start + i*2 + j*.155;
          const note = context.createOscillator(), envelope = context.createGain();
          note.frequency.value = hz;
          envelope.gain.setValueAtTime(0, at);
          envelope.gain.linearRampToValueAtTime(j===2 ? .12 : .22, at+.012);
          envelope.gain.exponentialRampToValueAtTime(.0001, at+.85);
          note.connect(envelope).connect(context.destination);
          note.start(at);
          note.stop(at+.9);
        });
      }
      if (test && !target) {
        clearTimeout(cleanup);
        cleanup = setTimeout(stop, 1600);
      }
    } catch { stop(); unable(); }
  }
  function finish(end) {
    // Catch up if the device suspended the audio clock while the timer elapsed.
    if ((!native && context?.currentTime + .15 < scheduledAt) || target !== end) play(Date.now());
    cleanup = setTimeout(stop, 10000);
  }
  return {play, stop, finish, unlock, desktop:!!native};
}

export function createControls({root, modal, dialog, notice, icon, esc, open, owner, pages, groups, today, notificationMode, systemReminder}) {
  const durations = [5, 15, 25, 45];
  const key = () => 'valdraex.focus.v1.' + owner();
  const sound = focusSound(notice);
  const apple = /iP(hone|ad|od)/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  let activeKey, session, lastTime, alarmCard, enabled = true, deadline;
  const soundKey = () => 'valdraex.alarm.' + owner();
  function placeAlarm() {
    if (!alarmCard) return;
    const host = modal.open ? modal : document.body;
    if (alarmCard.parentNode !== host) host.prepend(alarmCard);
  }
  const observer = new MutationObserver(placeAlarm);
  function silence() {
    clearTimeout(deadline);
    sound.stop();
    observer.disconnect();
    alarmCard?.remove();
    alarmCard = null;
  }
  function schedule() {
    silence();
    if (!session?.end || session.alerted || !seconds()) return;
    if (enabled) sound.play(session.end);
    deadline = setTimeout(tick, Math.max(0, session.end-Date.now()));
  }
  function complete() {
    session.alerted = true;
    persist();
    const fresh = Date.now() - session.end < 30000;
    const ring = enabled && fresh;
    if (ring) sound.finish(session.end);
    else sound.stop();
    alarmCard = document.createElement('div');
    alarmCard.className = 'focus-alarm';
    alarmCard.setAttribute('role','alert');
    alarmCard.innerHTML = icon('Bell')+'<strong>Time’s up</strong><button type="button" class="primary">'+(ring?'Stop alarm':'Dismiss')+'</button>';
    alarmCard.querySelector('button').onclick = silence;
    placeAlarm();
    observer.observe(modal,{attributes:true,attributeFilter:['open'],childList:true});
    if (ring && !sound.desktop && (document.hidden || !document.hasFocus()) && notificationMode()==='granted') {
      systemReminder('VALDRÆX · Time’s up','Your focus session has ended.','vx-focus-'+session.end).catch(()=>{});
    }
  }
  const seconds = () => session?.end
    ? Math.max(0, Math.min(session.minutes*60, Math.ceil((session.end - Date.now()) / 1000)))
    : session?.remaining ?? 0;
  const two = n => String(n).padStart(2, '0');
  const stamp = n => two(Math.floor(n/60)) + ':' + two(n%60);
  function restore() {
    if (key() === activeKey) return;
    activeKey = key();
    session = null;
    enabled = true;
    try {
      enabled = localStorage.getItem(soundKey()) !== 'off';
    } catch { /* Use the default on private devices. */ }
    try {
      const item = JSON.parse(sessionStorage.getItem(activeKey));
      if (item && durations.includes(item.minutes) && typeof item.title === 'string' &&
        Number.isFinite(item.end) && Number.isInteger(item.remaining) &&
        item.remaining >= 0 && item.remaining <= item.minutes*60 && item.end>=0 &&
        item.end<=Date.now()+item.minutes*60000+1000) session = item;
    } catch { /* Storage can be unavailable in a private tab. */ }
    lastTime = seconds();
    schedule();
  }
  function persist() {
    try {
      if (session) sessionStorage.setItem(activeKey, JSON.stringify(session));
      else sessionStorage.removeItem(activeKey);
    } catch { notice('Focus timer is available until you reload this tab.'); }
  }
  function save() {
    persist();
    schedule();
    tick();
  }
  function displayDigits(el, value) {
    if (el.dataset.value === String(value)) return;
    el.dataset.value = String(value);
    if (!customElements.get('vx-counter')) el.textContent = two(value);
  }
  function tick() {
    restore();
    const left = seconds(), finished = !!session && left === 0;
    const chip = root.querySelector('.session-chip');
    if (chip) {
      chip.hidden = !session;
      if (session) {
        const label = finished ? 'Finished' : (session.end ? '' : 'Ⅱ ') + stamp(left);
        const text = chip.querySelector('span');
        if (text.textContent !== label) text.textContent = label;
      }
    }
    const panel = modal.open && modal.querySelector('.focus-panel');
    if (panel && session) {
      paintTime(panel, left, session.minutes);
      if (finished && lastTime) drawFocus();
    }
    if (finished && session.end && !session.alerted) complete();
    lastTime = left;
  }
  const clockLink = left => 'shortcuts://run-shortcut?name=VALDRAEX%20Timer&input=text&text='+left;
  function paintTime(panel, left, minutes) {
    const link = panel.querySelector('[data-clock]');
    if (link) link.href=clockLink(left);
    const clock = panel.querySelector('.focus-clock');
    displayDigits(clock.firstElementChild, Math.floor(left/60));
    displayDigits(clock.lastElementChild, left%60);
    clock.setAttribute('aria-label', stamp(left));
    panel.style.setProperty('--remaining', (left/(minutes*60))*360+'deg');
  }
  function focus() {
    restore();
    sound.unlock();
    dialog('Focus session', '<section class="focus-panel"></section>', null, drawFocus);
  }
  function drawFocus() {
    const panel = modal.querySelector('.focus-panel');
    if (!panel) return;
    const left = seconds(), finished = !!session && !left, running = !!session?.end && !finished;
    const minutes = session?.minutes || 25;
    const tasks = session ? [] : groups().flatMap(g=>g.available.map(t=>({name:t.name,id:t.id,group:g.name})));
    const digits = '<vx-counter data-pad="2" aria-hidden="true"></vx-counter>';
    const label = !session ? 'Ready' : finished ? 'Complete' : running ? 'In focus' : 'Paused';
    panel.innerHTML =
      '<div class="watch '+(running?'running':'')+'"><div class="watch-face">'+icon(finished?'Trophy':'Hourglass')+
      '<div class="focus-clock" role="timer">'+digits+':'+digits+'</div><strong role="status">'+label+'</strong></div></div>'+
      (session ? '<h3>'+esc(session.title)+'</h3>' :
      '<label>Focus on<select id="focus-topic">'+tasks.map((t,i)=>'<option value="'+i+'">'+esc(t.group+' · '+t.name)+'</option>').join('')+
      '<option value="gaming">Gaming</option><option value="">Free focus</option></select></label><div class="durations" role="group" aria-label="Minutes">'+
      durations.map(n=>'<button type="button" data-length="'+n+'" aria-pressed="'+(n===minutes)+'">'+n+' min</button>').join('')+'</div>')+
      (finished?'':'<div class="alarm-tools"><button type="button" data-sound aria-pressed="'+enabled+'">'+icon('Bell')+'Alarm '+(enabled?'on':'off')+'</button>'+
      '<button type="button" data-test-sound>Test sound</button></div>')+
      '<div class="session-actions">'+(session?'<button type="button" data-reset>'+(finished?'New session':'Reset')+'</button>':'')+
      '<button type="button" class="primary" data-run>'+(!session?'Start focus':finished?'View protocols':running?'Pause':'Resume')+'</button></div>'+
      (apple && running ? '<a data-clock>Run Clock shortcut</a>' : '')+
      '<small>'+(finished?'Tasks stay unchecked until you record them.':sound.desktop?'Keep VALDRÆX running. You can minimize it.':
        apple?'Before switching apps, set a timer with Siri or run the Clock shortcut.':
        'Keep this tab open. For a sleeping device, also set a Clock timer.')+'</small>'+
      (!finished && apple ? '<details class="clock-help"><summary>Set up the iPhone Clock shortcut</summary>In Shortcuts, create <b>VALDRAEX Timer</b>. Add <b>Get Numbers from Input</b> using Shortcut Input, then <b>Start Timer</b> with Numbers in seconds. Start Focus and tap <b>Run Clock shortcut</b> once. Pause and reset Clock separately.</details>':'')+
      (!finished && !sound.desktop && notificationMode()==='default' ? '<button type="button" data-notify'+(enabled?'':' hidden')+'>Enable system notifications</button>':'');
    const toggle = panel.querySelector('[data-sound]');
    if (toggle) {
      toggle.onclick = () => {
        enabled = !enabled;
        try { localStorage.setItem(soundKey(),enabled?'on':'off'); } catch { /* Per-tab preference still works. */ }
        schedule();
        toggle.setAttribute('aria-pressed',String(enabled));
        toggle.innerHTML = icon('Bell')+'Alarm '+(enabled?'on':'off');
        const notify = panel.querySelector('[data-notify]');
        if (notify) notify.hidden = !enabled;
      };
      panel.querySelector('[data-test-sound]').onclick = () => sound.play(0);
    }
    const clock = panel.querySelector('[data-clock]');
    if (clock) clock.onclick = e => {
      const left = seconds();
      if (!left) e.preventDefault();
      else clock.href=clockLink(left);
    };
    const notify = panel.querySelector('[data-notify]');
    if (notify) notify.onclick = async () => {
      try {
        const result = await Notification.requestPermission();
        if (result!=='default') notify.remove();
        notice(result==='granted'?'Focus notifications enabled.':'Notifications are off. You can still use sound.');
      } catch { notice('Notifications are unavailable here. You can still use sound.'); }
    };
    let choice = minutes;
    paintTime(panel,session?left:minutes*60,minutes);
    panel.querySelectorAll('[data-length]').forEach(b => b.onclick = () => {
      choice = Number(b.dataset.length);
      panel.querySelectorAll('[data-length]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      paintTime(panel, choice*60, choice);
    });
    const reset = panel.querySelector('[data-reset]');
    if (reset) reset.onclick = () => {
      if (!finished && !confirm('Reset this focus timer? Your checklist will stay unchanged.')) return;
      session = null;
      save();
      drawFocus();
    };
    panel.querySelector('[data-run]').onclick = () => {
      if (finished || (session && !seconds())) {
        const id = session.date===today() ? session.task : null;
        session = null;
        save();
        modal.close();
        if (id) open('task', id);
        else open('nav','Protocols');
        return;
      }
      if (!session) {
        const selected = panel.querySelector('select').value;
        session = {title: selected==='gaming'?'Gaming':tasks[selected]?.name || 'Free focus', date:today(), task:tasks[selected]?.id, minutes:choice, remaining:choice*60, end:0};
      }
      if (session.end) {
        session.remaining = seconds();
        session.end = 0;
      } else session.end = Date.now() + session.remaining*1000;
      save();
      drawFocus();
      panel.querySelector('[data-run]').focus({preventScroll:true});
    };
    panel.dispatchEvent(new CustomEvent('vx-focus',{bubbles:true}));
  }

  const lens = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path stroke-linecap="round" d="m15 15 6 6"/></svg>';
  function shortcuts() {
    const actions = [
      ['Focus session','Hourglass','focus'], ['Journal entry','Pen','reflect'],
      ['Log trade','Trading','trade'], ['Add goal','Target','goal'],
      ['Routine editor','Protocols','template'], ['Backgrounds','Images','scene'],
      ['Reminders','Bell','reminders'],['Settings','Gear','settings']
    ];
    const schedule = groups();
    const choices = [
      ...pages().map(p=>[p.name,p.id,'nav',p.id,'Workspace']),
      ...actions.map(([title,glyph,act])=>[title,glyph,act,'','Actions']),
      ...schedule.map(g=>[g.name,g.icon,'group',g.name,'Today']),
      ...schedule.flatMap(g=>g.tasks.map(t=>[t.name,g.icon,'task',t.id,'Tasks · '+g.name]))
    ];
    dialog('Quick access', '<div class="command-search">'+lens+
      '<input type="search" autocomplete="off" aria-label="Search workspace" placeholder="Search pages, actions and tasks"></div>'+
      '<div class="command-list"></div><small class="key-hint">↑ ↓ Navigate · Enter to open · Esc to close</small>', null, () => {
      const input = modal.querySelector('input'), list = modal.querySelector('.command-list');
      const run = i => {
        const [, ,act,arg] = choices[i];
        modal.close();
        open(act,arg);
      };
      function filter() {
        const q = input.value.trim().toLowerCase();
        let last = '';
        list.innerHTML = choices.map(([title,glyph,act,arg,category],i)=>{
          if (act==='task' && !q) return '';
          if (!(title+' '+category+' '+glyph+' '+act).toLowerCase().includes(q)) return '';
          const heading = last===category?'':'<h3>'+esc(category)+'</h3>';
          last = category;
          return heading+'<button type="button" data-choice="'+i+'">'+icon(glyph)+'<span>'+esc(title)+'</span>'+icon('Arrow')+'</button>';
        }).join('') || '<p class="empty" role="status">No matches. Try a page or task group.</p>';
        list.scrollTop = 0;
      }
      input.oninput = filter;
      list.onclick = e => {
        const b = e.target.closest('[data-choice]');
        if (b) run(Number(b.dataset.choice));
      };
      modal.querySelector('form').onkeydown = e => {
        if (e.isComposing) return;
        const items = [input,...list.querySelectorAll('button')];
        if (e.key === 'Enter' && e.target === input) {
          e.preventDefault();
          items[1]?.click();
        }
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          items[(items.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)+items.length)%items.length].focus();
        }
      };
      filter();
      input.focus();
    });
  }
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k' && !e.altKey &&
      !document.querySelector('dialog[open]') && root.querySelector('.command-trigger')) {
      e.preventDefault();
      shortcuts();
    }
  });
  document.addEventListener('click',()=>{if(session?.end && !session.alerted)sound.unlock()},true);
  setInterval(()=>{if(session && !session.alerted && session.end)tick()},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  return {tick, focus, shortcuts, searchButton:
    '<button type="button" class="command-trigger glass-button" data-act="shortcuts" title="Quick access" aria-label="Quick access" aria-keyshortcuts="Control+k Meta+k">'+lens+
    '<span>Quick access</span><vx-keys aria-hidden="true">Ctrl K</vx-keys></button>'+
    '<button type="button" data-act="focus" class="session-chip" hidden title="Focus session">'+icon('Hourglass')+'<span></span></button>'};
}
