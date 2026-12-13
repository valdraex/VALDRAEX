// Rebuild both embossed icon sheets with node scripts/haki/insignia.cjs.
// Reuses the original Higgsfield vector primitives and secondary emblems.
const sharp=require(require.resolve("sharp",{paths:[require.resolve('next')]}))
const palette={
  gold:['fffce6','ffd982','b76825','fff4be','d28c35'],
  red:['ffaf83','f85540','b7152a','6c0c21','fe7760'],
  steel:['fffdf2','e0e6f2','7c929e','f7f9ff','859ba8'],
  blue:['c7fffa','53ddcb','15847c','0b4446','54cdb4'],
  paper:['fffceb','ffedc3','e1bb80','ffecb6','bf9259'],
  leather:['f68858','a02923','5b111b','92212d','3b131d'],
  dark:['465366','273345','0d1725','1a2434','080b17']
}
const paint=f=>palette[f]?`url(#${f})`:f
const el=(tag,attrs,f='gold',c='#271427',w=3)=>`<${tag} ${attrs} fill="${paint(f)}" stroke="${paint(c)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`
const path=(d,...a)=>el('path',`d="${d}"`,...a),line=(d,c='#422633',w=3)=>path(d,'none',c,w)
const rect=(x,y,w,h,r,...a)=>el('rect',`x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"`,...a)
const ball=(x,y,r,...a)=>el('circle',`cx="${x}" cy="${y}" r="${r}"`,...a)
const oval=(x,y,r,s,...a)=>el('ellipse',`cx="${x}" cy="${y}" rx="${r}" ry="${s}"`,...a)
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const tilt=(n,s)=>`<g transform="rotate(${n} 50 50)">${s}</g>`
const tick=line('M33 49L45 62 70 34','#113439',12)+line('M33 47L45 60 70 32','#16c99f',7)
const fire=path('M55 6Q60 30 78 40L79 27Q105 79 54 94Q4 91 13 43L27 49Q48 37 55 6Z','red')+path('M55 40Q55 59 68 63Q78 85 52 92Q28 86 32 64L41 69Z','gold','#ac2a14')
const trophy=line('M24 22H8Q8 54 36 52M75 22H92Q92 54 64 52','gold',8)+rect(43,50,14,31,4)+path('M21 13H79Q76 64 50 65Q22 61 21 13Z')+rect(18,9,64,11,5)+rect(26,77,49,14,4,'leather')+rect(33,72,34,9,4)+path('M50 23L55 32L65 34L57 41L59 51L50 45L41 51L43 41L35 34L45 32Z','red','#8a3513',1)
const barbell=tilt(-28,rect(9,44,82,12,4,'steel')+rep(2,i=>tilt(180*i,rect(12,26,12,48,5,'steel')+rect(22,17,14,66,5,'gold')+rect(5,38,7,24,3,'red'))))
const ship=rect(46,10,7,64,2)+path('M51 7L86 13L51 24Z','red')+path('M42 21L10 58L42 56ZM57 27Q89 42 85 61L57 57Z','paper')+path('M6 62Q53 78 94 62L73 87H25Z','leather','gold')+rep(3,i=>ball(31+i*19,77,4))+line('M9 93Q29 85 49 92T91 91','#54bfc5',5)
const star=path('M50 5L63 32L93 36L71 58L77 88L50 74L23 88L29 58L7 36L37 32Z')
const pages=path('M5 21Q31 10 50 23Q72 8 95 20V87Q72 79 50 92Q34 80 5 86Z','leather')+path('M9 12Q34 8 50 20Q66 8 91 12V75Q66 70 50 83Q34 70 9 75Z','paper')+line('M50 20V80M17 28L39 33M17 42L39 47M60 60L82 56','#7a412a')+path('M63 15L76 11V49L70 42L63 50Z','red')
const clock=ball(50,50,43)+ball(50,50,34,'paper')+rep(12,i=>tilt(i*30,line('M50 21v4','#704327',3)))+line('M50 29V51L65 60','dark',7)+ball(50,50,6,'red')
const pen=tilt(40,rect(38,7,24,57,8,'blue')+rect(35,51,30,10,2)+path('M38 62L30 74L50 99L70 74L62 62Z')+line('M50 75V93','dark',4)+ball(50,75,3,'dark')+rect(37,7,26,9,3))
const sliders=rep(3,i=>{let y=21+29*i;return rect(9,y-5,82,10,4,'steel')+ball(i===1?67:31,y,13,'gold')})
const flag=tilt(-12,rect(19,6,8,88,3)+path('M26 14Q43 3 70 16L93 15L82 37L91 61Q78 65 60 56Q46 50 26 57Z','red')+`<g transform="translate(30,10) scale(.49)">${star}</g>`)
const sand=path('M22 15Q23 39 43 49Q23 64 22 84H78Q78 64 57 49Q78 39 78 15Z','steel')+path('M31 28L50 49L69 28ZM28 81L50 60L72 81Z','gold','#af680c',2)+rect(11,7,78,13,5)+rect(11,80,78,13,5)
const rim='#f6cd7c',ink='#221820',shine='#fff4ce'
const place=(x,y,s,v)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+v+'</g>'
const flare=(x,y,s)=>place(x,y,s,path('M0 -15L3 -3L14 0L3 3L0 15L-3 3L-14 0L-3 -3Z',shine,'none'))
const dials=ball(50,50,43,'gold',ink,2)+ball(50,50,37,'dark','#643b21',2)+ball(50,50,33,'none',rim,1.5)
const compass=dials+rep(16,i=>tilt(22.5*i,path('M48 19L50 '+(i%4?25:34)+'L52 19Z',rim,'none')))+
  tilt(35,path('M50 6L63 50L50 94L37 50Z','paper',ink,3)+path('M50 7V50L37 50Z','red',rim,2)+path('M50 7V50H63Z','#9b1620',rim,2)+path('M50 94V50H63Z','#8d6d4f','none'))+
  ball(50,50,8,'gold',ink,2)+ball(50,50,3,'dark','none')+flare(20,21,.85)
const quill=path('M18 87Q20 29 94 5L87 30L73 39L84 36Q71 70 41 71L32 70Z','paper',ink,3)+
  path('M28 76L89 11L83 31L64 41L77 40L62 54L48 55L56 59Z','gold','none')+
  line('M5 96Q43 52 82 19',ink,6)+line('M5 95Q43 51 82 18',shine,3)
const log=tilt(-7,rect(13,9,62,81,7,'gold',ink,3)+rect(18,14,52,69,4,'dark',ink,2)+
  rect(26,7,37,10,3,'gold',ink,2)+rep(3,i=>place(24,25+18*i,1,line('M0 4L4 8L12 0',shine,4)+line('M19 5h14',rim,3))))+
  place(22,17,.80,path('M18 87Q20 29 94 5L87 30L73 39L84 36Q71 70 41 71L32 70Z','red',rim,2.5)+line('M11 96Q39 54 83 16',shine,4))
const candles=rep(3,i=>{
  const x=20+30*i,y=[46,31,19][i]
  return line('M'+x+' '+(y-13)+'v62',shine,4)+rect(x-9,y,18,37,3,['blue','red','gold'][i],rim,2.5)+line('M'+(x-5)+' '+(y+4)+'v25',shine,2)
})
const ledger=rect(8,20,84,72,10,'gold',ink,2)+rect(12,17,76,68,7,'dark',rim,3)+
  path('M12 37V24Q12 17 19 17H81Q88 17 88 24V37Z','red',rim,2)+
  rep(2,i=>rect(26+39*i,7,9,21,4,'gold',ink,2))+
  rep(6,i=>rect(23+i%3*21,46+Math.floor(i/3)*18,11,10,2,i===4?'red':'paper','none'))+flare(49,68,.87)
const summit=path('M5 82L30 36L43 54L61 27L96 82Z','dark',rim,4)+path('M25 80L61 27L95 82H76L65 61L57 66L51 57Z','gold','none')+
  path('M5 82L30 36L44 57L33 53L29 60L26 55Z','paper','none')+line('M60 32V5',shine,4)+path('M62 6Q77 2 95 9L87 15L92 25Q79 18 62 23Z','red',rim,2)+flare(21,22,.92)
const graph=rep(3,i=>rect(12+i*28,61-i*14,18,27+i*14,3,i===1?'blue':'gold',rim,2))+
  line('M9 48L34 23L50 31L84 8M61 8H84V26',shine,6)
const journal=tilt(-9,rect(13,10,62,79,7,'leather',rim,3)+rect(14,73,60,13,4,'paper',ink,2)+line('M26 13V70M33 23H65',rim,3))+place(13,3,.88,quill)
const wheel=rep(8,i=>tilt(45*i,rect(45,4,10,40,4,'gold',ink,2)+ball(50,9,5,'gold',ink,2)))+
  ball(50,50,31,'none',ink,15)+ball(50,50,31,'none','gold',10)+ball(50,50,13,'gold',ink,2)+ball(50,50,7,'red',ink,2)
const bell=tilt(12,ball(50,15,9,'dark',rim,5)+ball(50,81,11,'red',rim,2)+path('M11 73Q26 61 25 43C25 7 75 7 75 43Q74 61 89 73Z','gold',rim,3)+
  path('M26 64H74L79 72H20Z','leather',ink,2)+rect(10,71,80,9,4,'gold',ink,2)+line('M35 46Q34 32 46 27',shine,5))+flare(17,26,.8)
const landscape=tilt(-8,rect(10,18,78,65,7,'dark',rim,5)+ball(62,39,10,'gold','none')+path('M13 72L35 40L54 61L69 51L86 72Z','blue',rim,2)+path('M23 55L35 40L49 56L34 51Z','paper','none'))+flare(82,16,.85)
const anchor=line('M50 30V87M23 39H77M14 60Q17 80 50 88Q85 78 86 60','gold',10)+ball(50,19,12,'dark','gold',7)+path('M6 49L5 75L26 61ZM94 49L95 75L74 61ZM42 85L50 96L59 85Z','paper',rim,2)+line('M36 47L62 61M36 59L62 73','#da4126',5)
const cap=path('M21 42V70Q50 91 80 70V42Z','dark',rim,4)+path('M4 36L50 13L96 36L50 59Z','dark',rim,4)+line('M50 35L84 49V76',shine,4)+ball(50,35,6,'gold','none')+path('M78 84L84 62L91 84Z','red',rim,2)
const sun=rep(12,i=>tilt(i*30,path('M45 19L50 3L55 19Z','gold','none')))+ball(50,50,25,'gold',rim,3)+line('M34 47Q35 37 45 34',shine,4)
const horizon=(fill)=>rep(9,i=>tilt(i*20-80,path('M47 20L50 4L53 20Z','gold','none')))+
  path('M21 58A29 29 0 0 1 79 58Z',fill,rim,3)+line('M7 59H93',shine,5)+line('M13 72Q24 67 39 72T65 72T87 72M25 84Q38 81 49 85T75 84','#6fd6d1',5)
const moon=path('M60 8C-13 2 -7 96 55 91Q84 88 95 54C59 82 17 35 60 8Z','steel',rim,3)+flare(69,31,1.24)+flare(87,13,.55)
const target=dials+ball(50,50,22,'red',rim,4)+ball(50,50,10,'gold',ink,2)+line('M49 51L86 14',ink,9)+line('M49 51L86 14',shine,5)+path('M67 32V18L83 3V17H97L82 32Z','blue',rim,2)
const week=ledger+ball(69,68,26,'blue',rim,3)+place(34,34,.7,tick)
const month=ledger+rect(18,43,63,36,4,'dark','none')+line('M25 60H75',rim,5)+rep(2,i=>rect(21+i*47,50,11,20,4,'gold','none'))
const seal=ball(50,50,42,'dark',rim,5)+ball(50,50,35,'blue',ink,3)+line('M28 50L43 65L73 33',shine,9)+flare(79,20,.73)
const lock=line('M29 46V32C29 3 71 3 71 32V46','gold',10)+rect(15,40,70,48,10,'leather',rim,4)+ball(50,60,8,'paper','none')+path('M46 61L43 76H57L54 61Z','paper','none')
const sets={
 relics:[compass,log,candles,ledger,graph,journal,barbell,summit,ship,bell,wheel,landscape,fire,trophy,seal,anchor],
 emblems:[horizon('gold'),cap,sun,horizon('red'),target,lock,pages,moon,clock,pen,week,month,sliders,flag,star,sand]
}
const defs=Object.entries(palette).map(([id,colors])=>'<linearGradient id="'+id+'" x2="45%" y2="100%">'+colors.map((c,i)=>'<stop offset="'+i/4+'" stop-color="#'+c+'"/>').join('')+'</linearGradient>').join('')
for(const [name,icons] of Object.entries(sets)){
 const grid=icons.map((v,i)=>place(i%4*100,Math.floor(i/4)*100,1,v)).join('')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 400 400"><defs>'+defs+'</defs>'+grid+'</svg>'
 sharp(Buffer.from(svg)).resize(512).webp({quality:96,alphaQuality:100,effort:6}).toFile('public/os/'+name+'.webp')
}
