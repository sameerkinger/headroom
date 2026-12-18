/* ---------- Trends with All teams picked ---------- */
/* Sprints of different teams that start on the same day are one program sprint. For the last six of them: points
   committed, done, added and left open, added up across teams; say/do and spillover by points; lead time over every
   team's finished stories; and each team's velocity side by side. Nothing is stored. */
function programSprints(){
 /* sprints that start within three days of each other are one program sprint (teams on an offset day, a Monday holiday);
    each team counts once per program sprint */
 const items=[];liveTeams().forEach(T=>(T.sprints||[]).forEach(sp=>{if((sp.stories||[]).length&&sp.start)items.push({T,sp});}));
 items.sort((a,b)=>a.sp.start<b.sp.start?-1:a.sp.start>b.sp.start?1:0);const groups=[],day=x=>Date.parse(x+"T00:00:00Z")/864e5;
 items.forEach(it=>{const g=groups.find(g=>Math.abs(day(it.sp.start)-day(g.start))<=3&&!g.items.some(x=>x.T===it.T));if(g)g.items.push(it);else groups.push({start:it.sp.start,items:[it]});});
 return groups.slice(-6).map(g=>{let c=0,d=0,all=0,add=0,un=0,rem=0,cap=0,capOn=false,spillPts=0,sdC=0,sdD=0,fin=true,lead=[];
  const per=g.items.map(({T,sp})=>withTeam(T,()=>{const st=sprintStatus(sp),f=st==="finished",cc=committedPts(sp),dd=donePts(sp),sc=scope(sp),sp2=spill(sp),v=sayDo(sp);
   c+=cc;d+=dd;all+=sum(liveStories(sp),s=>s.points);add+=sc.aPts||0;un+=sc.unPts||0;rem+=sc.remPts||0;if(!T.noCap){cap+=sum(S.team.filter(m=>!m.archived||(sp.stories||[]).some(s=>s.pid===m.id)),m=>capPts(sp,m));capOn=true;}
   if(f){spillPts+=sp2?sp2.pts:0;if(v!=null&&cc){sdC+=cc;sdD+=v*cc;}}else fin=false;if(st!=="upcoming")lead=lead.concat(leadOf(sp).map(x=>({k:T.id+"|"+x.s.id,d:x.d})));return {T,sp,done:dd,committed:cc,fin:f};}));
  const name=[...new Set(g.items.map(x=>x.sp.name))].join(" / ");
  return {start:g.start,name,per,c,d,all,add,un,rem,cap,capOn,spill:spillPts,sd:fin&&sdC?sdD/sdC:null,spRate:fin&&all?spillPts/all:null,fin,lead};});}
function viewCombinedTrends(){const G=programSprints();let h=banner();
 if(!G.length)return h+`<div class="card empty"><h2>No sprint data yet</h2><p>Trends appear once teams have stories imported.</p></div>`;
 const fin=G.filter(g=>g.fin),avg=(a,f)=>a.length?sum(a,f)/a.length:null,vAvg=avg(fin,g=>g.d),vs=fin.map(g=>g.d),sd=vs.length>1?Math.sqrt(sum(vs,x=>(x-vAvg)**2)/(vs.length-1)):null;
 const sdW=(()=>{let c=0,d=0;fin.forEach(g=>{if(g.sd!=null){c+=g.c;d+=g.sd*g.c;}});return c?d/c:null;})(),spW=(()=>{const a=sum(fin,g=>g.all);return a?sum(fin,g=>g.spill)/a:null;})(),
  scW=(()=>{const c=sum(G,g=>g.c);return c?sum(G,g=>g.add)/c:null;})(),seen=new Set(),pool=G.filter(g=>g.lead.length).slice(-3).flatMap(g=>g.lead).filter(x=>!seen.has(x.k)&&seen.add(x.k)).map(x=>x.d),med=quant(pool,0.5),p85=quant(pool,0.85),teams=liveTeams();
 const tile=(l,val,sub,tone)=>`<div class="metric ${tone?"t-"+tone:""}"><div class="l">${l}</div><div class="v">${val}</div><div class="s">${sub}</div></div>`,days=v=>v==null?"–":Math.round(v)+" days";
 h+=`<div class="card"><div class="row" style="justify-content:space-between;align-items:baseline"><h2 style="margin:0">Trends, all teams</h2><span class="muted small-t">${teams.length} teams · last ${G.length} program sprint${G.length===1?"":"s"} (${fin.length} finished)</span></div>
  <p class="muted small-t" style="margin:6px 0 0">Team sprints that start within three days of each other count as one program sprint. Points are added up across teams; percentages are weighted by points. Pick a team for its People, Where work comes from and Taken out pages.</p></div>
 <div class="grid metrics k4">
  ${tile("Velocity",vAvg==null?"–":fmt(Math.round(vAvg))+" pts",sd==null?"points done per program sprint":"± "+fmt(Math.round(sd))+" between sprints")}
  ${tile("Say/do",pctTxt(sdW),"committed points that got done",tSayDo(sdW))}
  ${tile("Spillover rate",pctTxt(spW),"planned points left open at sprint end",tSpill(spW))}
  ${tile("Scope added",pctTxt(scW),"of commitment, added mid-sprint",scW!=null&&scW>0.1?"warn":"")}
  ${tile("Unapproved additions",fmt(Math.round(avg(G,g=>g.un)||0))+" pts","per sprint, no approval recorded",avg(G,g=>g.un)>0?"bad":"")}
  ${tile("Lead time, median",days(med),pool.length?pool.length+" stories, last "+Math.min(3,G.length)+" sprints":"needs the Created column","")}
  ${tile("85% of stories within",days(p85),"the lead time to promise from","")}
  ${tile("Teams",String(teams.length),teams.filter(T=>T.noCap).length?teams.filter(T=>T.noCap).length+" with capacity planning off":"all with capacity planning on","")}</div>`;
 const labels=G.map(g=>g.name.length>14?niceDate(g.start):g.name);
 h+=`<div class="grid two"><div class="card"><h2>Committed vs. done, all teams</h2>${barChart([{name:"Capacity",vals:G.map(g=>g.capOn?g.cap:0),color:"var(--line)"},{name:"Committed",vals:G.map(g=>g.c),color:"var(--pri)"},{name:"Done",vals:G.map(g=>g.d),color:"var(--ok-fill)"}],labels,{label:"Committed and done points, all teams, per program sprint"})}
  <p class="muted small-t" style="margin-bottom:0">Capacity counts teams with capacity planning on.</p></div>
  <div class="card"><h2>Velocity by team</h2>${lineChart(teams.map((T,i)=>({name:T.name,pts:G.map(g=>{const x=g.per.find(p=>p.T===T);return x&&x.fin?x.done:null;}),color:["var(--pri)","var(--sec)","var(--ok-fill)","var(--bad-fill)","var(--warn)","var(--ok)","var(--bad)","var(--ink)"][i%8]})),labels,{max:Math.max(1,...G.flatMap(g=>g.per.filter(p=>p.fin).map(p=>p.done))),label:"Points done per finished sprint, by team"})}</div></div>`;
 h+=`<div class="grid two"><div class="card"><h2>Predictability, all teams</h2>${lineChart([{name:"Say/do %",pts:G.map(g=>g.sd==null?null:Math.round(g.sd*100)),color:"var(--pri)"},{name:"Spillover %",pts:G.map(g=>g.spRate==null?null:Math.round(g.spRate*100)),color:"var(--bad-fill)"},{name:"Scope added %",pts:G.map(g=>g.c?Math.round(g.add/g.c*100):null),color:"var(--sec)"}],labels,{max:100,label:"Say/do, spillover and scope added, all teams"})}</div>
  <div class="card"><h2>Lead time, all teams</h2><p class="small-t muted" style="margin-top:0">Median days · 85% of stories within</p>${hbars(G.map((g,i)=>({label:labels[i],v:quant(g.lead.map(x=>x.d),0.5),txt:g.lead.length?Math.round(quant(g.lead.map(x=>x.d),0.5))+" · "+Math.round(quant(g.lead.map(x=>x.d),0.85))+" days":"–",tone:""})),{max:Math.max(1,...G.map(g=>quant(g.lead.map(x=>x.d),0.85)||0)),label:"Lead time per program sprint, in calendar days"})}
  <p class="muted small-t" style="margin-bottom:0">Created to done (or to Released on), every team's finished stories together.</p></div></div>`;
 h+=`<div class="card"><h2>Per program sprint</h2><div class="scroll"><table><thead><tr><th scope="col">Sprint</th><th scope="col">Starts</th><th scope="col">Committed</th><th scope="col">Added</th><th scope="col">Removed</th><th scope="col">Done</th>${teams.map(T=>`<th scope="col">${esc(T.name)} done</th>`).join("")}<th scope="col">Say/do</th><th scope="col">Spillover</th></tr></thead><tbody>
  ${G.slice().reverse().map(g=>`<tr><td>${esc(g.name)}${g.fin?"":' <span class="muted small-t">running</span>'}${g.per.length<teams.length?`<div class="muted small-t">${g.per.length} of ${teams.length} teams</div>`:""}</td><td>${niceDate(g.start)}</td><td>${fmt(g.c)}</td><td>${fmt(g.add)}${g.un?` <span class="small-t" style="color:var(--bad)">(${fmt(g.un)} no approval)</span>`:""}</td><td>${fmt(g.rem)}</td><td><b>${fmt(g.d)}</b></td>
   ${teams.map(T=>{const x=g.per.find(p=>p.T===T);return `<td>${x?fmt(x.done):"–"}</td>`;}).join("")}<td>${pctTxt(g.sd)}</td><td>${g.spRate==null?"–":pctTxt(g.spRate)}</td></tr>`).join("")}</tbody></table></div></div>`;
 return h;}
