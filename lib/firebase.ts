import {getApp, getApps, initializeApp} from 'firebase/app';
import {getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut} from 'firebase/auth';
import {
  collection, deleteField, doc, getFirestore, initializeFirestore, onSnapshot,
  persistentLocalCache, persistentMultipleTabManager, setDoc,
} from 'firebase/firestore';
import {getBlob, getStorage, ref, uploadBytes} from 'firebase/storage';
import {decodeRecord, recordPatch, type WorkspaceValue} from './records';
import type {WorkspaceAdapter} from './workspace';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function connectWorkspace() {
  if (!config.apiKey || !config.projectId || !config.authDomain || !config.appId) return;

  const exists = getApps().length > 0;
  const app = exists ? getApp() : initializeApp(config);
  const auth = getAuth(app);
  const database = exists ? getFirestore(app) : initializeFirestore(app, {
    localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()}),
  });
  let detach = () => {};
  window.vxAuthMethod = 'google';
  window.vxAuth = () => auth.currentUser
    ? signOut(auth)
    : signInWithPopup(auth, new GoogleAuthProvider());

  const stop = onAuthStateChanged(auth, user => {
    detach();
    window.vxSwitch?.(null, null);
    if (!user) return;

    const uid = user.uid;
    const records = collection(database, 'users', uid, 'records');
    const chart = (key: string) => ref(getStorage(app), 'users/' + uid + '/charts/' + key);
    const adapter: WorkspaceAdapter = {
      async save(key, value, previous) {
        const patch = recordPatch(key, value, previous, deleteField);
        if (Object.keys(patch).length) await setDoc(doc(records, key), patch, {merge: true});
      },
      imagePut: (key, file) => uploadBytes(chart(key), file),
      imageGet: key => getBlob(chart(key)),
    };

    let first = true;
    detach = onSnapshot(records, {includeMetadataChanges: true}, snapshot => {
      if (auth.currentUser?.uid !== uid) return;
      if (first) {
        if (snapshot.empty && snapshot.metadata.fromCache) return;
        first = false;
        const rows = snapshot.docs.map(d => [d.id, decodeRecord(d.id, d.data())]);
        window.vxSwitch?.(uid, adapter, Object.fromEntries(rows));
        return;
      }
      for (const change of snapshot.docChanges()) {
        if (change.type === 'removed') continue;
        const d = change.doc;
        window.vxUpdate?.(uid, d.id, decodeRecord(d.id, d.data()));
      }
    }, error => {
      const toast = document.getElementById('toast');
      if (toast) toast.textContent = 'Cloud sync failed: ' + error.message;
    });
  });

  return () => {
    stop();
    detach();
    delete window.vxAuth;
  };
}

