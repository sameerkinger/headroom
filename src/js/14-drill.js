/* ---------- drill-down: from a program number (L1) to the teams behind it (L2) and the items behind one team (L3) ---------- */
/* DRILL is {k} for the team list, {k,team} for one team's items, null when the side panel is closed */
let DRILL = null;
const DRILLK = {ontrack:"Teams on track",done:"Work done",load:"Load",scope:"Scope added",saydo:"Say/do and spillover",goals:"Sprint goals",blockers:"Blockers"};
const DRILLWHAT = {
 ontrack:"Health of each team, worst first, with the reasons Headroom gives.",
 done:"Share of planned work done, against the share of the sprint gone.",
 load:"Planned work as a share of capacity after leave.",
 scope:"Work added after the sprint started, as a share of the commitment, and how much of it nobody approved.",
 saydo:"Share of committed work finished in each sprint, and the share left open at the end.",
 goals:"Sprint goals met over each team's last 6 sprints.",
 blockers:"Open blockers and dependencies, and how many are overdue."};

/* one L2 row per team: the number for this KPI, its colour, a short note, and a sort key (worst first) */
function drillRow(k,r){
 if(!r.sp)return {txt:"No sprint",tone:"",note:"",v:null,sort:-1};
 if(k==="ontrack"){const L=r.level>=0?LEVEL[r.level]:null;return {txt:L?L[0]:r.status==="finished"?"Sprint ended":"–",tone:L?["ok","warn","bad"][r.level]:"",note:r.why.find(w=>!/^early in the sprint|^No stories/.test(w))||r.why[0]||"",v:null,sort:r.level+(r.short||0)};}
 if(k==="done"){if(!r.planned)return {txt:"No stories",tone:"",note:"",v:null,sort:-1};const dn=r.done/r.planned*100,tg=timeGone(r);return {txt:Math.round(dn)+"%",tone:doneTone(r)||"ok",note:r.status==="active"?Math.round(tg)+"% of the sprint gone":"sprint "+r.status,v:dn,mark:r.status==="active"?tg:null,sort:tg-dn};}
 if(k==="load"){if(!r.planned)return {txt:"No stories",tone:"",note:"",v:null,sort:-1};if(r.noCap)return {txt:"Capacity off",tone:"",note:"capacity planning is off for this team",v:null,sort:-2};if(r.cap<=0)return {txt:"No capacity",tone:"bad",note:"nobody active or everyone away",v:100,sort:1e6};const v=r.planned/r.cap*100;return {txt:Math.round(v)+"%",tone:tLoad(v),note:r.over.length?r.over.length+(r.over.length===1?" person":" people")+" over capacity":"nobody over capacity",v,sort:v+r.over.length*10};}
 if(k==="scope"){const un=r.sc.un.length;return {txt:pctTxt(r.sc.pct),tone:un?"bad":toneHi(r.sc.pct,0.1,0.2),note:un?un+(un===1?" story":" stories")+" ("+fmt(r.sc.unPts)+" pts) without approval":r.sc.a.length?"all approved":"nothing added",v:r.sc.pct*100,sort:un*1000+r.sc.pct*100};}
 if(k==="saydo")return {txt:pctTxt(r.sayDo),tone:tSayDo(r.sayDo),note:"spillover "+pctTxt(r.spill),v:r.sayDo==null?null:r.sayDo*100,spark:sdHist(r.T,6),sort:r.sayDo==null?-1:1-r.sayDo};
 if(k==="goals"){const g=r.goals||{n:0,met:0};return {txt:g.n?g.met+" of "+g.n:"–",tone:g.n?toneLo(g.met/g.n,0.5,0.8):"",note:g.n?goalTxt(g):"no goals recorded",v:g.n?g.met/g.n*100:null,sort:g.n?1-g.met/g.n:-1};}
 if(k==="blockers"){const l=r.lateBlockers.length;return {txt:String(r.blockers||0),tone:l?"bad":r.blockers?"warn":"ok",note:l?l+" overdue":"none overdue",v:null,sort:l*100+(r.blockers||0)};}
 return {txt:"–",tone:"",note:"",v:null,sort:-1};}

/* L2: every team for one KPI, worst first. In the app each team opens its L3; in the report the names are plain text */
function drillL2(k,R){
 const rows=R.map(r=>({r,x:drillRow(k,r)})).sort((a,b)=>b.x.sort-a.x.sort);
 return `<p class="muted small-t" style="margin-top:0">${esc(DRILLWHAT[k]||"")}</p><div class="scroll"><table class="dtab"><thead><tr><th>Team</th><th>${esc(DRILLK[k])}</th><th class="bcol"></th><th>Detail</th></tr></thead><tbody>${rows.map(({r,x})=>`<tr>
  <td><button class="linkish" data-act="drill" data-k="${k}" data-team="${esc(r.T.id)}" aria-label="${esc(r.T.name+": "+DRILLK[k]+" details")}">${esc(r.T.name)}</button></td>
  <td>${x.tone?toneChip(esc(x.txt),x.tone):esc(x.txt)}${x.spark?spark(x.spark)+trend(x.spark):""}</td>
  <td class="bcol">${x.v==null?"":`<div class="bul" title="${esc(x.txt)}"><b style="width:${Math.max(0,Math.min(100,x.v))}%;background:${TONEFILL[x.tone||""]}"></b>${x.mark!=null?`<span class="mark" style="left:calc(${Math.min(100,x.mark)}% - 1px)"></span>`:""}</div>`}</td>
  <td class="small-t">${esc(x.note)}</td></tr>`).join("")}</tbody></table></div>`;}

/* people at L3: only when names are shown. With names hidden, roles and hours would still point at one person, so L3 shows totals instead */
function personLabels(){const out={};activeTeam().forEach(m=>{out[m.id]=m.name;});return out;}
/* who a story belongs to, for L3 tables shown only when names are shown */
function ownerOf(s,who){return who[s.pid]||(s.assignee?"Not on the team ("+s.assignee+")":"Not assigned");}

/* L3: the items behind one team's number. Runs inside withTeam, so the team's own data and privacy apply */
function drillL3(k,T,r){return withTeam(T,()=>{
 const sp=r.sp,NM=S.settings.privacy.names,who=personLabels(),t=today();
 if(!sp)return `<p class="muted">This team has no sprint yet.</p>`;
 const st=s=>esc(hideNames(s.title)),id=s=>`<b>${esc(s.id)}</b>`,more=(n,shown)=>n>shown?`<p class="muted small-t">${n-shown} more not shown. Open the team for the full list.</p>`:"";
 let h=`<p class="small-t muted" style="margin-top:0">${esc(sp.name)} · ${r.status==="active"?"day "+r.day+" of "+r.wd.length:esc(r.status)}${r.age>0?" · story data "+r.age+" working day"+(r.age===1?"":"s")+" old":""}</p>`;
 if(k==="ontrack"){const L=r.level>=0?LEVEL[r.level]:null;
  h+=`<p>${L?toneChip(L[0],["ok","warn","bad"][r.level]):""}</p>${r.why.length?`<ul class="why">${r.why.map(w=>`<li>${esc(w)}</li>`).join("")}</ul>`:`<p class="muted">Nothing is off.</p>`}`;
  const asks=leadSummary([r]).all;if(asks.length)h+=`<h3>What would help</h3><ol class="asks">${asks.map(a=>`<li><span class="dot ${a.tone}"></span>${a.txt}</li>`).join("")}</ol>`;
  h+=`<h3>The numbers</h3><table class="dtab"><tbody><tr><td>Planned against capacity</td><td>${fmt(r.planned)} of ${fmt(r.cap)} pts${r.cap?" ("+Math.round(r.planned/r.cap*100)+"%)":""}</td></tr><tr><td>Done</td><td>${fmt(r.done)} pts${r.planned?" ("+Math.round(r.done/r.planned*100)+"%)":""}</td></tr><tr><td>May not finish</td><td>${r.short==null?"–":r.early?"too early to tell":pctTxt(r.short)}</td></tr><tr><td>Blockers</td><td>${r.blockers} open, ${r.lateBlockers.length} overdue</td></tr><tr><td>Say/do, last 3 sprints</td><td>${pctTxt(r.sayDo)}</td></tr></tbody></table>`;}
 if(k==="done"){const live=liveStories(sp),open=live.filter(s=>!doneBy(s,sp)).sort((a,b)=>(b.points||0)-(a.points||0)),age=s=>stateAge(s,sp,t);
  h+=`<p>${fmt(r.done)} of ${fmt(r.planned)} pts done${r.status==="active"?", with "+Math.round(timeGone(r))+"% of the sprint gone":""}. ${open.length} open ${open.length===1?"story":"stories"}, ${fmt(sum(open,s=>s.points))} pts.</p>`;
  const byState={};open.forEach(s=>{const n=s.state||"No state";byState[n]=(byState[n]||0)+(s.points||0);});
  if(open.length)h+=`<h3>Open work by state</h3>${hbars(Object.entries(byState).sort((a,b)=>b[1]-a[1]).map(([n,p])=>({label:n,v:p,txt:fmt(p)+" pts",tone:""})),{max:Math.max(...Object.values(byState)),label:"Open points by state"})}`;
  if(open.length)h+=`<h3>Open stories, biggest first</h3><div class="scroll"><table class="dtab"><thead><tr><th>Story</th><th>State</th><th>Points</th>${NM?"<th>Owner</th>":""}<th>Days in this state</th></tr></thead><tbody>${open.slice(0,40).map(s=>{const a=age(s);return `<tr><td>${id(s)} ${st(s)}${isBlocked(s)?" "+toneChip("Blocked","bad"):""}</td><td>${esc(s.state||"–")}</td><td>${fmt(s.points)}</td>${NM?`<td>${esc(ownerOf(s,who))}</td>`:""}<td ${a>=S.settings.staleDays?'style="color:var(--bad)"':""}>${a===0?"less than a day":a+" working day"+(a===1?"":"s")}</td></tr>`;}).join("")}</tbody></table></div>${more(open.length,40)}`;}
 if(k==="load"&&r.noCap)h+=`<p>${esc(r.T.name)}'s capacity planning is off, so Headroom doesn't judge its load. ${fmt(r.planned)} pts are planned this sprint. Turn it on under Team and leave.</p>`;
 else if(k==="load"){const now=r.status==="active"?t:null,team=activeTeam(),ids=new Set(team.map(m=>m.id));
  const rows=team.map(m=>{const ss=personStories(sp,m.id),allP=sum(ss,s=>s.points),openP=sum(ss.filter(s=>stState(s)==="open"),s=>s.points),cap=capPts(sp,m),left=now?capPts(sp,m,now):null,pc=cap>0?allP/cap*100:(allP>0?Infinity:0);
   return {m,allP,openP,cap,left,pc,overNow:now?openWork(sp,m)-left>0.5:allP-cap>0.5,hrs:capHours(sp,m)};}).sort((a,b)=>b.pc-a.pc);
  const elsewhere=sum(liveStories(sp).filter(s=>!ids.has(s.pid)),s=>s.points);
  h+=`<p>${fmt(r.planned)} pts planned against ${fmt(r.cap)} pts of capacity for the sprint (${fmt(Math.round(r.capH))} focus hours after leave). ${r.over.length?r.over.length+(r.over.length===1?" person has":" people have")+" more open work than "+(now?"time left":"capacity")+".":"Nobody has more work than time."}${elsewhere?" "+fmt(elsewhere)+" pts belong to nobody on the team (not assigned, or someone who isn't a member).":""}</p>`;
  if(!NM){const R2=RL(),b=[["Over capacity",x=>x.pc!==Infinity&&Math.round(x.pc)>R2.loadBad,"bad"],["Close to capacity",x=>x.pc!==Infinity&&Math.round(x.pc)>R2.loadWarn&&Math.round(x.pc)<=R2.loadBad,"warn"],["Room to spare",x=>Math.round(x.pc)<=R2.loadWarn,"ok"],["Work but no capacity",x=>x.pc===Infinity,"bad"]].map(([l,f,tn])=>({label:l,v:rows.filter(f).length,txt:rows.filter(f).length+(rows.filter(f).length===1?" person":" people"),tone:tn})).filter(x=>x.v);
   h+=`<h3>How the load is spread</h3>${hbars(b,{max:Math.max(1,rows.length),label:"People by load"})}<p class="muted small-t">Names are hidden, so this shows how many people sit in each band rather than each person. Turn names on in Settings → What leadership sees to see who.</p>`;}
  else h+=`<h3>Planned work against each person's capacity for the sprint</h3>${hbars(rows.map(x=>({label:who[x.m.id],v:x.pc===Infinity?100:x.pc,txt:x.pc===Infinity?"no capacity":Math.round(x.pc)+"%",tone:x.pc===Infinity?"bad":tLoad(x.pc)})),{max:Math.max(100,...rows.map(x=>x.pc===Infinity?100:x.pc)),mark:100,markLabel:"Capacity (100%)",label:"Load per person"})}
   <div class="scroll"><table class="dtab"><thead><tr><th>Person</th><th>Planned</th><th>Capacity</th>${now?"<th>Open now</th><th>Capacity left</th>":""}<th>Focus hours</th><th></th></tr></thead><tbody>${rows.map(x=>`<tr><td>${esc(who[x.m.id])}</td><td>${fmt(x.allP)} pts</td><td>${fmt(x.cap)} pts</td>${now?`<td>${fmt(x.openP)} pts</td><td>${fmt(x.left)} pts</td>`:""}<td>${fmt(Math.round(x.hrs))}</td><td>${x.overNow?toneChip(now?"More work than time left":"Over capacity","bad"):""}</td></tr>`).join("")}${elsewhere?`<tr><td class="muted">Not assigned, or not on the team</td><td>${fmt(elsewhere)} pts</td><td colspan="${now?5:3}"></td></tr>`:""}</tbody></table></div>`;}
 if(k==="scope"){const sc=r.sc;
  h+=`<p>${fmt(sc.aPts)} pts added after the start (${pctTxt(sc.pct)} of the ${fmt(sc.c)} pts committed)${sc.un.length?", "+fmt(sc.unPts)+" pts of it without approval":""}.${sc.remPts?" "+fmt(sc.remPts)+" pts were taken out.":""}${sc.re.length?" Re-estimates changed the total by "+(sc.reDelta>0?"+":"")+fmt(sc.reDelta)+" pts.":""}</p>`;
  if(sc.a.length)h+=`<div class="scroll"><table class="dtab"><thead><tr><th>Story added</th><th>Points</th><th>Added</th><th>Approval</th><th>Trade-off</th></tr></thead><tbody>${sc.a.slice().sort((a,b)=>(appr(sp,a.id).status==="approved")-(appr(sp,b.id).status==="approved")).slice(0,40).map(s=>{const a=appr(sp,s.id);return `<tr><td>${id(s)} ${st(s)}</td><td>${fmt(s.points)}</td><td>${esc(niceDate(addedFrom(sp,s)||""))||"–"}</td><td>${toneChip(esc(APPR[a.status]||APPR[""]),a.status==="approved"?"ok":"bad")}</td><td class="small-t">${esc(tradeTxt(sp,a)||"–")}</td></tr>`;}).join("")}</tbody></table></div>${more(sc.a.length,40)}`;
  else h+=`<p class="muted">Nothing was added after the sprint started.</p>`;
  if(sc.rem.length)h+=`<div class="scroll"><table class="dtab"><thead><tr><th>Story taken out</th><th>Points</th><th>Out since</th><th>Now</th><th>Why</th><th>PO told</th></tr></thead><tbody>${sc.rem.slice(0,40).map(c=>{const w=remWhy(sp,c),f=remFate(sp,c);return `<tr><td>${esc(c.id)} ${esc(c.title)}</td><td>${fmt(c.points)}</td><td>${esc(niceDate(c.date))}</td><td class="small-t">${esc(f.txt)}</td><td>${w.why?esc(REMWHY[w.why]):f.k==="cancel"?"Cancelled":toneChip("Not recorded",f.k==="back"?"":"bad")}</td><td>${w.po?"Yes":"–"}</td></tr>`;}).join("")}</tbody></table></div>${more(sc.rem.length,40)}`;}
 if(k==="saydo"){const sps=history(sp,6);
  h+=`<p>Say/do ${pctTxt(r.sayDo)} and spillover ${pctTxt(r.spill)}, averaged over the 3 most recent sprints marked "counts".</p>`;
  h+=sps.length?`<div class="scroll"><table class="dtab"><thead><tr><th>Sprint</th><th>Committed</th><th>Of it, taken out or cancelled</th><th>Done of it</th><th>Say/do</th><th>Left open</th></tr></thead><tbody>${sps.map((x,i)=>{const c=committedPts(x),v=sayDo(x),q=spill(x),to=takenOutPts(x);return `<tr><td>${esc(x.name)}${i<3?' <span class="muted small-t">· counts</span>':""}</td><td>${fmt(c)} pts</td><td>${to?fmt(to)+" pts":"–"}</td><td>${v==null?"–":fmt(Math.round(v*c*10)/10)+" pts"}</td><td>${toneChip(pctTxt(v),tSayDo(v))}</td><td>${q?toneChip(pctTxt(q.rate),tSpill(q.rate)):"–"}</td></tr>`;}).join("")}</tbody></table></div>`:`<p class="muted">No finished sprints with stories yet.</p>`;
  const prev=S.sprints.filter(p=>p.start<sp.start),carried=liveStories(sp).filter(s=>stState(s)==="open").map(s=>({s,n:prev.filter(p=>(p.stories||[]).some(o=>o.id===s.id)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n);
  if(carried.length)h+=`<h3>Carried into this sprint</h3><div class="scroll"><table class="dtab"><thead><tr><th>Story</th><th>Points</th><th>Sprints so far</th></tr></thead><tbody>${carried.slice(0,30).map(({s,n})=>`<tr><td>${id(s)} ${st(s)}</td><td>${fmt(s.points)}</td><td>${toneChip(String(n+1),n>1?"bad":"warn")}</td></tr>`).join("")}</tbody></table></div>${more(carried.length,30)}`;}
 if(k==="goals"){const sps=sortedSprints().filter(x=>x.start<=sp.start).slice(-6).reverse();
  h+=sps.length?`<div class="scroll"><table class="dtab"><thead><tr><th>Sprint</th><th>Goal</th><th>Result</th></tr></thead><tbody>${sps.map(x=>`<tr><td>${esc(x.name)}</td><td>${esc(hideNames(x.goal||"No goal set"))}${x.goalNote?`<div class="muted small-t">${esc(hideNames(x.goalNote))}</div>`:""}</td><td>${x.goalStatus?toneChip(esc(GOAL[x.goalStatus]),{met:"ok",partly:"warn",missed:"bad"}[x.goalStatus]):`<span class="muted">${x===sp&&r.status==="active"?"In progress":"Not recorded"}</span>`}</td></tr>`).join("")}</tbody></table></div>`:`<p class="muted">No sprints yet.</p>`;}
 if(k==="blockers"){const open=blockersFor(T).filter(b=>b.status==="open").sort((a,b)=>(bLate(b)-bLate(a))||(bAge(b)-bAge(a)));
  h+=open.length?`<div class="scroll"><table class="dtab"><thead><tr><th>What</th><th>Kind</th><th>Waits on</th>${NM?"<th>Owner</th>":""}<th>Open</th></tr></thead><tbody>${open.map(b=>`<tr><td>${esc(hideNames(b.text))}</td><td class="small-t">${esc(BKIND[b.kind]||b.kind)}</td><td>${b.kind==="impediment"?"–":esc(whoShown(b))}</td>${NM?`<td>${esc((member(b.owner)||{}).name||"–")}</td>`:""}<td>${toneChip(bAge(b)+" working day"+(bAge(b)===1?"":"s")+(bLate(b)?", overdue":""),bLate(b)?"bad":"warn")}</td></tr>`).join("")}</tbody></table></div>`:`<p class="muted">No open blockers.</p>`;}
 return h;});}

/* the side panel: breadcrumb, L2 or L3, and a way into the team's own screens */
function drillPanel(R){if(!DRILL||!DRILLK[DRILL.k])return "";const k=DRILL.k,r=DRILL.team?R.find(x=>x.T.id===DRILL.team):null;if(DRILL.team&&!r){DRILL={k};}
 const team=DRILL.team&&r;
 const go={ontrack:["dash","today"],done:["stories",""],load:["team",""],scope:["dash","po"],saydo:["trends","overview"],goals:["dash","retro"],blockers:["dash","blockers"]}[k];
 return `<div class="drawer-bg noprint" data-act="drillClose" aria-hidden="true"></div><aside class="drawer noprint" role="dialog" aria-modal="true" aria-labelledby="drillH">
  <div class="drawer-top"><nav class="crumbs small-t" aria-label="Drill-down path"><button class="linkish" data-act="drillClose">All teams</button> › ${team?`<button class="linkish" data-act="drill" data-k="${k}">${esc(DRILLK[k])}</button> › <span aria-current="page">${esc(r.T.name)}</span>`:`<span aria-current="page">${esc(DRILLK[k])}</span>`}</nav><button class="small" data-act="drillClose" aria-label="Close details">✕</button></div>
  <h2 id="drillH" tabindex="-1">${team?esc(r.T.name)+": "+esc(DRILLK[k]):esc(DRILLK[k])+" by team"}</h2>
  ${team?drillL3(k,r.T,r):drillL2(k,R)}
  ${team?`<div class="row" style="margin-top:12px"><button data-act="drill" data-k="${k}">← All teams</button>${isExt(r.T)&&!withTeam(r.T,()=>S.settings.privacy.names)?"":`<button data-act="openTeam" data-id="${esc(r.T.id)}" data-tab="${go[0]}" data-sub="${go[1]}">Open ${esc(r.T.name)}${isExt(r.T)?" (view only)":""}</button>`}</div>`:`<p class="muted small-t">Pick a team to see the stories, people or blockers behind its number.</p>`}
 </aside>`;}

/* for the report: each KPI with its team list, and each team's items folded away (they open in the HTML file; print shows the team list) */
function drillReport(R){return Object.keys(DRILLK).map(k=>`<div class="card drillrep"><h3>${esc(DRILLK[k])}</h3>${drillL2(k,R)}${R.filter(r=>r.sp).map(r=>`<details class="l3"><summary>${esc(r.T.name)}: ${esc(drillRow(k,r).txt)}</summary>${drillL3(k,r.T,r)}</details>`).join("")}</div>`).join("");}
