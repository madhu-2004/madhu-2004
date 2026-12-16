import {writeFileSync} from 'node:fs'
const now=new Date(Date.now()+19800000), today=now.toISOString().slice(0,10), last=now.getUTCFullYear()
const history=new Map()
let repos
for(let y=2024;y<=last;y++){
  const query = `query {user(login:"madhu-2004"){repositories(privacy:PUBLIC,ownerAffiliations:[OWNER]){totalCount} contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`
  const r=await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:'Bearer '+process.env.GH_TOKEN,'Content-Type':'application/json'},body:JSON.stringify({query})})
  const {data,errors}=await r.json()
  if(errors||!data?.user)throw Error(JSON.stringify(errors))
  repos=data.user.repositories.totalCount
  for(const w of data.user.contributionsCollection.contributionCalendar.weeks)
    for(const d of w.contributionDays)if(d.date<=today&&d.date.startsWith(String(y))&&d.contributionCount)history.set(d.date,d.contributionCount)
}
function render(history,repos,last,today){
const dates=[...history.keys()].sort()
if(dates.length<14||!repos)throw Error('Incomplete calendar')
const gap=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
let run=0,best=0,end=0,peak=dates[0]
dates.forEach((d,i)=>{
  run=i&&gap(d,dates[i-1])===1?run+1:1
  if(run>best){best=run;end=i}
  if(history.get(d)>history.get(peak))peak=d
})
const streak=gap(today,dates.at(-1))<=1?run:0
const daysLabel=n=>n+(n===1?' DAY':' DAYS')
const fmt=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const years=[last-2,last-1,last].map(y=>dates.filter(d=>d.startsWith(y+'-')).map(d=>{
 const a=new Date(d)
 return [a.getUTCDay(),Math.floor((gap(d,y+'-01-01')+new Date(Date.UTC(y,0,1)).getUTCDay())/7),history.get(d)]
}))
const files={},C='#52f8ed',P='#ff599f',V='#ba98ff',W='#f7f5ff',G='#b7bcd9',B='#0b0c22',seq=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''), rect=(x,y,w,h,c,r=0,extra='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'" '+extra+'/>',line=(d,c,w=2,fill='none',more='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'" '+more+'/>',txt=(x,y,t,size=24,c=W,anchor='start',extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+c+'" text-anchor="'+anchor+'" '+extra+'>'+t+'</text>',group=(x,y,s)=>'<g transform="translate('+x+' '+y+')">'+s+'</g>',svg=(name,w,h,body,css='',label=name)=>{files[name+'.svg']='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" role="img"><title>'+label+'</title><style>text{font-family:monospace;font-weight:600}.sans{font-family:Arial,sans-serif;font-weight:bold}@media (prefers-reduced-motion:no-preference){'+css+'}</style><defs><linearGradient id="grad" x2="1" y2=".5"><stop stop-color="#0b1028"/><stop offset="1" stop-color="#1d1136"/></linearGradient><linearGradient id="neon"><stop stop-color="'+C+'"/><stop offset=".55" stop-color="'+V+'"/><stop offset="1" stop-color="'+P+'"/></linearGradient></defs>'+rect(0,0,w,h,'url(#grad)',14)+body+'</svg>'};
let body=txt(32,45,'CONTRIBUTION CALENDAR',27,W)+txt(1045,44,fmt(today).toUpperCase(),21,G,'end'),route='M129 104';
years.forEach((days,j)=>{let yr=last-2+j,start=new Date(Date.UTC(yr,0,1)).getUTCDay(),base=98+j*172;
body+=txt(28,base+61,yr,26,[C,P,V][j])+seq(12,i=>txt(130+17*Math.floor((new Date(Date.UTC(yr,i,1))-Date.UTC(yr,0,1))/604800000+start/7),base-10,'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[i],16,G));
body+=seq(53,x=>seq(7,y=>{let d=7*x+y-start,v=days.find(a=>a[0]==y&&a[1]==x)?.[2];return d<0||d> gap(j===2?today:yr+'-12-31',yr+'-01-01')?'':rect(130+x*17,base+y*17,14,14,v?(v>3?P:v>1?C:V):'#282947',3)}));
if(days.length)route+='H'+(137+days[0][1]*17);for(let [y,x] of days)route+='H'+(137+x*17)+'V'+(base+y*17+7);route+='H1040V'+(base+126)+'H115V'+(base+179)});
route+='H12V104Z';
let snake=seq(13,i=>'<g class="snake" opacity="'+(0.2+i*.065).toFixed(2)+'">'+rect(-7,-7,14,14,i==12?'#fffbd4':'#ffcb65',4)+(i==12?rect(2,-5,3,3,B)+rect(2,2,3,3,B):'')+'<animateMotion path="'+route+'" dur="28s" begin="-'+(i*.065).toFixed(3)+'s" repeatCount="indefinite" rotate="auto"/></g>');
svg('activity',1080,625,body+snake+txt(30,601,'DAILY CONTRIBUTIONS',18,G)+[V,C,P,'#ffcb65'].map((c,i)=>group(470+i*146,582,rect(0,0,18,18,c,4)+txt(29,17,['1','2-3','4+','SNAKE'][i],19,W))).join(''),'}@media(prefers-reduced-motion:reduce){.snake{display:none}','Three years of public activity')
let stats=[[repos,'PUBLIC REPOS'],[dates.length,'ACTIVE DAYS'],[daysLabel(streak),'STREAK'],[daysLabel(best),'BEST STREAK']];
svg('records',1080,252,seq(4,i=>group(i*270,0,txt(135,67,stats[i][0],44,[C,P,V,C][i],'middle')+txt(135,100,stats[i][1],20,G,'middle')+(i?line('M0 30V100','#3a3356'):'')))+line('M30 128h1020','#353158')+group(34,156,line('M15 2h44v18q0 23 -22 26Q15 43 15 20ZM15 9H3q0 22 18 22M59 9h12q0 22 -18 22M37 46v13M21 60h32','#ffcb65',4)+txt(96,24,'Busiest day',26,W,'start','class="sans"')+txt(96,57,history.get(peak)+' contributions on '+fmt(peak),21,G))+group(564,156,line('M12 0l15 23h16L58 0M25 0l10 16L45 0M35 22a22 22 0 1 1 -0.1 0',P,4)+txt(35,52,best,24,P,'middle')+txt(90,24,'Longest streak',26,W,'start','class="sans"')+txt(90,57,fmt(dates[end-best+1])+' - '+fmt(dates[end]),21,G)),'','Public profile records')

return files
}
for(const [path,body] of Object.entries(render(history,repos,last,today)))writeFileSync(path,body)

