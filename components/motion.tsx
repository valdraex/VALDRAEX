'use client';
import {useLayoutEffect, useState} from 'react';
import {motion, useReducedMotion} from 'motion/react';
import {createRoot, type Root} from 'react-dom/client';
import gsap from 'gsap';
import {useGSAP} from '@gsap/react';
import NumberFlow from '@number-flow/react';
import {Kbd,KbdGroup} from './ui/kbd';

gsap.registerPlugin(useGSAP);
const calm = () => document.body.dataset.motion === 'minimal' ||
  matchMedia('(prefers-reduced-motion: reduce)').matches;
const timeFormat = {minimumIntegerDigits:2, useGrouping:false};
const statFormat = {useGrouping:false};
const timing = {duration:450, easing:'cubic-bezier(.18,.72,.18,1)'};

function Counter({value, unit, from, clock}:{value:number, unit:string, from:number, clock:boolean}){
  const [n,set] = useState(from);
  useLayoutEffect(()=>{
    if (calm() || clock) {set(value); return}
    const frame = requestAnimationFrame(()=>set(value));
    return ()=>cancelAnimationFrame(frame);
  },[value,clock]);
  return <NumberFlow value={n} suffix={unit} locales="en-US" animated={!calm()}
    format={clock?timeFormat:statFormat} transformTiming={timing} spinTiming={timing}/>;
}

// The workspace owns the surrounding markup. React owns only these leaves.
class Readout extends HTMLElement {
  static observedAttributes=['data-value'];
  app?:Root;
  connectedCallback(){
    this.app=createRoot(this);
    this.update();
  }
  attributeChangedCallback(){this.update()}
  disconnectedCallback(){
    const app=this.app;
    this.app=undefined;
    queueMicrotask(()=>app?.unmount());
  }
  update(){
    if(!this.app) return;
    const value=Number(this.dataset.value);
    if(!Number.isFinite(value))return;
    const clock=!!this.dataset.pad;
    const from=calm() || clock || document.querySelector('#cover') ?
      value : Number(this.dataset.start ?? value);
    this.app.render(<Counter value={value} unit={this.dataset.unit||''} from={from} clock={clock}/>);
  }
}

class Shortcut extends HTMLElement {
  app?:Root;
  connectedCallback(){
    this.app=createRoot(this);
    this.app.render(<KbdGroup><Kbd>{/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'}</Kbd><Kbd>K</Kbd></KbdGroup>);
  }
  disconnectedCallback(){
    const app=this.app;
    queueMicrotask(()=>app?.unmount());
  }
}

// Browser-only feedback during workspace navigation. The portable shell uses CSS.
function PageSweep(){
  const reduce=useReducedMotion();
  const [sequence,setSequence]=useState(0);
  useLayoutEffect(()=>{
    const advance=()=>setSequence(n=>n+1);
    window.addEventListener('vx-life-page',advance);
    return ()=>window.removeEventListener('vx-life-page',advance);
  },[]);
  if(!sequence||reduce||calm()||document.body.dataset.motion!=='full')return null;
  return <motion.div key={sequence} aria-hidden="true"
    style={{position:'fixed',top:0,left:0,right:0,height:2,background:'var(--gold)',zIndex:18,pointerEvents:'none',transformOrigin:'left'}}
    initial={{scaleX:0,opacity:0}} animate={{scaleX:[0,.8,1],opacity:[0,.8,0]}}
    transition={{duration:.5,times:[0,.53,1],ease:'easeOut'}}/>;
}

export function MotionDirector(){
  useGSAP(()=>{
    if(!customElements.get('vx-counter'))customElements.define('vx-counter',Readout);
    if(!customElements.get('vx-keys'))customElements.define('vx-keys',Shortcut);
    // Keep the name, tasks and scores stationary during clock and sync updates.
    let entrance:gsap.core.Timeline|undefined, watch:gsap.core.Tween|undefined;
    function enter(){
      entrance?.kill();
      if(calm() || document.querySelector('#cover'))return;
      const main=document.querySelector('#root main');
      if(!main)return;
      const rail=main.querySelector('.sea-trail');
      const title=main.querySelector('#greeting em');
      const rows=Array.from(main.querySelectorAll('.protocol .tile, .routine-tools button i, .quest summary i, .calendar .today, .tabs button')).slice(0,10);
      entrance=gsap.timeline({defaults:{duration:.45,ease:'power3.out',clearProps:'transform,opacity'}});
      if(title)entrance.from(title,{opacity:.25,x:-10},.1);
      if(rail)entrance.from(rail,{scaleX:.2,opacity:.3,transformOrigin:'left',duration:.68},.08);
      if(rows.length)entrance.from(rows,{opacity:.2,scale:.78,rotation:-12,stagger:.035},.12);
    }
    const wind=()=>{
      watch?.kill();
      const face=document.querySelector('dialog[open] .watch-face');
      if(face && !calm())watch=gsap.from(face,{scale:.94,opacity:.55,duration:.32,ease:'power2.out',clearProps:'transform,opacity'});
    };
    const reduce=()=>{if(calm()){entrance?.progress(1);watch?.progress(1)}};
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    media.addEventListener('change',reduce);
    document.addEventListener('vx-focus',wind);
    window.addEventListener('vx-enter',enter);
    return ()=>{
      media.removeEventListener('change',reduce);
      window.removeEventListener('vx-enter',enter);
      document.removeEventListener('vx-focus',wind);
      entrance?.kill();watch?.kill();
    };
  },[]);
  return <PageSweep/>;
}
