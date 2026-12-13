import {createClient, type RealtimeChannel} from '@supabase/supabase-js';
import {decodeRecord, recordPatch, type Row, type WorkspaceValue} from './records';
import type {WorkspaceAdapter} from './workspace';

// Supabase's publishable key identifies the project. Auth and RLS authorize each request.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://eehhgowdsmkuzmvkxzar.supabase.co';
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable__2affZWJwCWbEi16O6D2Fw_BkEHde-7';
const table = 'valdraex_records';
type RecordRow = {record_key: string; payload: Row};
type QueuedPatch = {key: string; patch: Row; at: number};

export function connectSupabase() {
  const client = createClient(url, publicKey);
  let active: string | null = null;
  let viewReady = false;
  let channel: RealtimeChannel | undefined;
  let generation = 0;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let reconnect = () => {};
  let recovery = false;

  function report(message: string) {
    const toast = document.getElementById('toast');
    if (toast) toast.textContent = message;
  }

  window.vxAuthMethod = 'email';
  window.vxAuth = async credentials => {
    if (!credentials) {
      const {error} = await client.auth.signOut({scope: 'local'});
      if (error) throw error;
      return;
    }
    const {email, password, mode} = credentials;
    const redirect = new URL('/', location.origin).href;
    if (mode === 'Update password') {
      const {error} = await client.auth.updateUser({password});
      if (error) throw error;
      recovery = false;
      delete window.vxAuthMode;
      return 'Password updated.';
    }
    if (mode === 'Reset password') {
      const {error} = await client.auth.resetPasswordForEmail(email, {redirectTo: redirect});
      if (error) throw error;
      return 'Check your email for a password reset link.';
    }
    if (mode === 'Create account') {
      const {error, data} = await client.auth.signUp({email, password, options: {emailRedirectTo: redirect}});
      if (error) throw error;
      return data.session ? 'Signed in.' : 'Check your email to confirm your account.';
    }
    const {error} = await client.auth.signInWithPassword({email, password});
    if (error) throw error;
    return 'Signed in.';
  };
  window.dispatchEvent(new Event('vx-auth-ready'));

  function open(uid: string | null) {
    const version = ++generation;
    const current = () => generation === version;
    if (channel) void client.removeChannel(channel);
    clearTimeout(refreshTimer);
    reconnect = () => {};
    active = uid;
    viewReady = false;
    window.vxAuthenticated = Boolean(uid);
    if (!uid) {
      window.vxClock?.();
      window.vxSwitch?.(null, null);
      return;
    }
    const owner = uid;

    const queuePrefix = 'valdraex.supabase.outbox.' + uid + '.';
    const pending = () => Object.keys(localStorage)
      .filter(key => key.startsWith(queuePrefix))
      .map(storageKey => ({storageKey, item: JSON.parse(localStorage.getItem(storageKey) ?? 'null') as QueuedPatch | null}))
      .filter(entry => entry.item !== null)
      .sort((a, b) => (a.item?.at ?? 0) - (b.item?.at ?? 0));
    const bucket = client.storage.from('valdraex-charts');
    const objectPath = (key: string) => uid + '/' + key;
    let write: Promise<void> | undefined;
    let changes = 0;
    async function voyage(cmd:Row = {}) {
      const {data,error} = await client.rpc('voyage_sync',{cmd});
      if (error) throw error;
      if (!current()) throw Error('Session changed.');
      window.vxClock?.(data.ms);
      return data.records as Record<string, WorkspaceValue>;
    }

    function flush(): Promise<void> {
      if (write) return write;
      write = (async () => {
        for (const {storageKey, item} of pending()) {
          if (!current() || !item) return;
          if (item.key.startsWith('day~')) {
            await voyage({date:item.key.slice(4),notes:item.patch});
          } else {
            const {error} = await client.rpc('valdraex_save', {k: item.key, patch: item.patch});
            if (error) throw error;
          }
          localStorage.removeItem(storageKey);
        }
      })().finally(() => { write = undefined });
      return write;
    }

    const adapter: WorkspaceAdapter = {
      refresh: () => reconnect(),
      async recordTask(date,task,value) {
        if (!current() || !navigator.onLine) throw Error('Connect to record a verified completion.');
        const records = await voyage({date,task,value});
        changes++;
        window.vxMerge?.(owner, records);
      },
      async save(key, value, previous) {
        if (!current()) throw Error('This account session has ended.');
        const patch = recordPatch(key, value, previous, () => null);
        if (!Object.keys(patch).length) return;
        changes++;
        localStorage.setItem(queuePrefix + crypto.randomUUID(), JSON.stringify({key, patch, at: Date.now()}));
        if (!navigator.onLine) throw Error('Saved on this device. Sync will retry when you reconnect.');
        try {
          await flush();
          // Include a patch queued while the preceding request was in flight.
          if (pending().length) await flush();
        } catch {
          throw Error('Saved on this device. Cloud sync will retry.');
        }
      },
      async imagePut(key, file) {
        if (!current()) throw Error('This account session has ended.');
        const {error} = await bucket.upload(objectPath(key), file, {contentType: file.type});
        if (error) throw error;
      },
      async imageGet(key) {
        if (!current()) throw Error('This account session has ended.');
        const {data, error} = await bucket.download(objectPath(key));
        if (error) throw error;
        return data;
      },
    };

    // Show the authenticated account's cached records immediately when they exist.
    window.vxSwitch?.(uid, adapter, undefined, true);
    let refreshing = false;
    let again = false;
    async function refresh() {
      if (!current() || !navigator.onLine) return;
      if (refreshing) { again = true; return }
      refreshing = true;
      try {
        await voyage();
        await flush();
        const checkpoint = changes;
        let after = '';
        const rows: RecordRow[] = [];
        while (current()) {
          const {data, error} = await client.from(table).select('record_key,payload')
            .eq('user_id', owner).gt('record_key', after).order('record_key').limit(500);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 500) break;
          after = data[data.length - 1].record_key;
        }
        if (!current()) return;
        if (checkpoint !== changes) { again = true; return }
        const staged = new Set(pending().map(entry => entry.item?.key));
        const records: Record<string, WorkspaceValue> = Object.fromEntries(
          rows.filter(r => !staged.has(r.record_key)).map(r => [r.record_key, decodeRecord(r.record_key, r.payload)]),
        );
        if (!viewReady) {
          viewReady = true;
          window.vxSwitch?.(owner, adapter, records);
          if (recovery) window.dispatchEvent(new Event('vx-recover'));
        } else {
          window.vxMerge?.(owner, records);
        }
      } catch (error) {
        if (current()) report('Cloud sync paused. '+(error instanceof Error ? error.message : 'Retrying automatically.'));
      } finally {
        refreshing = false;
        if (again) { again = false; void refresh() }
      }
    }
    reconnect = () => { void refresh() };
    channel = client.channel('valdraex-records-' + uid)
      .on('postgres_changes', {event: '*', schema: 'public', table, filter: 'user_id=eq.' + uid}, () => {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(reconnect, 250);
      })
      .subscribe(status => { if (status === 'SUBSCRIBED') reconnect() });
    reconnect();
  }

  const {data: {subscription}} = client.auth.onAuthStateChange((event, session) => {
    const uid = session?.user.id ?? null;
    if (event === 'PASSWORD_RECOVERY') {
      recovery = true;
      window.vxAuthMode = 'Update password';
    }
    setTimeout(() => {
      if (generation < 0) return;
      if (uid !== active) open(uid);
      else if (event === 'PASSWORD_RECOVERY' && viewReady) window.dispatchEvent(new Event('vx-recover'));
    }, 0);
  });
  const wake = () => reconnect();
  window.addEventListener('online', wake);
  const retry = setInterval(wake, 45000);
  return () => {
    if (channel) void client.removeChannel(channel);
    generation = -1;
    clearInterval(retry);
    clearTimeout(refreshTimer);
    window.removeEventListener('online', wake);
    subscription.unsubscribe();
    delete window.vxAuth;
    delete window.vxAuthMethod;
    delete window.vxAuthenticated;
    delete window.vxAuthMode;
    window.vxClock?.();
  };
}
