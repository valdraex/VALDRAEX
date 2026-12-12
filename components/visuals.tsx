'use client';
import {createRoot,type Root} from 'react-dom/client';
import {LineChart,Line,ResponsiveContainer,Tooltip,YAxis} from 'recharts';
import {Activity,CalendarDays,ChartNoAxesCombined,House,ListChecks,PanelLeftClose,Settings} from 'lucide-react';
import {motion,useReducedMotion} from 'motion/react';

const icons={Home:House,Protocols:ListChecks,Trading:ChartNoAxesCombined,Calendar:CalendarDays,Analytics:Activity,Settings,Collapse:PanelLeftClose};
class WorkspaceIcon extends HTMLElement{
 root?:Root;
 connectedCallback(){const Icon=icons[this.dataset.name as keyof typeof icons];if(!Icon)return;this.root=createRoot(this);this.root.render(<Icon aria-hidden size={19} strokeWidth={1.7}/>)}
 disconnectedCallback(){const root=this.root;queueMicrotask(()=>root?.unmount())}
}
function Trend({values}:{values:number[]}){const reduce=useReducedMotion();return <motion.div initial={reduce?false:{opacity:0}} animate={{opacity:1}} style={{height:110,width:'100%'}}><ResponsiveContainer width="100%" height="100%"><LineChart data={values.map((value,index)=>({value,index}))}><YAxis hide domain={['auto','auto']}/><Tooltip contentStyle={{background:'var(--panel)',border:'1px solid var(--border)',color:'var(--fg)'}} formatter={v=>[Number(v).toFixed(2),'Value']}/><Line type="linear" dataKey="value" stroke="var(--gold)" dot={false} strokeWidth={2} isAnimationActive={false}/></LineChart></ResponsiveContainer></motion.div>}
class WorkspaceTrend extends HTMLElement{
 root?:Root;
 connectedCallback(){const values=JSON.parse(this.dataset.values||'[]') as number[];this.root=createRoot(this);this.root.render(<Trend values={values}/>)}
 disconnectedCallback(){const root=this.root;queueMicrotask(()=>root?.unmount())}
}
export function registerVisuals(){
 if(!customElements.get('vx-icon'))customElements.define('vx-icon',WorkspaceIcon);
 if(!customElements.get('vx-trend'))customElements.define('vx-trend',WorkspaceTrend);
}

