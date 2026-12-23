/* ---------- All teams, combined: the team picker's first option ---------- */
/* The same place as a team's own Dashboard, with every team's current sprint added up in points: capacity, committed,
   planned, done, open, scope added and say/do, a burndown for teams on the same sprint dates, a row per team, PODs of
   the same name added up across teams, and what needs attention anywhere. Nothing is stored apart from the choice, in
   this browser. Team-only tabs (stories, people, sprint) ask you to pick a team. */
function combinedOn(){if(liveTeams().length<2){try{if(localStorage.getItem(KEY+".all")==="1")localStorage.setItem(KEY+".all","0");}catch(e){}return false;}try{return localStorage.getItem(KEY+".all")==="1";}catch(e){return false;}}
function setCombined(v){try{localStorage.setItem(KEY+".all",v?"1":"0");}catch(e){}}
/* the tabs that only make sense for one team */
function combinedTeamOnly(t){return ["team","sprint","me","wizard"].includes(t);}
/* say/do across teams, weighted by points: committed work finished over the last three finished sprints of each team */
function combinedSayDo(R){let c=0,d=0;R.forEach(r=>{if(!r.sp)return;withTeam(r.T,()=>history(r.sp,3).forEach(x=>{const k=committedPts(x),v=sayDo(x);if(k&&v!=null){c+=k;d+=v*k;}}));});return c?d/c:null;}
/* teams on the same sprint dates share one burndown */
function combinedBurns(R){const G=new Map();R.forEach(r=>{if(!r.sp||!(r.sp.stories||[]).length)return;const k=withTeam(r.T,()=>workingDays(r.sp).join(","));if(!G.has(k))G.set(k,[]);G.get(k).push(r);});
 return [...G.values()].map(rs=>{const S2=rs.map(r=>withTeam(r.T,()=>sprintSeries(r.sp))).filter(Boolean);if(!S2.length)return null;const n=Math.max(...S2.map(s=>s.remaining.length));
  const add=k=>Array.from({length:n},(_,i)=>{const v=S2.map(s=>s[k][i]);return v.every(x=>x==null)?null:sum(v,x=>x||0);});
  return {rs,sp:rs[0].sp,ideal:add("ideal"),remaining:add("remaining"),labels:withTeam(rs[0].T,()=>workingDays(rs[0].sp)).map(d=>niceDate(d))};}).filter(Boolean).sort((a,b)=>b.rs.length-a.rs.length);}
/* PODs of the same name across teams, added up */
function combinedPods(R){const M=new Map();if(!R.some(r=>r.sp&&teamPods(r.T).length))return [];R.forEach(r=>{if(!r.sp)return;let PS=withTeam(r.T,()=>podStats(r.sp,r.T));
  /* a team with no PODs at all: its whole sprint sits in the No POD row */
  if(!PS.length)PS=[{p:null,name:"No POD",people:withTeam(r.T,()=>activeTeam()),cap:r.noCap?null:r.cap,committed:r.committed,planned:r.planned,done:r.done,blocked:withTeam(r.T,()=>liveStories(r.sp).filter(isBlocked).length)}];
  PS.forEach(p=>{const k=p.p?norm(p.name):"\u0000none";const o=M.get(k)||{name:p.name,none:!p.p,teams:[],people:0,cap:0,capOn:false,committed:0,planned:0,done:0,blocked:0};
  o.teams.push(r.T.name);o.people+=p.people.length;if(p.cap!=null){o.cap+=p.cap;o.capOn=true;}o.committed+=p.committed;o.planned+=p.planned;o.done+=p.done;o.blocked+=p.blocked;M.set(k,o);});});
 return [...M.values()].sort((a,b)=>(a.none-b.none)||b.planned-a.planned);}
/* what needs a decision or a push, in every team */
function combinedAttention(R){const out=[];R.forEach(r=>{if(!r.sp)return;withTeam(r.T,()=>{const sp=r.sp;
  liveStories(sp).filter(s=>isBlocked(s)&&!doneBy(s,sp)).forEach(s=>out.push({T:r.T,k:"Blocked",s}));
  (r.sc.un||[]).forEach(s=>out.push({T:r.T,k:"Added without approval",s}));
  remUnexplained(sp).forEach(c=>out.push({T:r.T,k:"Taken out, no reason",s:{id:c.id,title:c.title,points:c.points}}));});});
 return out;}
function viewCombined(){const R=liveTeams().map(T=>teamStats(T)),W=R.filter(r=>r.sp),capR=W.filter(r=>!r.noCap),offN=W.length-capR.length;
 if(!W.length)return `<div class="card empty"><h2>All teams</h2><p>No team has a sprint yet. Pick a team and create its first sprint.</p></div>`;
 const cap=sum(capR,r=>r.cap),planned=sum(W,r=>r.planned),done=sum(W,r=>r.done),committed=sum(W,r=>r.committed),open=planned-done,capPlanned=sum(capR,r=>r.planned);
 const scopeAdded=sum(W,r=>r.sc.aPts||0),sd=combinedSayDo(W),people=podModel().people.length,gone=sum(W,r=>withTeam(r.T,()=>takenOutPts(r.sp))),sdT=avgOf(R.filter(r=>r.sayDo!=null),r=>r.sayDo*100),dnT=avgOf(W.filter(r=>r.status==="active"&&r.planned),r=>r.done/r.planned*100),blk=sum(R,r=>r.blockers||0);
 const lvl=l=>R.filter(r=>r.level===l).length,act=W.filter(r=>r.status==="active"&&r.planned),tg=avgOf(act,timeGone),notRun=W.filter(r=>r.status!=="active");
 const tile=(l,v,s,tone)=>`<div class="metric ${tone?"t-"+tone:""}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
 let h=`<div class="card"><div class="row" style="justify-content:space-between;align-items:baseline"><h2 style="margin:0">All teams, combined</h2><span class="muted small-t">${R.length} teams${(()=>{const e=R.filter(r=>!r.sp||!r.planned).length;return e?` (${e} with no stories yet)`:"";})()} · ${people} people · each team's current sprint</span></div>
  <p class="muted small-t" style="margin:6px 0 0">Points from every team added up. Pick a team in the picker to work on it; Leadership compares teams side by side.${notRun.length?` Not running today, so counted as they stand: ${esc(notRun.map(r=>r.T.name+" ("+r.sp.name+", "+(r.status==="upcoming"?"starts "+niceDate(r.sp.start):"ended "+niceDate(r.sp.end))+")").join(", "))}.`:""}</p></div>`;
 h+=`<div class="grid metrics">
  ${tile("Teams on track",lvl(0)+" of "+R.filter(r=>r.level>=0).length,`<span style="color:var(--warn)">${lvl(1)} at risk</span> · <span style="color:var(--bad)">${lvl(2)} off track</span>`,lvl(2)?"bad":lvl(1)?"warn":"ok")}
  ${tile("Capacity",capR.length?fmt(Math.round(cap))+" pts":"–",capR.length?`${capR.length} team${capR.length===1?"":"s"}${offN?` · ${offN} with capacity planning off`:""}`:"capacity planning is off for every team","")}
  ${tile("Committed",fmt(committed)+" pts",`planned now ${fmt(planned)} pts${scopeAdded>0.5?` · ${fmt(Math.round(scopeAdded))} added`:""}${gone>0.5?` · ${fmt(Math.round(gone))} of the commitment taken out or cancelled`:""}`,"")}
  ${(()=>{const ap=sum(act,r=>r.planned),ad=sum(act,r=>r.done);return tile("Done",fmt(done)+" pts",`${planned?Math.round(done/planned*100):0}% of planned${dnT!=null&&W.length>1?` (teams average ${Math.round(dnT)}%)`:""}${tg!=null?` · ${Math.round(tg)}% of the sprint gone`:""}`,ap&&tg!=null?tBehind(ad/ap*100,tg):"");})()}
  ${tile("Open",fmt(open)+" pts",capR.length?(capPlanned>cap+0.5?`<span style="color:var(--bad)">${fmt(Math.round(capPlanned-cap))} pts over capacity</span>`:`${fmt(Math.round(cap-capPlanned))} pts of capacity spare`):"not judged against capacity",capR.length&&capPlanned>cap+0.5?"bad":"")}
  ${tile("Say/do",pctTxt(sd),"committed work done, last 3 sprints, by points"+(sdT!=null&&W.length>1?` (teams average ${Math.round(sdT)}%)`:""),tSayDo(sd))}
  ${(()=>{const nb=sum(W,r=>withTeam(r.T,()=>liveStories(r.sp).filter(s=>isBlocked(s)&&!doneBy(s,r.sp)).length));return tile("Blocked",nb+(nb===1?" story":" stories"),blk?`${blk} blocker${blk===1?"":"s"} logged, all teams`:"no blockers logged",nb||blk?"warn":"ok");})()}</div>`;
 const BG=combinedBurns(W);BG.slice(0,3).forEach(B=>{h+=`<div class="card"><h2>Burndown, ${esc(B.sp.name)} · ${esc(B.rs.map(r=>r.T.name).join(", "))}</h2>${lineChart([{name:"Ideal",pts:B.ideal,color:"var(--muted)",dash:true},{name:"Remaining",pts:B.remaining,color:"var(--pri)"}],B.labels,{max:Math.max(...B.ideal.concat(B.remaining).filter(v=>v!=null),1),label:"Combined burndown for "+B.rs.map(r=>r.T.name).join(", ")})}
  <p class="muted small-t" style="margin-bottom:0">Remaining committed and added points of ${B.rs.length===1?"this team":"these teams"}, added up day by day. Teams on other sprint dates have their own chart.</p></div>`;});
 if(BG.length>3)h+=`<p class="muted small-t">${BG.length-3} more group${BG.length-3===1?"":"s"} of teams on other sprint dates: open those teams to see their burndown.</p>`;
 const chip=r=>toneChip(r.level===2?"Off track":r.level===1?"At risk":r.level===0?"On track":!r.sp?"No sprint":r.status==="finished"?"Sprint ended":r.planned?"Not judged":"No stories yet",r.level===2?"bad":r.level===1?"warn":r.level===0?"ok":"");
 h+=`<div class="card"><h2>By team</h2><div class="scroll"><table><thead><tr><th scope="col">Team</th><th scope="col">Sprint</th><th scope="col">Status</th><th scope="col">People</th><th scope="col">Capacity</th><th scope="col">Committed</th><th scope="col">Planned</th><th scope="col">Done</th><th scope="col">Say/do</th><th scope="col">Blockers</th></tr></thead><tbody>
  ${R.map(r=>`<tr><td><button class="small" data-act="pickTeam" data-id="${esc(r.T.id)}">${esc(r.T.name)}</button></td><td>${r.sp?esc(r.sp.name):"–"}</td><td>${chip(r)}</td><td>${withTeam(r.T,()=>activeTeam().length)}</td>
   <td>${r.noCap?'<span class="muted">off</span>':r.sp?fmt(Math.round(r.cap))+" pts":"–"}</td><td>${r.sp?fmt(r.committed):"–"}</td><td>${r.sp?fmt(r.planned):"–"}</td><td>${r.sp?`${fmt(r.done)} <span class="muted small-t">${r.planned?Math.round(r.done/r.planned*100):0}%</span>`:"–"}</td><td>${pctTxt(r.sayDo)}</td><td>${r.blockers||"–"}</td></tr>`).join("")}
  <tr><th scope="row">All teams</th><td></td><td></td><td><b>${people}</b></td><td><b>${capR.length?fmt(Math.round(cap))+" pts":"–"}</b></td><td><b>${fmt(committed)}</b></td><td><b>${fmt(planned)}</b></td><td><b>${fmt(done)}</b></td><td><b>${pctTxt(sd)}</b></td><td><b>${blk||"–"}</b></td></tr></tbody></table></div><p class="muted small-t" style="margin-bottom:0">A team's say/do is its average over its last 3 sprints; the All teams figure adds up points, so bigger teams count for more. Leadership shows the plain average of teams, which is why its figures can differ by a point or two. Someone on two teams is counted once in the total.</p></div>`;
 h+=viewStatesCombined(W);
 const P=combinedPods(W);
 if(P.length)h+=`<div class="card"><h2>PODs across teams</h2><div class="scroll"><table><thead><tr><th scope="col">POD</th><th scope="col">Teams</th><th scope="col">People</th><th scope="col">Capacity</th><th scope="col">Committed</th><th scope="col">Planned</th><th scope="col">Done</th><th scope="col">Blocked</th></tr></thead><tbody>
  ${P.map(p=>`<tr><td>${p.none?'<span class="muted">No POD</span>':`<b>${esc(p.name)}</b>`}</td><td class="small-t">${esc(p.teams.join(", "))}</td><td>${p.people}</td><td>${p.capOn?fmt(Math.round(p.cap*10)/10)+" pts":"–"}</td><td>${fmt(p.committed)}</td><td>${fmt(p.planned)}</td><td>${fmt(p.done)} <span class="muted small-t">${p.planned?Math.round(p.done/p.planned*100):0}%</span></td><td>${p.blocked||"–"}</td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">PODs with the same name in different teams are added together. No POD is work and people outside any POD, so the rows add up to the teams' totals.</p></div>`;
 const A=combinedAttention(W);
 h+=`<div class="card"><h2>Needs attention</h2>${A.length?`<div class="scroll"><table><thead><tr><th scope="col">Team</th><th scope="col">What</th><th scope="col">Story</th><th scope="col">Pts</th></tr></thead><tbody>${A.slice(0,25).map(a=>`<tr><td>${esc(a.T.name)}</td><td>${esc(a.k)}</td><td><b>${esc(a.s.id)}</b> ${esc(a.s.title||"")}</td><td>${fmt(a.s.points||0)}</td></tr>`).join("")}</tbody></table></div>${A.length>25?`<p class="muted small-t">and ${A.length-25} more. Open the team to see them all.</p>`:""}`:`<p class="muted" style="margin:0">Nothing blocked, added without approval or taken out without a reason.</p>`}</div>`;
 return h;}
/* a team-only tab while All teams is picked */
function viewCombinedPick(){return `<div class="card empty"><h2>Pick a team</h2><p>This page shows one team at a time. All teams combined is on the Dashboard, Stories and Trends; Leadership compares teams side by side.</p>
 <div class="row" style="justify-content:center;flex-wrap:wrap">${liveTeams().map(T=>`<button data-act="pickTeam" data-id="${esc(T.id)}">${esc(T.name)}</button>`).join("")}</div></div>`;}
/* Stories with All teams picked: every team's current sprint in one list, with its team and POD */
function viewAllStories(){const rows=[];let TF="",SF="";try{TF=localStorage.getItem(KEY+".allTeamF")||"";SF=localStorage.getItem(KEY+".allStateF")||"";}catch(e){}
 const states=mergeStateRows(liveTeams().map(T=>withTeam(T,()=>{const sp=liveSprint();return sp&&(!TF||TF===T.id)?stateRows(sp.stories||[]):[];})));
 if(SF&&!states.some(r=>stateKey(r.label)===SF))SF="";
 liveTeams().forEach(T=>{const sp=withTeam(T,()=>liveSprint());if(!sp)return;if(TF&&TF!==T.id)return;withTeam(T,()=>(sp.stories||[]).forEach(s=>{const m=member(s.pid),pd=storyPod(s,T);
  if(SF&&stateKey(s.state)!==SF)return;rows.push({T,sp,s,owner:m?m.name:s.assignee||"",pod:pd?pd.name:"",added:stState(s)!=="cancel"&&!!(sp.committed&&!sp.committed.includes(s.id)),st:stState(s)});}));});
 const ts=liveTeams();
 let h=`<div class="card"><div class="row" style="justify-content:space-between;align-items:baseline"><h2 style="margin:0">Stories in every team <span class="muted small-t">(${rows.length})</span></h2>
  <div class="row"><label>Team <select data-act="allTeamF"><option value="">All teams</option>${ts.map(T=>`<option value="${esc(T.id)}" ${TF===T.id?"selected":""}>${esc(T.name)}</option>`).join("")}</select></label>
  <label>State <select data-act="allStateF"><option value="">All states</option>${states.map(r=>`<option value="${esc(stateKey(r.label))}" ${SF===stateKey(r.label)?"selected":""}>${esc(r.label)} (${r.n})</option>`).join("")}</select></label></div></div>${states.length?stateBar(states):""}`;
 if(!rows.length)return h+`<p class="muted" style="margin:8px 0 0">No stories yet. Paste the export above.</p></div>`;
 h+=`<div class="scroll"><table><thead><tr><th scope="col">Team</th><th scope="col">ID</th><th scope="col">Title</th><th scope="col">Owner</th><th scope="col">POD</th><th scope="col">Points</th><th scope="col">State</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td>${esc(r.T.name)}</td><td>${esc(r.s.id)}</td><td>${esc(r.s.title)}${r.added?' <span class="chip c-warn" style="margin:0">added mid-sprint</span>':""}</td><td>${esc(r.owner||"–")}</td><td>${esc(r.pod||"–")}</td><td>${fmt(r.s.points)}</td><td>${esc(r.s.state)}${r.st==="done"?' <span class="chip c-ok" style="margin:0">done</span>':r.st==="cancel"?' <span class="chip" style="margin:0">not counted</span>':""}</td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">Each team's current sprint. To change a team's stories by hand, pick that team in the team picker.</p></div>`;
 return h;}
