// Shared by the hosted app and single-file edition. The clock belongs to this
// tab and account. A timer can never check a task or modify a discipline score.
export function createControls({root, modal, dialog, notice, icon, esc, open, owner, pages, groups, today}) {
  const durations = [5, 15, 25, 45];
  const key = () => 'valdraex.focus.v1.' + owner();
  let activeKey, session, lastTime;
  const seconds = () => session?.end
    ? Math.max(0, Math.min(session.minutes*60, Math.ceil((session.end - Date.now()) / 1000)))
    : session?.remaining ?? 0;
  const two = n => String(n).padStart(2, '0');
  const stamp = n => two(Math.floor(n/60)) + ':' + two(n%60);
  function restore() {
    if (key() === activeKey) return;
    activeKey = key();
    session = null;
    try {
      const item = JSON.parse(sessionStorage.getItem(activeKey));
      if (item && durations.includes(item.minutes) && typeof item.title === 'string' &&
        Number.isFinite(item.end) && Number.isInteger(item.remaining) &&
        item.remaining >= 0 && item.remaining <= item.minutes*60) session = item;
    } catch { /* Storage can be unavailable in a private tab. */ }
    lastTime = seconds();
  }
  function save() {
    try {
      if (session) sessionStorage.setItem(activeKey, JSON.stringify(session));
      else sessionStorage.removeItem(activeKey);
    } catch { notice('Focus timer is available until you reload this tab.'); }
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
    if (finished && lastTime) notice('Focus session complete. Review your checklist when ready.');
    lastTime = left;
  }
  function paintTime(panel, left, minutes) {
    const clock = panel.querySelector('.focus-clock');
    displayDigits(clock.firstElementChild, Math.floor(left/60));
    displayDigits(clock.lastElementChild, left%60);
    clock.setAttribute('aria-label', stamp(left));
    panel.style.setProperty('--remaining', (left/(minutes*60))*360+'deg');
  }
  function focus() {
    restore();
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
      '<option value="">Free focus</option></select></label><div class="durations" role="group" aria-label="Minutes">'+
      durations.map(n=>'<button type="button" data-length="'+n+'" aria-pressed="'+(n===minutes)+'">'+n+' min</button>').join('')+'</div>')+
      '<div class="session-actions">'+(session?'<button type="button" data-reset>'+(finished?'New session':'Reset')+'</button>':'')+
      '<button type="button" class="primary" data-run>'+(!session?'Start focus':finished?'View protocols':running?'Pause':'Resume')+'</button></div>'+
      '<small>'+(finished?'Tasks stay unchecked until you record them.':'You can close this panel. The timer stays in this tab.')+'</small>';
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
        session = {title: tasks[selected]?.name || 'Free focus', date:today(), task:tasks[selected]?.id, minutes:choice, remaining:choice*60, end:0};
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
  setInterval(()=>{if(!document.hidden && session)tick()},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  return {tick, focus, shortcuts, searchButton:
    '<button type="button" class="command-trigger glass-button" data-act="shortcuts" title="Quick access" aria-label="Quick access" aria-keyshortcuts="Control+k Meta+k">'+lens+
    '<span>Quick access</span><vx-keys aria-hidden="true">Ctrl K</vx-keys></button>'+
    '<button type="button" data-act="focus" class="session-chip" hidden title="Focus session">'+icon('Hourglass')+'<span></span></button>'};
}
