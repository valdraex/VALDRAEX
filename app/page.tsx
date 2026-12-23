'use client';
import {useEffect} from 'react';
import dynamic from 'next/dynamic';
import {Skeleton} from '../components/ui/skeleton';
import Script from 'next/script';
import {connectSupabase} from '../lib/supabase';
const useFirebase = process.env.NEXT_PUBLIC_WORKSPACE_PROVIDER === 'firebase';
const MotionDirector = dynamic(()=>import('../components/motion').then(m=>m.MotionDirector),{ssr:false});
export default function Workspace(){
 useEffect(()=>{
   void import('../components/visuals').then(m=>m.registerVisuals());
   let mounted=true;
   let stop:undefined|(()=>void);
   const start=()=>{
     if (localStorage.getItem('valdraex.restore'))return;
     if (useFirebase) {
       void import('../lib/firebase').then(m=>{if(mounted)stop=m.connectWorkspace()});
     } else stop=connectSupabase();
   };
   if(window.vxSwitch)start();
   else window.addEventListener('vx-ready',start,{once:true});
   return ()=>{mounted=false;window.removeEventListener('vx-ready',start);stop?.()};
 },[]);
 return <><MotionDirector/><div id="root"><section aria-label="Opening workspace" aria-busy="true" className="mx-auto max-w-5xl space-y-5 p-8"><Skeleton className="h-10 w-56"/><Skeleton className="h-40 w-full"/><Skeleton className="h-64 w-full"/></section></div><dialog id="modal"/><div id="toast" role="status"/><div id="reminderBanner" role="status"/><Script src="/os/ui.mjs" type="module" strategy="afterInteractive"/></>
}
