// Rendered in Higgsfield with Sharp. Original procedural artwork.
const sharp=require(require.resolve("sharp",{paths:[__dirname,"/usr/local/lib/node_modules/sharp-cli"]}));

// Impact sheet. Same paths across frames, with a travelling head and trailing embers.
const W=448,H=168,count=16
let seed=33,random=()=>((seed=seed*16807%2147483647)/2147483647),repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
let bolts=Array.from({length:9},(_,j)=>Array.from({length:13},(_,k)=>[k/12,(random()-.5)*27]))
let sparks=Array.from({length:54},()=>[random()*6.28,random(),random()])
function frame(i){
 let t=(i+1)/count,op=Math.min(1,(1-t)*2.3),s=1-(1-t)**4
 const arcs=bolts.map((pts,j)=>{
  let dir=j%2?-1:1,y=(j%4<2?-1:1)*(j<4?35:57),ext=j<4?204:103
  let head=Math.min(1,s*(j<4?1.6:1.1)),tail=Math.max(0,t*1.35-.34)
  let points=pts.map(([v,d],k)=>{let x=v*(head-tail)+tail;return [dir*(x*ext),y*(j<4?Math.sin(x*2.85):x)+d*Math.sin(x*3.14)+Math.sin(k*4+i*.5)*3]})
  const outline=points.map(([x,y],n)=>[x,y+(1-n/12)*((n%3===0?9:4)*(1-t))]).reverse()
  const path=`M${points.join(' ')} ${outline.join(' ')}Z`
  return `<path d="${path}" fill="#ff1b38" stroke="#ff0033" opacity=".2" stroke-width="10"/><path d="${path}" fill="#12020b" stroke="#ff1230" stroke-width="3.8"/><path d="${path}" fill="#12030a" stroke="#ffabb1" stroke-width="1"/><path d="M${points.slice(3,10).join(' ')}" stroke="#ffeff0" stroke-width="1.6" fill="none"/>`
 }).join('')
 return `<g transform="translate(${W*(i%4)+W/2},${H*Math.floor(i/4)+H/2})" opacity="${op}" stroke-linejoin="bevel"><ellipse rx="${s*203}" ry="${s*70}" fill="url(#a)"/>${arcs}
 ${sparks.map(([a,b,c])=>`<path transform="scale(1 .38) rotate(${a*57.3}) translate(${s*(50+b*145)} 0)" fill="${c>.5?'#ffe695':'#ff324b'}" d="M0 0l${c*18+3} -3 -2 4z"/>`).join('')}
 <path d="M${-200*s} ${54*s}Q0 -24 ${200*s} ${-54*s}Q0 -3 ${-200*s} ${54*s}" fill="#fff6db" opacity="${Math.max(0,1-t*2)}"/></g>`
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${W*4}" height="${H*4}"><defs><radialGradient id="a"><stop stop-color="#ffd98c" stop-opacity=".14"/><stop offset=".55" stop-color="#ef1028" stop-opacity=".41"/><stop offset="1" stop-color="#bb0013" stop-opacity="0"/></radialGradient></defs>${repeat(count,frame)}</svg>`

sharp(Buffer.from(svg)).webp({quality:95,alphaQuality:100,effort:6}).toFile('haki.webp')
