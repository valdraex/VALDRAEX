// Calendar arithmetic uses day keys. Explicit offsets keep the host timezone out of scheduling.
const DAY_MS = 86400000;
export const shiftDate = (date,delta) => new Date(Date.parse(date+'T12:00Z')+delta*DAY_MS).toISOString().slice(0,10);
export const mondayOf = date => shiftDate(date,-((new Date(date+'T12:00Z').getUTCDay()+6)%7));
export const dateRange = (date,n) => Array.from({length:n},(_,i)=>shiftDate(date,i));
export const themeColors = {
  'Aurora':['#e8e1f4','#fbf9ff','#d3cfe4','#171438','#4d4866','#251d57'],
  'Afterglow':['#12112b','#25233d','#41405a','#f8f7ff','#c6c3da','#e4e1ff'],
  'Obsidian':['#0C0E12','#17191F','#282B33','#F5F5F5','#9296A0','#E4A15E'],
  'Amber Noir':['#100E0C','#1F1A17','#382E25','#FFF6EA','#BBAA98','#FFB358'],
  'Midnight Blue':['#090F1D','#131E32','#253651','#EDF5FF','#9BB1CC','#86B6FF'],
  'Forest':['#0A1311','#13211C','#263D34','#EAFFF4','#A0B9AC','#89D9AE'],
  'Crimson':['#150D12','#24171F','#412834','#FFF2F5','#C7A7B5','#FF8195'],
  'Arctic':['#E8EFF6','#FAFCFF','#CED9E6','#142135','#485E78','#2259AC'],
  'Warm Paper':['#F2EBDF','#FFFCF5','#E2D8CA','#36291D','#726350','#974916'],
  'Minimal Monochrome':['#101010','#1C1C1C','#343434','#FAFAFA','#A4A4A4','#ECECEC'],
  'Grand Line':['#06141F','#0E2432','#254457','#FFF4DC','#9EBAC9','#F3C675']
};
export const setupFields={goals:'Annual goals',obstacles:'Current obstacles',schedule:'Daily schedule',rules:'Trading rules',college:'Academic commitments',habits:'Habits, one per line',sleep:'Sleep target in hours',fitness:'Movement target in minutes'};
export function parseSetup(raw){
  const c=JSON.parse(raw);
  if(c?.version!==1||!Object.hasOwn(themeColors,c.theme)||typeof c.theme!=='string'||
    Object.keys(c).some(k=>!['version','theme',...Object.keys(setupFields)].includes(k))||
    Object.keys(setupFields).some(k=>typeof c[k]!=='string'||c[k].length>3000)||
    !(+c.sleep>0&&+c.sleep<=24&&+c.fitness>0&&+c.fitness<=1440)||
    c.habits.split('\n').length>20)throw Error('Invalid setup. Use the exported template, up to 20 habits and valid sleep and movement targets.');
  return c;
}
export function parseSlot(input,monday){
  let title=input.trim().replace(/\.$/,'');
  const day=/\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\b/i.exec(title);
  const hour=/\b(1[0-2]|[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i.exec(title);
  const date=day?shiftDate(monday,'mon tue wed thu fri sat sun'.split(' ').indexOf(day[1].slice(0,3).toLowerCase())):null;
  const time=hour?String(+hour[1]%12+(hour[3].toLowerCase()==='pm'?12:0)).padStart(2,'0')+':'+(hour[2]||'00'):null;
  if(day)title=title.replace(day[0],'');
  if(hour)title=title.replace(hour[0],'');
  return {title:title.replace(/\s+/g,' ').trim(),date,time};
}
export function occursOn(b,k){
  return !b.deleted&&k>=b.date&&(!b.until||k<=b.until)&&(k===b.date||b.repeat==='Daily'||
    (b.repeat==='Weekly'&&(Date.parse(k)-Date.parse(b.date))%(7*DAY_MS)===0)||
    (b.repeat==='Weekdays'&&![0,6].includes(new Date(k+'T12:00Z').getUTCDay())));
}
export function slotState(b,k,now,mark){
  const start=Date.parse(k+'T'+b.time+':00+05:30');
  const end=start+60000*Number(b.duration),lock=end+60000*Number(b.grace);
  const state=mark==='Excused'||mark==='Done'?mark:now>=lock?'Missed':now>=end?'Grace':now<start?'Upcoming':'Active';
  return {start,end,lock,state};
}
export function executionScore(tasks){
  let total=0,earned=0,count=0,done=0;
  for(const t of tasks){
    if(['Excused','N/A'].includes(t.state))continue;
    const weight=Number(t.weight??1);
    total+=weight;count++;
    if(['Done','onTime','late'].includes(t.state)){earned+=weight;done++}
  }
  return {total,earned,count,done,value:total?100*earned/total:null};
}
export function finalizedAverage(rows){
  const seen=rows.filter(r=>r.final&&r.value!=null);
  return seen.length?seen.reduce((sum,r)=>sum+r.value,0)/seen.length:null;
}
export const scoreTone = n => n==null?'neutral':n<40?'low':n<70?'fair':n<90?'good':'high';

