/* the suggested retro actions list */
function viewSuggest(sp){const all=suggestRetro(sp),act=all.filter(x=>!x.dismissed),nd=all.length-act.length,shown=SUGALL?act:act.slice(0,5);
 let h=`<div class="card"><h2>Before the retro: suggested from ${esc(sp.name)}'s data</h2>`;
 if(!all.length)return h+`<p class="muted" style="margin:0">${liveStories(sp).length?"Nothing in the data stands out. Ask the team what went well and what got in the way.":"Paste the sprint's stories to get suggestions."}</p></div>`;
 h+=`<p class="small-t muted">What the numbers show, and one possible action for each. The team decides what's true and what to change; pick one to three and add them as retro actions.${sprintStatus(sp)!=="finished"?" The sprint is still running, so some numbers will change.":""}</p>`;
 h+=shown.map(x=>`<div class="flag" style="padding:10px 0"><div class="row" style="justify-content:space-between;align-items:flex-start;flex-wrap:nowrap"><div><span class="chip ${x.sev>1?"c-bad":"c-warn"}" style="margin:0 6px 0 0">${esc(x.cat)}</span>${esc(x.evidence)}
   <div style="margin-top:4px"><b>Try:</b> ${esc(x.action)}</div></div>
   <div class="row noprint" style="flex-wrap:nowrap">${x.adopted?`<span class="chip c-ok">Action open</span>`:`<button class="small" data-act="adoptSug" data-k="${esc(x.id)}">Add as action</button>`}<button class="small" data-act="dismissSug" data-k="${esc(x.id)}">Dismiss</button></div></div></div>`).join("")||`<p class="muted">All suggestions dismissed.</p>`;
 if(act.length>5)h+=`<p class="small-t" style="margin:6px 0 0"><button class="small" data-act="sugAll">${SUGALL?"Show the top 5 only":"Show "+(act.length-5)+" more"}</button></p>`;
 if(nd)h+=`<p class="small-t" style="margin-bottom:0">${nd} dismissed. <button class="small" data-act="undismissSug">Show them again</button></p>`;
 return h+`</div>`;}
/* Dashboard → Retro: suggestions, goal, sprint facts and retro actions */
function viewRetro(sp){const T=activeT(),st=S.settings,team=activeTeam(),live=liveStories(sp),sc=sp.committed?scope(sp):null,sd=sayDo(sp),sl=spill(sp);
 const lostP=lostHours(sp,"P"),lostHD=lostHours(sp,"HD")/2,ev=sum(sp.events||[],e=>Number(e.hours)||0)*team.length;
 const prev=sortedSprints().filter(x=>x.start<sp.start).pop();
 const facts=[];
 facts.push(["Done",`${fmt(donePts(sp))} of ${fmt(sum(live,s=>s.points))} planned points${sd!=null?" · say/do "+pctTxt(sd):""}`]);
 if(sl)facts.push(["Left open",`${sl.n} stories, ${fmt(sl.pts)} pts (${pctTxt(sl.rate)})`]);
 facts.push(["Time lost",`${fmt(lostP+lostHD)} h off${ev?" · "+fmt(ev)+" h team events":""}${interruptHours(sp)?" · "+fmt(interruptHours(sp))+" h unplanned work (reserve "+fmt(reservedHours(sp))+" h)":""}`]);
 const bl=blockersFor(T).filter(b=>b.raised&&b.raised>=sp.start&&b.raised<=sp.end);if(bl.length)facts.push(["Blockers",`${bl.length} raised, ${bl.filter(b=>b.status==="resolved").length} resolved, longest ${Math.max(...bl.map(bAge))} working days`]);
 if(sc)facts.push(["Scope change",`${fmt(sc.aPts)} pts added (${pctTxt(sc.pct)}), ${fmt(sc.unPts)} without approval${sc.remPts?" · "+fmt(sc.remPts)+" taken out or cancelled":""}${sc.reDelta?" · re-estimates "+(sc.reDelta>0?"+":"")+fmt(sc.reDelta):""}`]);
 const fl=flagsOf(sp);const kinds={};fl.forEach(f=>{kinds[f[1]]=(kinds[f[1]]||0)+1;});if(fl.length)facts.push(["Flags",Object.entries(kinds).map(([k,n])=>n+" "+k.toLowerCase()).join(" · ")]);
 if(prev){const ps=sayDo(prev);if(ps!=null&&sd!=null)facts.push(["Against last sprint",`say/do ${pctTxt(sd)} vs ${pctTxt(ps)} in ${esc(prev.name)}`]);}
 let h=(on("retro")?viewSuggest(sp):"")+`<div class="grid two"><div class="card"><h2>Sprint goal</h2><p class="small-t">${sp.goal?esc(sp.goal):`<span class="muted">No goal set. Add one under New sprint → Edit.</span>`}</p>
  <div class="row"><label>Did ${esc(sp.name)} meet its goal? <select data-act="goalStatus">${Object.entries(GOAL).map(([k,l])=>`<option value="${k}" ${(sp.goalStatus||"")===k?"selected":""}>${l}</option>`).join("")}</select></label></div>
  <label class="small-t" style="display:block;margin-top:8px">Note<br><input data-act="goalNote" value="${esc(sp.goalNote||"")}" placeholder="What got in the way, or what made it work" style="width:100%"></label>
  <p class="muted small-t" style="margin-bottom:0">Record this at the sprint review. Leadership sees goals met per team, which says more than points.</p></div>
  <div class="card"><h2>Sprint facts for the retro</h2><table>${facts.map(([k,v])=>`<tr><th style="width:150px">${k}</th><td>${v}</td></tr>`).join("")}</table>
  <p class="muted small-t" style="margin-bottom:0">Open the retro with these, then ask the team what's behind them.</p></div></div>`;
 const acts=(T.actions||[]).slice(),open=acts.filter(a=>a.status!=="done").sort((a,b)=>actionAge(b)-actionAge(a)),done=acts.filter(a=>a.status==="done").slice(-8).reverse();
 h+=`<div class="card"><h2>Retro actions <span class="muted small-t">(${open.length} open)</span></h2>
  <div class="row"><label class="sr" for="actT">Action</label><input id="actT" placeholder="Agree an intake rule for mid-sprint requests" style="flex:1;min-width:240px">
  <label class="sr" for="actO">Owner</label><select id="actO"><option value="">Owner</option>${team.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}<option value="team">Whole team</option></select>
  <button class="primary" data-act="addAction">Add action</button></div>`;
 h+=open.length?`<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Action</th><th>Owner</th><th>From</th><th>Open for</th><th></th></tr></thead><tbody>${open.map(a=>{const age=actionAge(a),fr=S.sprints.find(x=>x.id===a.sprint);return `<tr><td>${esc(a.text)}${actionEffect(a)?`<div class="muted small-t">${esc(actionEffect(a))}</div>`:""}</td><td>${esc(a.owner==="team"?"Whole team":(member(a.owner)||{}).name||"–")}</td><td>${esc(fr?fr.name:"")}</td><td ${age>=2?'style="color:var(--bad)"':""}>${age?age+" sprint"+(age>1?"s":""):"this sprint"}</td><td class="row"><button class="small" data-act="doneAction" data-id="${esc(a.id)}">Mark done</button><button class="small danger" data-act="delAction" data-id="${esc(a.id)}" aria-label="Delete action">Delete</button></td></tr>`;}).join("")}</tbody></table></div>`:`<p class="muted">No open actions.</p>`;
 if(done.length)h+=`<h3>Recently done</h3>${done.map(a=>`<div class="flag"><span class="chip c-ok" style="margin:0 6px 0 0">Done</span>${esc(a.text)}${actionEffect(a)?` <span class="muted small-t">· ${esc(actionEffect(a))}</span>`:""} <button class="small" data-act="reopenAction" data-id="${esc(a.id)}">Reopen</button></div>`).join("")}`;
 return h+`<p class="muted small-t" style="margin-bottom:0">Actions belong to the team, not a sprint, so they stay here until someone closes them. Anything open for 2 sprints or more shows in red and on the Leadership tab.</p></div>`;}

/* Dashboard → Plan: capacity for the next sprint, a commit range and likely carry-over */
function viewPlan(sp){const t=today(),next=sortedSprints().find(x=>x.start>sp.end)||(sprintStatus(sp)==="upcoming"?sp:null);
 if(!next)return `<div class="card"><h2>Plan the next sprint</h2><p>Create the next sprint to see its capacity. Mark any leave you already know about, and the numbers update straight away.</p><button class="primary" data-act="go" data-tab="sprint">New sprint</button>${blPlanLine(sp)}</div>`;
 const team=activeTeam(),capH=sum(team,m=>capHours(next,m)),{cap,v,hist,ratio,safe,lo,hi,rec}=planRec(next);
 const from=next===sp?sortedSprints().filter(x=>x.end<next.start&&x.start<=today()).pop():sp;const carry=from?liveStories(from).filter(s=>stState(s)==="open"):[];const carryPts=sum(carry,s=>s.points);
 const planned=sum(liveStories(next),s=>s.points),hols=sprintDays(next).filter(d=>d.holiday);
 const openActs=(activeT().actions||[]).filter(a=>a.status!=="done");
 let h=`<div class="card"><h2>Plan ${esc(next.name)} <span class="muted small-t">${niceDate(next.start)} – ${niceDate(next.end)}</span></h2>${blPlanLine(sp)}
  <div class="grid metrics" style="margin-bottom:8px">
  ${noCap()?`<div class="metric"><div class="l">Capacity</div><div class="v">–</div><div class="s">capacity planning is off</div></div>`:`<div class="metric"><div class="l">Capacity</div><div class="v">${fmt(cap)} pts</div><div class="s">${fmt(capH)} focus hours, leave marked so far</div></div>`}
  <div class="metric"><div class="l">Recommended commit</div><div class="v">${rec==null?"–":fmt(rec)+" pts"}</div><div class="s">${rec==null?"needs a finished sprint":safe!=null?"capacity × "+pctTxt(ratio)+" recent say/do":v?"average velocity":"80% of capacity until there's history"}${v&&safe!=null&&hi<safe?", capped at the forecast high":""}</div></div>
  <div class="metric"><div class="l">Forecast from velocity</div><div class="v">${v?fmt(lo)+"–"+fmt(hi):"–"}</div><div class="s">${v?"last "+v.n+" finished sprints":"needs a finished sprint"}</div></div>
  <div class="metric"><div class="l">Likely carry-over</div><div class="v">${fmt(carryPts)} pts</div><div class="s">${carry.length} stories still open in ${esc(from?from.name:sp.name)}</div></div>
  ${planned?`<div class="metric"><div class="l">Already planned</div><div class="v" ${rec!=null&&planned>rec+0.5?'style="color:var(--bad)"':""}>${fmt(planned)} pts</div><div class="s">${pctTxt(rec?planned/rec:0)} of the recommended commit</div></div>`:""}</div>
  ${carryPts&&rec?`<p class="small-t">If all ${fmt(carryPts)} pts carry over, that leaves about <b>${fmt(Math.max(0,rec-carryPts))} pts</b> for new work.</p>`:""}
  ${hols.length?`<p class="small-t">Holidays in this sprint: ${hols.map(d=>esc(niceDate(d.date)+" "+d.holiday)).join(", ")}.</p>`:""}</div>`;
 h+=`<div class="grid two">${noCap()?`<div class="card"><h2>Capacity</h2><p>${esc(activeT().name)}'s capacity planning is off, so the recommended commit comes from velocity alone. Turn it on under Team and leave.</p></div>`:`<div class="card"><h2>Capacity by person</h2>${team.map(m=>{const c=capPts(next,m),full=capPts(Object.assign({},next,{att:{}}),m),ch=leaveSummary(next,m).map(([x,c2])=>`<span class="chip ${c2}">${esc(x)}</span>`).join(""),pl=sum(personStories(next,m.id),s=>s.points);
   return `<div class="person"><div class="top"><span>${esc(m.name)}${ch}</span><span class="muted">${pl?fmt(pl)+" / ":""}${fmt(c)} pts${c<full-0.5?" (of "+fmt(full)+")":""}</span></div></div>`;}).join("")}
  <div class="row" style="margin-top:10px"><button class="small" data-act="planLeave" data-id="${esc(next.id)}">Mark leave for ${esc(next.name)}</button></div></div>`}
  <div class="card"><h2>Before planning</h2>${carry.length?`<h3 style="margin-top:0">Likely to carry over</h3>${carry.sort((a,b)=>b.points-a.points).slice(0,10).map(s=>`<div class="flag"><b>${esc(s.id)}</b> ${esc(s.title)} · ${fmt(s.points)} pts · ${esc((member(s.pid)||{}).name||s.assignee||"unassigned")}${(pl=>pl?`<div class="muted small-t">${esc(pl)}</div>`:"")(pastLine(from,s.id))}</div>`).join("")}`:""}
  ${openActs.length?`<h3>Open retro actions to plan in</h3>${openActs.map(a=>`<div class="flag">${esc(a.text)}</div>`).join("")}`:""}
  ${!carry.length&&!openActs.length?`<p class="muted">Nothing carrying over and no open retro actions.</p>`:""}
  <p class="muted small-t" style="margin-bottom:0">When the sprint is planned in your Scrum tool, switch to ${esc(next.name)} and paste its export to check each person's load.</p></div></div>`;
 return h;}

/* Dashboard → Scope: added, unapproved, removed and re-estimated work */
function viewScope(sp){if(!sp.committed)return "";const x=scope(sp);
 let h=`<div class="card"><h2>Scope changes since the sprint started</h2>
 <p class="small-t">${fmt(x.aPts)} pts added (${pctTxt(x.pct)} of the ${fmt(x.c)} committed)${x.unPts?` · <span style="color:var(--bad)">${fmt(x.unPts)} pts without a recorded approval</span>`:""}${x.remPts?" · "+fmt(x.remPts)+" pts taken out or cancelled":""}${x.reDelta?" · re-estimates "+(x.reDelta>0?"+":"")+fmt(x.reDelta)+" pts":""}</p>`;
 if(!x.a.length&&!x.rem.length&&!x.re.length)return h+`<p class="muted" style="margin:0">No changes. The sprint is running on what was committed.</p></div>`;
 if(x.a.length){h+=`<div class="scroll"><table><thead><tr><th>Story</th><th>Pts</th><th>Added</th><th>Opened by</th><th>Owner</th><th>Approval</th><th>Note</th></tr></thead><tbody>`;
  x.a.forEach(s=>{const ap=appr(sp,s.id),m=member(s.pid),pl=pastLine(sp,s.id);h+=`<tr><td><b>${esc(s.id)}</b> ${esc(s.title)}${pl?`<div class="small-t" style="color:var(--warn)">${esc(pl)}</div>`:""}</td><td>${fmt(s.points)}</td><td>${niceDate(addedFrom(sp,s))}</td><td>${esc(s.openedBy||"–")}</td><td>${esc(m?m.name:s.assignee||"–")}</td>
   <td>${ap.status?esc(APPR[ap.status]||ap.status)+(ap.status==="approved"?`<div class="muted small-t">${ap.trade?esc(tradeTxt(sp,ap)):"no trade-off recorded"}</div>`:"")+`<button class="small" data-act="apprReopen" data-id="${esc(s.id)}" aria-label="Decide ${esc(s.id)} again">Change</button>`:`<span class="muted">Waiting: decide above</span>`}</td>
   <td><input aria-label="Approval note for ${esc(s.id)}" data-act="apprNote" data-id="${esc(s.id)}" value="${esc(ap.note||"")}" placeholder="Who approved, why" style="width:170px">${ap.status&&(ap.by||ap.at)?`<div class="muted small-t">set by ${esc(ap.by||"someone")}${ap.at?", "+esc(new Date(ap.at).toLocaleString([], {day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})):""}</div>`:""}</td></tr>`;});
  h+=`</tbody></table></div>`;}
 h+=viewRemovals(sp,x);
 if(x.re.length){h+=`<h3>Re-estimated</h3>`;

  x.re.forEach(c=>h+=`<div class="flag"><span class="chip c-warn" style="margin:0 6px 0 0">Re-estimated</span><b>${esc(c.id)}</b> ${esc(c.title)} · ${fmt(c.from)} → ${fmt(c.to)} pts · ${niceDate(c.date)}</div>`);}
 return h+`<p class="muted small-t" style="margin-bottom:0">"Opened by" is who created the story, which isn't always who pulled it into the sprint. Record approvals here; the export has no approval field. Removals and re-estimates are found by comparing pastes.</p></div>`;}
/* stories that need attention (unpointed, too big, stuck, unassigned and so on) */
function flagsOf(sp){const live=liveStories(sp),st=S.settings,t=today();const half=st.sprintDays*st.focusHours*pointsPerHour()/2;const flags=[];
 const open=live.filter(s=>stState(s)==="open");
 const tracked=new Set(blockersFor(activeT()).filter(b=>b.status==="open"&&b.story).map(b=>b.story));
 live.filter(isBlocked).forEach(s=>flags.push(["c-bad","Blocked",s,"Blocked in your Scrum tool"+(s.state?" ("+esc(s.state)+")":"")+". "+(tracked.has(s.id)?"Tracked as a blocker on Dashboard → Blockers.":`Agree the next step and who takes it. <button class="small noprint" data-act="trackBlk" data-id="${esc(s.id)}">Track as a blocker</button>`)]));
 live.filter(s=>s.unpointed&&stState(s)!=="done").forEach(s=>flags.push(["c-warn","No points",s,"Estimate it before it's counted."]));
 live.filter(s=>s.points>half).forEach(s=>flags.push(["c-warn","Too big",s,fmt(s.points)+" pts is more than half a person's sprint. Split it."]));
 if(sprintStatus(sp)!=="upcoming")open.filter(s=>!isBlocked(s)&&stateAge(s,sp,t)>=st.staleDays).forEach(s=>flags.push(["c-bad","Stale",s,"In "+esc(s.state||"the same state")+" for "+stateAge(s,sp,t)+" working days this sprint."]));
 const prev=S.sprints.filter(x=>x.start<sp.start);open.forEach(s=>{const n=prev.filter(p=>(p.stories||[]).some(o=>o.id===s.id)).length;if(n)flags.push(["c-bad","Carried over",s,"In "+n+" earlier sprint"+(n>1?"s":"")+"."]);});
 if(sp.committed){const c=new Set(sp.committed);live.filter(s=>!c.has(s.id)).forEach(s=>{const ap=appr(sp,s.id).status;flags.push([ap==="approved"?"c-ok":"c-bad",ap==="approved"?"Added, approved":"Added, no approval",s,"Added "+niceDate(addedFrom(sp,s))+(s.openedBy?" · opened by "+esc(s.openedBy):"")+"."+((pl=>pl?" "+esc(pl)+".":"")(pastLine(sp,s.id,true)))]);});}
 live.filter(s=>!s.pid).forEach(s=>flags.push(["c-warn",s.assignee?"Not on team":"Unassigned",s,s.assignee?esc(s.assignee)+" isn't in your team list. Add them or a name alias.":"Nobody owns this yet."]));
 return flags;}
/* Dashboard → Flags */
function viewFlags(sp){const flags=flagsOf(sp);let h=`<div class="card"><h2>Needs attention <span class="muted small-t">(${flags.length})</span></h2>`;
 if(!flags.length)return h+`<p class="muted" style="margin:0">Nothing flagged.</p></div>`;
 h+=`<div class="scroll"><table><thead><tr><th>Flag</th><th>Story</th><th>Owner</th><th>Detail</th></tr></thead><tbody>`;
 flags.slice(0,60).forEach(([c,l,s,d])=>{const m=member(s.pid);h+=`<tr><td><span class="chip ${c}" style="margin:0">${l}</span></td><td><b>${esc(s.id)}</b> ${esc(s.title)}</td><td>${esc(m?m.name:s.assignee||"–")}</td><td class="small-t">${d}</td></tr>`;});
 return h+`</tbody></table></div></div>`;}

/* Team and leave: teams, people, the leave calendar and sprint percentages */
function viewTeam(){const sp=sprint(),t=today(),top=banner();let h="";const AT=activeT();
 h+=`<div class="card"><h2>Scrum teams</h2>${S.teams.length?`<div class="row" role="group" aria-label="Pick a team">${S.teams.filter(x=>!x.archived||x.id===S.active).map(x=>`<button class="small" aria-pressed="${x.id===S.active}" data-act="pickTeam" data-id="${esc(x.id)}" ${x.id===S.active?'style="border-color:var(--pri);border-width:2px;font-weight:600"':""}>${esc(x.name)} <span class="muted">${x.team.filter(m=>!m.archived).length}</span></button>`).join("")}</div>
  <div class="row" style="margin-top:10px"><label>Name of this team <input data-act="tname" value="${esc(AT?AT.name:"")}" style="width:180px"></label><button class="small" data-act="archiveTeam">${AT&&AT.archived?"Restore this team":"Archive this team"}</button><button class="small danger" data-act="delTeam">Delete permanently…</button></div>
  ${AT&&AT.archived?`<p class="small-t muted">Archived. Its people, sprints, leave, KPIs and retro history are kept, but it's left out of the header, Leadership, dependencies and the report. Restore brings it back.</p>`:""}
  ${S.teams.some(x=>x.archived&&x.id!==S.active)?`<p class="small-t" style="margin-bottom:0">Archived teams: ${S.teams.filter(x=>x.archived&&x.id!==S.active).map(x=>`<button class="small" data-act="pickTeam" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join(" ")} <span class="muted">Open one to see its history or restore it.</span></p>`:""}`:`<p class="muted small-t">Start by naming your first team, such as Payments.</p>`}
  <div class="row" style="margin-top:10px"><label class="sr" for="newTeam">New team name</label><input id="newTeam" placeholder="Platform" style="width:180px"><button data-act="addTeam" ${S.teams.length?"":'class="primary"'}>Add team</button></div></div>`;
 if(!AT)return top+h;
 h+=`<div class="card"><h2>Capacity planning for ${esc(AT.name)}</h2><div class="row" role="radiogroup" aria-label="Capacity planning for ${esc(AT.name)}" aria-describedby="capPlanHint">
  <label><input type="radio" name="capPlan" data-act="noCap" data-k="on" value="on" ${AT.noCap?"":"checked"} ${ro()?"disabled":""}> On</label>
  <label><input type="radio" name="capPlan" data-act="noCap" data-k="off" value="off" ${AT.noCap?"checked":""} ${ro()?"disabled":""}> Off, someone else plans it</label></div>
  <p class="muted small-t" id="capPlanHint" style="margin-bottom:0">${AT.noCap?"Off: Headroom tracks this team's stories, velocity, say/do, scope and blockers, and leaves its capacity out. No leave reminders, no load or over-capacity warnings, and Leadership's capacity figures skip it. Plan next sprint recommends from velocity.":"On: leave, holidays and % on the team set this team's capacity. Turn it off for a team whose people and leave someone else manages, such as another company's team. Its work and delivery still count."}</p></div>`;
 if(!AT.noCap)h+=`<div class="card"><h2>Unplanned work reserve for ${esc(AT.name)}</h2><div class="row"><label>Set aside <input type="number" min="0" max="90" step="5" data-act="reserve" value="${esc(AT.reserve||0)}" style="width:80px"> % of focus hours for incidents and support work</label></div><p class="muted small-t" style="margin-bottom:0">For teams that also run support or operations. The reserve comes off capacity before planning. Log what actually came in under Dashboard → Unplanned work; Headroom suggests a better figure after a few sprints.</p></div>`;
 h+=viewPodSetup(AT);
 h+=`<div class="card"><h2>People in ${esc(AT.name)}</h2><div class="row" style="margin-bottom:10px"><label for="nm" class="sr">Name</label><input id="nm" placeholder="Full name, as in your Scrum tool" style="min-width:240px">
  <label for="rl" class="sr">Role</label><input id="rl" placeholder="Role, e.g. Developer or QA" list="roles" style="width:200px"><button class="primary" data-act="addPerson">Add person</button></div>`;
 const others=S.teams.filter(x=>x.id!==AT.id&&!x.archived);
 /* a person in several teams: their % on each should add up to 100 or less */
 const share=Object.create(null);S.teams.filter(x=>!x.archived).forEach(x=>x.team.filter(p=>!p.archived).forEach(p=>{const k=p.link||p.id,o=share[k]=share[k]||{pct:0,teams:[]};o.pct+=p.pct==null?100:p.pct;o.teams.push(x.name);}));
 if(S.team.length>5)h+=`<div class="row" style="margin-bottom:8px"><label for="pplFind" class="sr">Find a person</label><input id="pplFind" type="search" placeholder="Find a person by name, role or company" style="min-width:280px" value="${esc(PPLFIND)}"><span class="muted small-t" id="pplCount" aria-live="polite"></span></div>`;
 if(S.team.length){h+=`<div class="scroll"><table id="pplTable"><thead><tr><th>Name</th><th>Role</th>${teamPods(AT).length?"<th>POD</th>":""}${on("companies")?"<th>Company</th>":""}<th>Usual % on this team</th>${CALS().length?"<th>Holidays</th>":""}<th>Other names in exports</th><th></th></tr></thead><tbody>`;
  S.team.forEach((m,ix)=>{h+=`<tr data-find="${esc(norm([m.name,m.role,m.company].concat(m.aliases||[]).join(" ")))}" style="${m.archived?"opacity:.6":""}"><td><input aria-label="Name" value="${esc(m.name)}" data-act="pf" data-id="${esc(m.id)}" data-f="name"></td>
   <td><input aria-label="Role" value="${esc(m.role||"")}" data-act="pf" data-id="${esc(m.id)}" data-f="role" list="roles" style="width:140px;${!m.role&&!m.archived?"border-color:var(--warn)":""}" placeholder="Add role">${!m.role&&!m.archived?' <span class="chip c-warn" style="margin:0">check</span>':""}</td>
   ${teamPods(AT).length?`<td>${ro()?esc(podsOf(m,AT).map(p=>p.name).join(", ")||"No POD"):personPods(AT,m)}</td>`:""}
   ${on("companies")?`<td><input aria-label="Company" value="${esc(m.company||"")}" data-act="pf" data-id="${esc(m.id)}" data-f="company" list="companies" placeholder="${ix===0?"Optional":""}" style="width:120px"></td>`:""}
   <td><input aria-label="Percent on team" type="number" min="0" max="100" step="5" value="${esc(m.pct==null?100:m.pct)}" data-act="pf" data-id="${esc(m.id)}" data-f="pct">${(()=>{const o=share[m.link||m.id];return o&&o.teams.length>1&&!m.archived?`<div class="small-t ${o.pct>100?"":"muted"}" ${o.pct>100?'style="color:var(--bad)"':""}>${o.teams.length} teams, ${fmt(o.pct)}% in total${o.pct>100?". Lower it so capacity isn't counted twice.":""}${!ro()&&m.link&&linkMates(AT,m).length?` <button class="small" data-act="unlinkSame" data-id="${esc(m.id)}" aria-label="${esc(m.name)} is not the same person as on ${esc(linkMates(AT,m).map(x=>x.T.name).join(", "))}">Not the same person</button>`:""}</div>`:"";})()}${(()=>{if(ro())return "";const tw=twinsOf(AT,m);return tw.length&&!m.archived?`<div class="small-t" style="color:var(--warn)">Same name on ${esc(tw.map(x=>x.T.name).join(", "))}. <button class="small" data-act="linkSame" data-id="${esc(m.id)}" aria-label="${esc(m.name)} is the same person as on ${esc(tw.map(x=>x.T.name).join(", "))}">Same person</button></div>`:"";})()}</td>
   ${CALS().length?`<td><label class="sr" for="cal-${esc(m.id)}">Holiday calendar for ${esc(m.name)}</label><select id="cal-${esc(m.id)}" data-act="pf" data-id="${esc(m.id)}" data-f="cal" style="width:auto"><option value="">Default</option>${CALS().map(c=>`<option value="${esc(c.id)}"${m.cal===c.id?" selected":""}>${esc(c.name)}</option>`).join("")}</select></td>`:""}
   <td><input aria-label="Aliases" value="${esc((m.aliases||[]).join("; "))}" placeholder="${ix===0?"Rao, Ananya; ananya.r":""}" data-act="pf" data-id="${esc(m.id)}" data-f="aliases"></td>
   <td class="row">${others.length&&!m.archived?`<label class="sr" for="mv-${esc(m.id)}">Team to move ${esc(m.name)} to</label><select class="small" id="mv-${esc(m.id)}" style="width:auto"><option value="">Move to…</option>${others.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("")}</select><button class="small" data-act="movePerson" data-id="${esc(m.id)}" aria-label="Move ${esc(m.name)}">Move</button><button class="small" data-act="copyPerson" data-id="${esc(m.id)}" aria-label="Also add ${esc(m.name)} to that team" title="Keep them here and add them there too, for people who support several teams">Also add</button>`:""}<button class="small" data-act="archive" data-id="${esc(m.id)}">${m.archived?"Restore":"Archive"}</button><button class="small danger" data-act="delPerson" data-id="${esc(m.id)}" title="Delete permanently">Delete…</button></td></tr>`;});
  h+=`</tbody></table></div><datalist id="roles">${["Developer","QA","Tester","Business analyst","Designer","Tech lead","Product Owner","Scrum Master"].map(r=>`<option value="${r}">`).join("")}</datalist><datalist id="companies">${[...new Set(allTeams().flatMap(t=>t.team.map(m=>(m.company||"").trim())).filter(Boolean))].sort().map(c=>`<option value="${esc(c)}">`).join("")}</datalist><p class="muted small-t">Company is optional: fill it in when several companies supply people to the program, and Leadership → Companies compares them. Archive someone who left: past sprints keep their leave, stories and numbers, and Restore brings them back. Delete removes them and their leave everywhere, for good. Use "other names" when an export spells a name differently, separated by semicolons.</p>`;}
 h+=`</div>`;
 if(!sp)return top+h+`<div class="card"><p>Create a sprint to record leave.</p><button class="primary" data-act="go" data-tab="sprint">New sprint</button></div>`;
 /* leave is the everyday job here, so it comes first; team setup follows */
 const adm=h;h=viewPlanned()+viewOutlook();
 h+=leaveGrid(sp,true);
 h+=`<div class="card"><h2>Team events this sprint</h2><p class="muted small-t">Workshops, offsites or town halls that take time from everyone.</p>
  <div class="row"><label class="sr" for="evd">Date</label><input type="date" id="evd" min="${esc(sp.start)}" max="${esc(sp.end)}"><label class="sr" for="evl">What</label><input id="evl" placeholder="Quarterly town hall"><label class="sr" for="evh">Hours</label><input id="evh" type="number" min="0.5" step="0.5" value="2" aria-label="Hours"><span class="small-t muted">hours</span><button data-act="addEvent">Add event</button></div>`;
 (sp.events||[]).forEach((e,i)=>{h+=`<div class="flag">${niceDate(e.date)} · ${esc(e.label)} · ${fmt(e.hours)} h <button class="small danger" data-act="delEvent" data-i="${i}">Remove</button></div>`;});
 h+=`</div>`;
 return S.team.length?top+h+`<p class="sect">Team setup</p>`+adm:top+adm+h;}

const CALS=()=>S.settings.calendars||[];
/* planned leave: dates off entered once on a person, counted in whichever sprint they fall in */
function viewPlanned(){const t0=today(),ppl=activeTeam(),cur=sprint(),t=cur&&cur.start<t0?cur.start:t0;
 /* listed from the start of the current sprint, so leave earlier in this sprint can still be corrected */
 /* leave entered on this person's copy in another team (Also add, Move) shows here too */
 const rows=ppl.flatMap(m=>linked(m).flatMap(p=>(p.leave||[]).filter(x=>x.to>=t).map(x=>({m,x,p})))).filter((r=>{const seen=new Set();return x=>{const k=x.p.id+"|"+x.x.id;if(seen.has(k))return false;seen.add(k);return true;};})()).sort((a,b)=>a.x.from<b.x.from?-1:a.x.from>b.x.from?1:0);
 const past=ppl.reduce((n,m)=>n+(m.leave||[]).filter(x=>x.to<t).length,0),home=p=>(S.teams.find(x=>x.team.includes(p))||{}).name||"";
 const inSprint=x=>S.sprints.filter(sp=>sp.start<=x.to&&sp.end>=x.from).map(sp=>sp.name);
 let h=`<div class="card"><h2>Planned leave</h2><p class="muted small-t">Enter days off as soon as you know them, even for a sprint that doesn't exist yet. They count in whichever sprint they fall in, as Not available or Half day. A mark in the sprint calendar below overrides them. No reason is recorded.</p>`;
 if(!ppl.length)return h+`<p class="muted" style="margin:0">Add people first.</p></div>`;
 h+=`<div class="row"><label for="plWho">Person</label><select id="plWho" style="width:auto">${ppl.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}</select>
  <label for="plFrom">From</label><input type="date" id="plFrom" value="${esc(t0)}"><label for="plTo">To</label><input type="date" id="plTo" value="${esc(t0)}">
  <label class="row" style="gap:4px"><input type="checkbox" id="plHalf"> Half day</label><button data-act="addPlanned">Add leave</button></div>`;
 if(rows.length){h+=`<div class="scroll"><table style="margin-top:10px"><thead><tr><th>Person</th><th>Dates</th><th>Working days</th><th>Sprint</th><th></th></tr></thead><tbody>`;
  rows.slice(0,60).forEach(({m,x,p})=>{const wd=workDaysIn(m,x),sps=inSprint(x),elsewhere=p!==m;
   h+=`<tr><td>${esc(m.name)}${elsewhere?`<div class="muted small-t">entered in ${esc(home(p))}</div>`:""}</td><td>${x.from===x.to?niceDate(x.from):niceDate(x.from)+" to "+niceDate(x.to)}${x.half?" · half day":""}</td><td>${fmt(x.half?wd/2:wd)}</td><td class="small-t">${sps.length?esc(sps.join(", ")):'<span class="muted">No sprint yet</span>'}</td>
   <td><button class="small danger" data-act="delPlanned" data-id="${esc(p.id)}" data-lv="${esc(x.id)}" aria-label="Remove ${esc(m.name)}'s leave from ${esc(niceDate(x.from))}">Remove</button></td></tr>`;});
  h+=`</tbody></table></div>`;}
 else h+=`<p class="muted small-t" style="margin:8px 0 0">No planned leave from ${t<t0?"the start of this sprint":"today"} on.</p>`;
 if(past)h+=`<p class="muted small-t" style="margin:6px 0 0">${past} earlier ${past===1?"entry is":"entries are"} kept for past sprints.</p>`;
 return h+`</div>`;}
/* working days a leave entry covers for one person (their work week, less their own holidays) */
function workDaysIn(m,x){const hol=personHol(m),ww=S.settings.workWeek;let n=0,d=x.from,g=0;while(d<=x.to&&g++<400){if(ww.includes(parseIso(d).getDay())&&!hol[d])n++;d=addDays(d,1);}return n;}
/* the sprint calendar: used on Team and leave and at the top of Dashboard → Capacity */
function leaveGrid(sp,full){const t=today(),days=sprintDays(sp),team=activeTeam(),n=team.length,cals=(S.settings.calendars||[]).length>0;
 /* a day off for one person: their own calendar's holiday (people on the default calendar share the grey columns) */
 const hol=(m,d)=>personHol(m)[d.date]||null;
 let h=`<div class="card"><h2>${full?"Leave and attendance":"Team calendar"} · ${esc(sp.name)}</h2>
  <div class="row brush noprint" role="group" aria-label="What to mark" style="margin-bottom:10px"><span class="small-t muted">Pick, then tap days:</span>
  ${Object.keys(CODES).map(k=>`<button class="small code-${k}" aria-pressed="${brush===k}" data-act="brush" data-k="${k}">${k?TAG[k]+" "+CODES[k]:"Clear"}</button>`).join("")}</div>`;
 if(!n)return h+`<p class="muted" style="margin:0">Add people under Team and leave first.</p></div>`;
 h+=`<div class="scroll"><table class="att"><thead><tr><th class="name">Person</th>${days.map(d=>{const all=team.length&&team.every(m=>hol(m,d));return `<th class="${all?"hol":""} ${d.date===t?"today":""}" title="${esc(all?d.holiday||hol(team[0],d)||"":d.holiday?d.holiday+" (default calendar)":"")}">${dayLabel(d.date)}</th>`;}).join("")}${full?"<th>% this sprint</th>":""}<th>Capacity</th><th></th></tr></thead><tbody>`;
 team.forEach(m=>{h+=`<tr><td class="name">${esc(m.name)}</td>`;
  days.forEach(d=>{const hn=hol(m,d);if(hn){h+=`<td class="hol" title="${esc(hn)}">Hol</td>`;return;}const c=code(sp,m.id,d.date),pl=fromPlan(sp,m.id,d.date);
   h+=`<td class="${d.date===t?"today":""}"><button class="code-${esc(c)}${pl?" planned":""}" data-act="cell" data-id="${esc(m.id)}" data-d="${d.date}"${pl?` title="Planned leave"`:""} aria-label="${esc(m.name+", "+dayLabel(d.date)+": "+(CODES[c]||"")+(pl?" (planned leave)":""))}">${TAG[c]||""}</button></td>`;});
  const ov=sp.pct&&sp.pct[m.id]!=null?sp.pct[m.id]:"";
  if(full)h+=`<td><input type="number" min="0" max="100" step="5" aria-label="Percent this sprint for ${esc(m.name)}" placeholder="${esc(m.pct==null?100:m.pct)}" value="${esc(ov)}" data-act="spct" data-id="${esc(m.id)}" style="width:70px"></td>`;
  h+=`<td style="white-space:nowrap;padding:4px 8px">${fmt(capPts(sp,m))} pts<div class="muted small-t">${fmt(capHours(sp,m))} h</div></td>
  <td><div class="row" style="flex-wrap:nowrap">${t>=sp.start&&t<=sp.end&&!personHol(m)[t]&&S.settings.workWeek.includes(parseIso(t).getDay())?`<button class="small" data-act="offToday" data-id="${esc(m.id)}">${code(sp,m.id,t)==="P"?"Mark available":"Not available today"}</button>`:""}${confirmed(sp,m)?`<span class="chip c-ok" title="Leave confirmed">✓ confirmed</span>`:`<button class="small" data-act="confirmFor" data-id="${esc(m.id)}" title="Confirm ${esc(m.name)}'s leave for this sprint">Confirm</button>`}</div></td></tr>`;});
 /* people available each day; a thin day shows in red */
 h+=`<tr><th class="name">Available</th>${days.map(d=>{const on=team.filter(m=>!hol(m,d)),nd=on.length;if(!nd)return `<td class="hol">–</td>`;const a=sum(on,m=>DAYVAL[code(sp,m.id,d.date)]??1);const low=a<nd*0.6;
   return `<td class="${d.date===t?"today":""}" style="font-size:12px;font-weight:600;${low?"color:var(--bad);background:var(--bad-bg)":""}" title="${esc(fmt(a)+" of "+nd+" people")}">${fmt(a)}/${nd}</td>`;}).join("")}${full?"<td></td>":""}<td style="white-space:nowrap;padding:4px 8px;font-weight:600">${fmt(sum(team,m=>capPts(sp,m)))} pts</td><td class="small-t">${team.filter(m=>confirmed(sp,m)).length}/${n} confirmed</td></tr>`;
 h+=`</tbody></table></div><p class="muted small-t" style="margin-bottom:0">✓ available counts as a full day, ½ half day as half, ✕ not available as zero, and · not marked as available. A dashed outline is planned leave from Team and leave; mark the day to override it. Grey days are public holidays${cals?", from each person's own calendar":""}. The Available row turns red when fewer than 60% of people are in. Each working day gives ${fmt(S.settings.focusHours)} focus hours${S.settings.estimation==="relative"?"; points per hour are learned from finished sprints":"; "+fmt(S.settings.hoursPerPoint)+" hours = 1 point"}.</p></div>`;
 return h;}
/* new sprint and edit sprint forms */
function viewSprintForm(){const t=today();const last=S.sprints.slice().sort((a,b)=>a.end<b.end?1:-1)[0];
 let start=last?addDays(last.end,1):t;const ww=S.settings.workWeek;let g=0;while(!ww.includes(parseIso(start).getDay())&&g++<7)start=addDays(start,1);
 const lm=last&&String(last.name).match(/^(.*?)(\d+)\s*$/),n=lm?null:S.sprints.length+1,nextName=lm?lm[1]+(Number(lm[2])+1):"Sprint "+n;
 return banner()+`<div class="card" style="max-width:560px"><h2>New sprint</h2>
  <div class="grid" style="grid-template-columns:1fr"><label>Name<br><input id="sn" value="${esc(nextName)}" style="width:100%"></label>
  <label>Start date<br><input id="ss" type="date" value="${start}"></label>
  <label>Length in working days<br><input id="sl" type="number" min="1" max="40" value="${esc(S.settings.sprintDays)}"></label>
  <label>Sprint goal (optional)<br><input id="sg" style="width:100%" placeholder="Customers can pay by UPI"></label>
  <p class="muted small-t" id="sEnd"></p>
  ${liveOwnTeams().length>1?`<label><input type="checkbox" id="sAll" checked> Also create it in my other teams (${esc(liveOwnTeams().filter(x=>x!==activeT()).map(x=>x.name).join(", "))}), unless they already have a sprint starting that day</label>`:""}
  <div class="row"><button class="primary" data-act="createSprint">Create sprint</button><button data-act="go" data-tab="dash">Cancel</button></div></div></div>`
 +(sprint()?`<div class="card" style="max-width:560px"><h2>Edit ${esc(sprint().name)}</h2>
  <div class="grid" style="grid-template-columns:1fr"><label>Name<br><input id="en" value="${esc(sprint().name)}" style="width:100%"></label>
  <label>Goal<br><input id="eg" value="${esc(sprint().goal||"")}" style="width:100%"></label>
  <label>End date<br><input id="ee" type="date" value="${esc(sprint().end)}"></label>
  <div class="row"><button data-act="saveSprint">Save changes</button><button data-act="relock">Reset commitment to current stories</button><button class="danger" data-act="delSprint">Delete sprint</button></div>
  <p class="muted small-t">"Reset commitment" treats every story now in the sprint as committed. Use it if you imported before planning was final.</p></div></div>`:"");}

/* Stories: paste or pick an export, map columns, preview, import */
function viewStories(){const sp=sprint(),ALL=combinedOn()&&canSplit();let h=banner();
 if(!sp&&!ALL)return h+`<div class="card"><p>Create a sprint first.</p><button class="primary" data-act="go" data-tab="sprint">New sprint</button></div>`;
 h+=`<div class="card"><h2>${ALL?"Paste the program's stories export: it's split across your teams":`Paste your stories export into ${esc(sp.name)}`}</h2>${ALL?`<p class="small-t">Each story goes to the team its assignee is on, into that team's current sprint. You see the count for each team before anything is imported.</p>`:""}
  <p class="small-t muted">In ServiceNow, open the story list for this sprint, show these columns: Number, Short description, Assigned to, Points, State, Sprint, Closed, Updated. Then right-click a column header → Export → CSV, or select the rows in Excel and copy. Jira and Azure DevOps exports work too.</p>
  <p class="small-t"><b>Export date:</b> after you pull the report, add a column called <i>Export date</i> with the day you pulled it (the same date on every row). Headroom reads it and treats the stories as that day's data, so an export from the sprint's first day counts as day one. Without the column, set the date below.</p>
  <p class="small-t"><b>Several teams in one export:</b> set up each team and its people under Team and leave, then pick <i>Split across my teams</i> in the next step. Each story goes to the team its assignee is on. Or, if the export has a module or team column (for example ITSM, ITOM), paste it into each team's sprint and pick its module.</p>
  <p class="small-t"><b>Custom fields:</b> if your tool uses a custom field or a drop-down for points, state or blocked, check the preview before importing. Labels with a number, such as <i>Med (4)</i>, are read as that number; other labels can be set under Settings → States. Anything Headroom still can't read is best fixed in Excel before you paste.</p>
  <label class="sr" for="paste">Export data</label><textarea id="paste" placeholder="Paste rows here, header row included"></textarea>
  <div class="row" style="margin-top:8px"><label>This export was taken on <input type="date" id="asof" aria-describedby="asofHint" value="${esc(IMPORT_ASOF||(importDraft&&importDraft.fileDate)||today())}" max="${esc(today())}"></label><span class="muted small-t" id="asofHint">Change it when you load an older export, such as the one from the sprint's first day, so Headroom treats it as that day's data.</span></div>
  <div class="row" style="margin-top:8px"><label class="btn">Or choose a CSV file<input type="file" id="file" accept=".csv,.tsv,.txt" class="sr"></label>
  <label>Tool <select id="preset"><option value="">Detect</option><option value="servicenow">ServiceNow</option><option value="jira">Jira</option><option value="ado">Azure DevOps</option></select></label>
  <button class="primary" data-act="readPaste">Read data</button></div></div>`;
 if(importDraft){const d=importDraft;
  h+=`<div class="card"><h2>Check the columns</h2><p class="small-t muted">${d.table.rows.length} rows found. Fields with * are needed.</p><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">`;
  FIELDS.forEach(([k,l,req])=>{h+=`<label>${l}${req?" *":""}<br><select data-act="map" data-k="${k}" style="width:100%"><option value="-1">(none)</option>${d.table.headers.map((x,i)=>`<option value="${i}" ${d.map[k]===i?"selected":""}>${esc(x)}</option>`).join("")}</select></label>`;});
  h+=`</div>`;
  if(canSplit())h+=`<fieldset class="row" style="border:0;padding:0;margin:10px 0 0"><legend class="small-t"><b>Which team gets these stories?</b></legend>
   <label><input type="radio" name="splitMode" data-act="splitMode" value="one" ${d.split?"":"checked"}> All into ${esc((activeT()||{}).name||"this team")}'s ${esc(sp.name)}</label>
   <label><input type="radio" name="splitMode" data-act="splitMode" value="split" ${d.split?"checked":""}> Split across my teams by who's on them</label></fieldset>`;
  if(d.map.sprint>=0){const vals=[...new Set(d.table.rows.map(r=>(r[d.map.sprint]||"").trim()))].filter(Boolean);if(vals.length>1)h+=`<p><label>Only rows where Sprint is <select data-act="sprintVal"><option value="">${d.split?"(each team's own sprint)":"(all rows)"}</option>${vals.map(v=>`<option ${d.sprintVal===v?"selected":""}>${esc(v)}</option>`).join("")}</select></label></p>`;}
  if(d.map.module>=0&&!d.split){const vals=[...new Set(d.table.rows.map(r=>(r[d.map.module]||"").trim()))].filter(Boolean).sort();if(vals.length>1)h+=`<p><label>Only rows where Team or module is <select data-act="moduleVal"><option value="" ${d.moduleVal?"":"selected"}>Choose…</option><option value="*" ${d.moduleVal==="*"?"selected":""}>All modules</option>${vals.map(v=>`<option value="${esc(v)}" ${d.moduleVal===v?"selected":""}>${esc(v)}</option>`).join("")}</select></label> <span class="muted small-t">Paste the same export into each team's sprint and pick its module here. Headroom remembers the choice for ${esc((activeT()||{}).name||"this team")}.</span></p>`;}
  if(d.fileDate)h+=`<p class="small-t">Export date from the file: <b>${esc(niceDate(d.fileDate))}</b>. ${IMPORT_ASOF&&IMPORT_ASOF!==d.fileDate?"Using the date you set instead: <b>"+esc(niceDate(IMPORT_ASOF))+"</b>.":"The stories are imported as that day's data."}</p>`;
  const missing=FIELDS.filter(f=>f[2]&&d.map[f[0]]<0).map(f=>f[1]);
  const needMod=!d.split&&d.map.module>=0&&!d.moduleVal&&new Set(d.table.rows.map(r=>(r[d.map.module]||"").trim()).filter(Boolean)).size>1;
  if(missing.length)h+=`<div class="err">Choose a column for: ${esc(missing.join(", "))}.</div>`;
  else if(needMod)h+=`<div class="err">This export has several modules. Pick the one for ${esc((activeT()||{}).name||"this team")} above, or All modules, before importing.</div>`;
  else if(d.split)h+=viewSplit(d);
  else{const prev=buildStories(d);const un=[...new Set(prev.filter(s=>s.assignee&&!s.pid).map(s=>s.assignee))];
   h+=`<p class="small-t">${prev.length} stories · ${fmt(sum(prev,s=>s.points))} points${d.map.closed<0?" · no Closed column, so the burndown builds up from each paste (paste daily)":""}${prev.some(s=>isBlocked(s))?" · "+prev.filter(s=>isBlocked(s)).length+" blocked":""}.</p>`;
   {const bad=[...new Set(prev.filter(s=>s.rawPoints).map(s=>s.rawPoints))];if(bad.length)h+=`<div class="err">Couldn't read the points on ${prev.filter(s=>s.rawPoints).length} stor${prev.filter(s=>s.rawPoints).length===1?"y":"ies"}: ${bad.slice(0,6).map(x=>"“"+esc(x)+"”").join(", ")}. Add each label with its points under Settings → States → Point labels (for example <i>Large=13</i>), or fix the column in Excel before pasting. Until then they count as unpointed.</div>`;}
   const firstTeam=!S.team.length;
   if(un.length)h+=`<div class="note"><b>${firstTeam?"Your team, from this export":"New names in this export"}</b><br><span class="small-t">${firstTeam?"Everyone assigned a story is ticked and will be added when you import. Untick anyone who isn't on this team, such as someone from another team who picked up one story.":"Ticked people join the team when you import. Unticked names are remembered and stay unticked next time."}</span>
    <div class="row" style="margin-top:6px">${un.map(n=>`<label class="chip" style="margin:0;cursor:pointer"><input type="checkbox" data-act="pickNew" data-n="${esc(n)}" ${isSkipped(n)?"":"checked"}> ${esc(niceName(n))}</label>`).join("")}</div>
    <span class="small-t muted">Roles and % on the team are left for you to fill in and check under Team and leave. The export only names people who have a story, so add anyone missing there too (QA who only test, people on leave, new joiners).</span></div>`;
   {const W=importChecks(d,prev,sp);if(W.length)h+=`<div class="chk" role="note"><b>Check before importing</b><ul>${W.map(w=>`<li>${esc(w.t)}${w.id?` <button class="small" data-act="importSwitch" data-id="${esc(w.id)}">Switch to ${esc(w.name)}</button>`:""}</li>`).join("")}</ul><span class="small-t">Importing replaces ${esc(sp.name)}'s stories. If this is right, go ahead.</span></div>`;}
   h+=`<h3>Preview</h3><div class="scroll"><table><thead><tr><th>ID</th><th>Title</th><th>Assigned to</th><th>Points</th><th>State</th><th>Closed</th></tr></thead><tbody>${prev.slice(0,8).map(s=>`<tr><td>${esc(s.id)}</td><td>${esc(s.title)}</td><td>${esc(s.assignee)}${s.assignee&&!s.pid?' <span class="chip c-warn">?</span>':""}</td><td>${fmt(s.points)}</td><td>${esc(s.state)}</td><td>${esc(s.closed)}</td></tr>`).join("")}</tbody></table></div>
   <div class="row" style="margin-top:10px"><button class="primary" data-act="doImport">Import ${prev.length} stories${(()=>{const k=un.filter(n=>!isSkipped(n)).length;return k?" and add "+k+" "+(k===1?"person":"people"):"";})()}</button><button data-act="cancelImport">Cancel</button></div>
   <p class="muted small-t">Importing replaces this sprint's stories with the new export and keeps the history the charts need.</p>`;}
  h+=`</div>`;}
 if(ALL)return h+viewAllStories();
 const live=sp.stories||[];
 if(live.length){h+=`<div class="card"><h2>Stories in ${esc(sp.name)} <span class="muted small-t">(${live.length}, last import ${sp.importedAt?new Date(sp.importedAt).toLocaleString():""})</span></h2><div class="scroll"><table><thead><tr><th>ID</th><th>Title</th><th>Owner</th><th>Points</th><th>State</th><th>Closed</th></tr></thead><tbody>`;
  live.forEach(s=>{const m=member(s.pid);const st=stState(s),pl=pastLine(sp,s.id);h+=`<tr><td>${esc(s.id)}</td><td>${esc(s.title)}${pl?`<div class="muted small-t">${esc(pl)}</div>`:""}</td><td>${esc(m?m.name:s.assignee||"–")}</td><td>${fmt(s.points)}</td><td>${esc(s.state)}${st==="done"?' <span class="chip c-ok">done</span>':st==="cancel"?' <span class="chip">not counted</span>':""}</td><td>${esc(doneDate(s)||"")}</td></tr>`;});
  h+=`</tbody></table></div></div>`;}
 return h;}

/* Trends: KPIs and charts over sprints */
function viewTrends(){let h=banner();const sps=S.sprints.filter(s=>(s.stories||[]).length).sort((a,b)=>a.start<b.start?-1:1).slice(-6);
 if(!sps.length)return h+`<div class="card empty"><h2>No sprint data yet</h2><p>Trends appear once sprints have stories imported.</p></div>`;
 const hpp=S.settings.hoursPerPoint,capOff=noCap();
 const data=sps.map(sp=>{const team=S.team.filter(m=>!m.archived||(sp.stories||[]).some(s=>s.pid===m.id));const cap=capOff?0:sum(team,m=>capPts(sp,m)),capH=capOff?0:sum(team,m=>capHours(sp,m));
  const c=committedPts(sp),d=donePts(sp),all=sum(liveStories(sp),s=>s.points),sc=scope(sp),sp2=spill(sp);
  return {sp,cap,capH,c,d,all,sc,spill:sp2,sd:sayDo(sp),fin:sprintStatus(sp)==="finished",n:liveStories(sp).filter(s=>stState(s)==="done").length,
   off:lostHours(sp,"P")+lostHours(sp,"HD")/2,focus:capH?d*hpp/capH:null};});
 const fin=data.filter(x=>x.fin),avg=(arr,f)=>arr.length?sum(arr,f)/arr.length:null;
 const v=fin.map(x=>x.d),vAvg=avg(fin,x=>x.d),sd=v.length>1?Math.sqrt(sum(v,x=>(x-vAvg)**2)/(v.length-1)):null;
 const tile=(l,val,sub,bad)=>`<div class="metric"><div class="l">${l}</div><div class="v" ${bad?'style="color:var(--bad)"':""}>${val}</div><div class="s">${sub}</div></div>`;
 const sdAvg=avg(fin.filter(x=>x.sd!=null),x=>x.sd),spAvg=avg(fin,x=>x.spill.rate),scAvg=avg(data,x=>x.sc.pct),unAvg=avg(data,x=>x.sc.unPts);
 h+=`<p class="muted small-t">Last ${data.length} sprint${data.length>1?"s":""} with stories (${fin.length} finished). Averages use finished sprints unless marked otherwise.</p><div class="grid metrics k4">
  ${tile("Velocity",vAvg==null?"–":fmt(vAvg)+" pts",sd==null?"points done per sprint":"± "+fmt(sd)+" between sprints")}
  ${tile("Next sprint forecast",vAvg==null?"–":fmt(Math.max(0,vAvg-(sd||0)))+"–"+fmt(vAvg+(sd||0))+" pts","velocity ± one standard deviation")}
  ${tile("Say/do ratio",pctTxt(sdAvg),"committed points that got done",tSayDo(sdAvg)==="bad")}
  ${tile("Spillover rate",pctTxt(spAvg),"planned points left open at sprint end",tSpill(spAvg)==="bad")}
  ${tile("Scope added",pctTxt(scAvg),"of commitment, added mid-sprint (all sprints)",scAvg!=null&&scAvg>0.1)}
  ${tile("Unapproved additions",unAvg==null?"–":fmt(unAvg)+" pts","per sprint, no approval recorded (all sprints)",unAvg>0)}
  ${capOff?tile("Capacity planning","Off","no capacity or focus factor for this team"):tile("Focus factor",pctTxt(avg(fin,x=>x.focus)),"points done × "+hpp+" h ÷ capacity hours · "+fmt(avg(data,x=>x.off)||0)+" h of leave a sprint")}
  ${tile("Sprint goals met",(()=>{const g=goalStats(data.map(x=>x.sp));return g.n?g.met+" of "+g.n:"–";})(),"recorded at sprint review")}</div>`;
 const P={};P.overview=`<div class="grid two"><div class="card"><h2>Velocity: committed vs. done</h2>${barChart((capOff?[]:[{name:"Capacity",vals:data.map(x=>x.cap),color:"var(--line)"}]).concat([{name:"Committed",vals:data.map(x=>x.c),color:"var(--pri)"},{name:"Done",vals:data.map(x=>x.d),color:"var(--ok-fill)"}]),data.map(x=>x.sp.name),{label:"Velocity chart"})}</div>
  <div class="card"><h2>Predictability</h2>${lineChart([{name:"Say/do %",pts:data.map(x=>x.sd==null||!x.fin?null:Math.round(x.sd*100)),color:"var(--pri)"},{name:"Spillover %",pts:data.map(x=>x.spill?Math.round(x.spill.rate*100):null),color:"var(--bad-fill)"},{name:"Planned as % of capacity",pts:data.map(x=>x.cap?Math.round(x.all/x.cap*100):null),color:"var(--sec)"}],data.map(x=>x.sp.name),{label:"Predictability chart"})}
  <p class="muted small-t" style="margin-bottom:0">Plans well above 100% of capacity with falling say/do mean the team is over-committing.</p></div>
  </div>`;P.sources=`<div class="grid two"><div class="card"><h2>Scope change per sprint</h2>${barChart([{name:"Added, approved",vals:data.map(x=>x.sc.aPts-x.sc.unPts),color:"var(--pri)"},{name:"Added, no approval",vals:data.map(x=>x.sc.unPts),color:"var(--bad-fill)"},{name:"Taken out or cancelled",vals:data.map(x=>x.sc.remPts),color:"var(--sec)"}],data.map(x=>x.sp.name),{label:"Scope change chart"})}</div>
  <div class="card"><h2>In points</h2><div class="scroll"><table><thead><tr><th scope="col">Sprint</th><th scope="col">Committed</th><th scope="col">Added</th><th scope="col">No approval</th><th scope="col">Taken out or cancelled</th><th scope="col">Added, % of commitment</th></tr></thead><tbody>
  ${data.slice().reverse().map(x=>`<tr><td>${esc(x.sp.name)}</td><td>${fmt(x.c)}</td><td>${fmt(x.sc.aPts)}</td><td>${x.sc.unPts?`<span style="color:var(--bad)">${fmt(x.sc.unPts)}</span>`:"0"}</td><td>${fmt(x.sc.remPts)}</td><td>${pctTxt(x.sc.pct)}</td></tr>`).join("")}</tbody></table></div></div></div>`;
 P.spill=`<div class="grid two"><div class="card"><h2>Spillover per sprint</h2>${barChart([{name:"Points left open",vals:data.map(x=>x.spill?x.spill.pts:0),color:"var(--bad-fill)"}],data.map(x=>x.sp.name),{label:"Spillover chart"})}</div>
  <div class="card"><h2>In points</h2><div class="scroll"><table><thead><tr><th scope="col">Sprint</th><th scope="col">Planned</th><th scope="col">Done</th><th scope="col">Left open</th><th scope="col">Spillover rate</th></tr></thead><tbody>
  ${data.slice().reverse().map(x=>`<tr><td>${esc(x.sp.name)}${x.fin?"":' <span class="muted small-t">running</span>'}</td><td>${fmt(x.all)}</td><td>${fmt(x.d)}</td><td>${x.fin&&x.spill?fmt(x.spill.pts):"–"}</td><td>${x.fin&&x.spill?pctTxt(x.spill.rate):"–"}</td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">Spillover counts once a sprint has ended.</p></div></div>`;
 /* who adds work mid-sprint */
 const by=Object.create(null);data.forEach(x=>x.sc.a.forEach(st=>{const k=st.openedBy||"(not in export)";const r=by[k]=by[k]||{n:0,pts:0,ok:0,no:0,none:0,sprints:new Set()};const ap=appr(x.sp,st.id).status;
  r.n++;r.pts+=st.points;r.sprints.add(x.sp.name);if(ap==="approved")r.ok+=st.points;else if(ap==="rejected")r.no+=st.points;else r.none+=st.points;}));
 const byRows=Object.entries(by).sort((a,b)=>(b[1].none+b[1].no)-(a[1].none+a[1].no)||b[1].pts-a[1].pts);
 P.sources+=`<div class="card"><h2>Where mid-sprint work comes from</h2>`;
 P.sources+=byRows.length?`<div class="scroll"><table><thead><tr><th>Opened by</th><th>Stories</th><th>Points</th><th>Approved</th><th>Not approved</th><th>No approval recorded</th><th>Sprints</th></tr></thead><tbody>${byRows.map(([k,r])=>`<tr><td>${esc(k)}</td><td>${r.n}</td><td>${fmt(r.pts)}</td><td>${fmt(r.ok)}</td><td ${r.no?'style="color:var(--bad)"':""}>${fmt(r.no)}</td><td ${r.none?'style="color:var(--bad)"':""}>${fmt(r.none)}</td><td>${r.sprints.size}</td></tr>`).join("")}</tbody></table></div>`:`<p class="muted">No stories were added after a sprint started.</p>`;
 P.sources+=`<p class="muted small-t" style="margin-bottom:0">Needs the "Opened by" column in the export. Use it to find where unplanned work comes from (a stakeholder, the support queue, the team itself) and agree an intake rule, not to blame individuals.</p></div>`;
 /* per person */
 const ppl=S.team.map(m=>{let c=0,cd=0,sp=0,ad=0,done=0;data.forEach(x=>{const cs=new Set(x.sp.committed||[]);liveStories(x.sp).filter(s=>s.pid===m.id).forEach(s=>{const dn=stState(s)==="done";
   if(dn)done+=s.points;if(cs.has(s.id)){if(x.fin){c+=s.points;if(dn)cd+=s.points;}}else ad+=s.points;if(x.fin&&!dn)sp+=s.points;});if(x.fin&&dayOneBase())takenOut(x.sp).forEach(o=>{if(o.pid===m.id)c+=o.points;});});return {m,c,cd,sp,ad,done};}).filter(r=>r.c||r.ad||r.done);
 P.people=`<div class="card"><h2>By person</h2><div class="scroll"><table><thead><tr><th>Person</th><th>Done</th><th>Committed (finished sprints)</th><th>Say/do</th><th>Spilled over</th><th>Mid-sprint work given to them</th></tr></thead><tbody>
  ${ppl.map(r=>`<tr><td>${esc(r.m.name)}${r.m.archived?' <span class="chip">archived</span>':""}</td><td>${fmt(r.done)}</td><td>${fmt(r.c)}</td><td>${r.c?pctTxt(r.cd/r.c):"–"}</td><td>${fmt(r.sp)}</td><td>${fmt(r.ad)}</td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">This view is for the team and its Scrum Master. It isn't shown on the Leadership tab or in the report. Low say/do for one person usually means too much was put on their plate or they caught the mid-sprint work. Read it alongside the last column and their leave.</p></div>`;
 /* repeat spillovers */
 const all=S.sprints.slice().sort((a,b)=>a.start<b.start?-1:1);const seen=Object.create(null);all.forEach(sp=>{if(sprintStatus(sp)!=="finished")return;liveStories(sp).filter(s=>stState(s)==="open").forEach(s=>{const r=seen[s.id]=seen[s.id]||{s,n:0,last:sp.name};r.n++;r.last=sp.name;r.s=s;});});
 const rep=Object.values(seen).sort((a,b)=>b.n-a.n).slice(0,15);
 P.spill+=`<div class="card"><h2>Stories that keep spilling over</h2>${rep.length?`<div class="scroll"><table><thead><tr><th>Story</th><th>Points</th><th>Owner</th><th>Sprints spilled</th><th>Last</th></tr></thead><tbody>${rep.map(r=>{const m=member(r.s.pid);return `<tr><td><b>${esc(r.s.id)}</b> ${esc(r.s.title)}</td><td>${fmt(r.s.points)}</td><td>${esc(m?m.name:r.s.assignee||"–")}</td><td ${r.n>1?'style="color:var(--bad)"':""}>${r.n}</td><td>${esc(r.last)}</td></tr>`;}).join("")}</tbody></table></div><p class="muted small-t" style="margin-bottom:0">A story that spills twice is usually too big or blocked. Split it or raise the blocker.</p>`:`<p class="muted" style="margin:0">Nothing has spilled over yet.</p>`}</div>`;
 P.table=`<div class="card"><h2>Sprint by sprint</h2><div class="scroll"><table><thead><tr><th>Sprint</th><th>Capacity</th><th>Committed</th><th>Added (no approval)</th><th>Taken out or cancelled</th><th>Re-estimates</th><th>Done</th><th>Stories done</th><th>Say/do</th><th>Spillover</th><th>Goal</th><th>Hours off</th></tr></thead><tbody>
  ${data.slice().reverse().map(x=>`<tr><td>${esc(x.sp.name)}<div class="muted small-t">${niceDate(x.sp.start)}–${niceDate(x.sp.end)}</div></td><td>${capOff?'<span class="muted">off</span>':fmt(x.cap)}</td><td>${fmt(x.c)}</td><td>${fmt(x.sc.aPts)} (${fmt(x.sc.unPts)})</td><td>${fmt(x.sc.remPts)}</td><td>${x.sc.reDelta>0?"+":""}${fmt(x.sc.reDelta)}</td><td>${fmt(x.d)}</td><td>${x.n}</td><td>${pctTxt(x.sd)}</td><td>${x.spill?fmt(x.spill.pts)+" pts ("+pctTxt(x.spill.rate)+")":"in progress"}</td><td>${x.sp.goalStatus?`<span class="chip ${GOALC[x.sp.goalStatus]}" style="margin:0">${GOAL[x.sp.goalStatus]}</span>`:"–"}</td><td>${fmt(x.off)}</td></tr>`).join("")}</tbody></table></div></div>`;
 P.table+=`<details class="card"><summary style="cursor:pointer;font-weight:600">How each KPI is calculated</summary><div class="small-t"><p>The full list, with worked examples, is under <button class="small" data-act="helpCalc">Help → Calculations</button>.</p>
  <p>Committed: stories in the sprint at the first paste (or created on or before the start date, when the export has a Created column). "Reset commitment" in the sprint settings changes it.</p>
  <p>Velocity: points of stories in a "done" state at the end of the sprint. Forecast: average velocity plus or minus one standard deviation.</p>
  <p>Say/do: committed points done ÷ committed points. Stories added mid-sprint don't count, so pulling in extra work can't inflate it.</p>
  <p>Spillover rate: points still open at the end ÷ all planned points (committed plus added).</p>
  <p>Scope added: points of stories not in the commitment ÷ committed points. An addition counts as approved only when marked Approved on the dashboard.</p>
  <p>Committed: the stories in the sprint when the commitment was set, at their current points, including any taken out or cancelled since (at the points they had). A story that moved to another team with its person counts in that team. Settings → Health rules can switch say/do to count only what is left.</p><p>The Taken out or cancelled column counts every story that left, committed or added, including one that later came back. The commitment counts only committed stories that are still out.</p><p>Taken out or cancelled, and re-estimated: found by comparing each paste with the one before, so they need at least two pastes during the sprint.</p>
  <p>Focus factor: points done × hours per point ÷ capacity hours. Under 100% means estimates ran over or capacity was lost to unplanned work.</p>
  <p>Hours off: days off × focus hours × % on team, plus half of that for half days.</p><p>Red values: say/do under 80%, spillover over 15%, scope added over 10% of the commitment, or any unapproved additions. These are starting points; agree your own with the team.</p></div></details>`;
 h+=subnav("trends",[["overview","Overview"],["sources","Where work comes from"],["people","People"],["spill","Spillover"],["lead","Lead time"],["removed","Taken out"],["table","Sprint table and formulas"]]);
 if(sub.trends==="lead")P.lead=viewLeadTime();if(sub.trends==="removed")P.removed=viewRemovedLog();
 h+=P[sub.trends]||P.overview;
 return h;}

/* Settings: name, sharing, watched files, colours, capacity rules, privacy, history, backup and About */
function viewSettings(){const st=S.settings;const wdN=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];let h=banner();const PL=st.palette;
 h+=`<div class="card"><h2>Features</h2><p class="small-t" style="margin-top:0">Switch on what your team uses. Off only hides a feature: its data stays and comes back when you switch it on.</p><div class="feat">${FEATURES.map(([k,l,d])=>`<label class="featrow"><input type="checkbox" data-act="feature" data-k="${k}" ${on(k)?"checked":""}><span><b>${esc(l)}</b><span class="small-t">${esc(d)}</span></span></label>`).join("")}</div>
  <p style="margin-bottom:0"><button class="small" data-act="wizAgain">Run the setup guide again</button></p></div>`;
 h+=`<div class="card"><h2>You</h2><label>Your name <input data-act="myName" value="${esc(me())}" placeholder="Shown in the change history" style="width:220px"></label><p class="muted small-t" style="margin-bottom:0">Kept in this browser only. When your team shares a file, your changes and approvals are recorded under this name.</p></div>`;
 h+=`<div class="card"><h2>Other teams' files (read-only)</h2><p class="small-t">For leaders, Scrum of Scrums and teams that depend on each other. Add another team's shared file and its teams appear on the Leadership tab, in Dependencies, Epics and Risks, and in the report. You can also raise dependencies on those teams and answer their requests; your answers are saved in your own file, where they can see them if they watch yours. Headroom never writes to a watched file.</p>
  ${!canShare()?`<p class="small-t muted" style="margin:0">Needs Chrome or Edge on a computer.</p>`:`${EXT.length?`<div class="scroll"><table><thead><tr><th>File</th><th>Teams</th><th>Read</th><th></th></tr></thead><tbody>${EXT.map(e=>`<tr><td>${esc(e.name)}</td><td>${e.teams?(e.teams.map(t=>esc(t.name)+(extTeams().includes(t)?"":' <span class="muted small-t">(also in your data or another file, not shown twice)</span>')).join(", ")||"none"):"–"}</td><td ${e.err?'style="color:var(--bad)"':""}>${e.blocked?"needs permission":e.err?esc(e.err):e.at?esc(new Date(e.at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})):"–"}</td><td><button class="small danger" data-act="watchRemove" data-id="${esc(e.id)}">Stop watching</button></td></tr>`).join("")}</tbody></table></div>`:""}
  <div class="row" style="margin-top:8px"><button ${EXT.length?"":'class="primary"'} data-act="watchAdd">Add a team's file</button>${EXT.length?`<button data-act="watchNow">Read them now</button>`:""}${EXT.some(e=>e.blocked)?`<button class="primary" data-act="watchReconnect">Reconnect</button>`:""}</div>
  <p class="muted small-t" style="margin-bottom:0">Watched files are re-read every 30 seconds while this window is open. Leadership shows names only if both this copy and the team's own file allow it. If a watched file can't be read, its teams show their last copy, marked as such.</p>`}</div>`;
 h+=`<div class="card"><h2>Where your data lives</h2><p class="small-t" style="margin:0">${SYNC.fh?"In the shared file <b>"+esc(SYNC.fh.name)+"</b>, with a copy in this browser.":SYNC.saved?"In the shared file <b>"+esc(SYNC.saved.name)+"</b>, not connected right now. Click Reconnect next to the title.":"In this browser on this computer only."}</p></div>`;
 h+=`<div class="card"><h2>Share with your team</h2>`;
 if(!canShare())h+=`<p class="small-t">Sharing needs Chrome or Edge on a computer. In this browser Headroom works for you alone; use Download backup to pass data on.</p>`;
 else if(SYNC.fh)h+=`<p class="small-t">Synced with <b>${esc(SYNC.fh.name)}</b>${SYNC.state==="ok"?", last checked "+new Date(SYNC.at).toLocaleTimeString():""}. Changes from anyone using this file appear within about 15 seconds, once OneDrive or SharePoint has synced it.</p>
  <div class="row"><button data-act="shareNow">Sync now</button><button class="danger" data-act="shareStop">Stop sharing on this computer</button></div>`;
 else h+=`<p class="small-t">Keep the team's data in one file inside a OneDrive, SharePoint or other synced folder. Everyone opens Headroom and points it at that file. Leave, approvals and pasted stories then show up for everyone within about 15 seconds of syncing. Only people with access to the folder can see the data.</p>
  <ol class="small-t"><li>One person: Create shared file, and save it in the team's synced folder.</li><li>Everyone else: Open shared file, and pick that file. Chrome or Edge asks once for permission to edit it.</li><li>After a restart, click Reconnect in the header.</li></ol>
  <div class="row">${SYNC.saved?`<button class="primary" data-act="shareReconnect">Reconnect to ${esc(SYNC.saved.name)}</button>`:""}<button ${SYNC.saved?"":'class="primary"'} data-act="shareCreate">Create shared file</button><button data-act="shareOpen">Open shared file</button></div>
  <p class="muted small-t" style="margin-bottom:0">If two people change the same field at the same moment, the later save wins; everything else merges. Keep backups now and then.</p>`;
 h+=`</div>`;
 h+=`<div class="card"><h2>Colours</h2><p class="muted small-t">Pick a preset or enter your brand colours. Where a colour is too light or too dark to read, Headroom adjusts its shade for text so contrast stays at WCAG AA (4.5:1).</p>
  <div class="row">${Object.entries(PALETTES).map(([k,p])=>`<button data-act="palPreset" data-k="${k}">${swatches(p)} ${esc(p.name)}</button>`).join("")}</div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));margin-top:14px">${PSLOTS.map(([k,l,d])=>`<div><label for="pal-${k}">${l}</label><div class="row"><input type="color" id="pal-${k}" data-act="pal" data-k="${k}" value="${esc(PL[k])}"><input data-act="palHex" data-k="${k}" value="${esc(PL[k].toUpperCase())}" style="width:100px" aria-label="${l} hex code"></div><div class="muted small-t">${d}</div></div>`).join("")}</div>
  <div class="row" style="margin-top:12px"><button class="primary">Primary button</button><span class="chip c-acc">Selected</span><span class="chip c-bad">Over capacity</span><span class="chip c-ok">Done</span><span style="color:var(--accent)">Link text</span></div></div>`;
 h+=`<div class="card"><h2>How capacity is counted</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
  <label>Focus hours per working day<br><input type="number" min="1" max="12" step="0.5" data-act="set" data-k="focusHours" value="${esc(st.focusHours)}"><div class="muted small-t">Time for sprint work after meetings, email and interruptions.</div></label>
  <label>Hours per story point<br><input type="number" min="0.5" step="0.5" data-act="set" data-k="hoursPerPoint" value="${esc(st.hoursPerPoint)}"></label>
  <label>Default sprint length (working days)<br><input type="number" min="1" max="40" data-act="set" data-k="sprintDays" value="${esc(st.sprintDays)}"></label>
  <label>Scrum event hours per person per sprint<br><input type="number" min="0" step="0.5" data-act="set" data-k="ceremonyHours" value="${esc(st.ceremonyHours)}"><div class="muted small-t">Leave at 0 if focus hours already allow for planning, stand-ups, review and retro.</div></label>
  <label>Flag a story as stale after (working days in the same state this sprint)<br><input type="number" min="1" data-act="set" data-k="staleDays" value="${esc(st.staleDays)}"></label>
  <label>Dates like 03/04/2027 mean<br><select data-act="set" data-k="dateOrder"><option value="DMY" ${st.dateOrder==="DMY"?"selected":""}>3 April (day first)</option><option value="MDY" ${st.dateOrder==="MDY"?"selected":""}>March 4 (month first)</option></select></label></div>
  <h3>How your team sizes work</h3><div class="row"><label><input type="radio" name="est" data-act="estimation" value="hours" ${st.estimation!=="relative"?"checked":""}> Points stand for hours (1 point = ${fmt(st.hoursPerPoint)} hours)</label><label><input type="radio" name="est" data-act="estimation" value="relative" ${st.estimation==="relative"?"checked":""}> Relative points, no fixed hours</label></div>
  <p class="muted small-t">${st.estimation==="relative"?(learnedRate()?"Headroom has learned about "+fmt(pointsPerHour()*st.focusHours*st.sprintDays)+" points per full person-sprint from this team's finished sprints, and turns hours into points at that rate.":"Until this team has a finished sprint, Headroom uses hours per point as a starting guess."):"Your team agrees what a point is worth in hours. Pick relative points if your team sizes stories against each other and never converts to hours; Headroom then learns the rate from finished sprints."}</p>
  <h3>Working week</h3><div class="row">${wdN.map((n,i)=>`<label><input type="checkbox" data-act="ww" data-i="${i}" ${st.workWeek.includes(i)?"checked":""}> ${n}</label>`).join("")}</div>
  <h3>States</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))"><label>Count as done<br><input style="width:100%" data-act="set" data-k="doneStates" value="${esc(st.doneStates)}"></label>
  <label>Waiting for or in test<br><input style="width:100%" data-act="set" data-k="testStates" value="${esc(st.testStates)}"></label>
  <label>Share of a story in test that still counts against its developer, in %<br><input type="number" min="0" max="100" step="5" style="width:100px" data-act="set" data-k="testShare" value="${esc(st.testShare==null?15:st.testShare)}"><span class="muted small-t" style="display:block">For fixes that come back from testing. 0 frees the developer completely once a story reaches test; a story sent back to in progress counts in full again.</span></label>
  <label>Blocked<br><input style="width:100%" data-act="set" data-k="blockedStates" value="${esc(st.blockedStates)}"></label>
  <label>Point labels, for a points field that's a drop-down<br><input style="width:100%" data-act="set" data-k="pointLabels" value="${esc(st.pointLabels)}" placeholder="Trivial=1; Low=2; Med=4; High=8"></label>
  <label>Don't count at all<br><input style="width:100%" data-act="set" data-k="cancelStates" value="${esc(st.cancelStates)}"></label></div><p class="muted small-t">Comma separated, matched to the State column. Anything else counts as open.</p></div>`;
 h+=`<div class="card"><h2>Public holidays</h2><p class="muted small-t">One per line: date (YYYY-MM-DD), a space, then the name. Loaded with India's 2027 central government gazetted list (DoPT). Add your state or office holidays and remove ones your office works through.</p>
  <label class="sr" for="hol">Holidays</label><textarea id="hol">${esc(st.holidays.slice().sort((a,b)=>a.date<b.date?-1:1).map(x=>x.date+" "+x.name).join("\n"))}</textarea>
  <div class="row" style="margin-top:8px"><button class="primary" data-act="saveHol">Save holidays</button><button data-act="indiaHol">Add India 2027 list</button></div></div>`;
 /* calendars for other locations: people in another state, country or vendor office */
 const holTxt=l=>l.slice().sort((a,b)=>a.date<b.date?-1:1).map(x=>x.date+" "+x.name).join("\n");
 h+=`<div class="card"><h2>Holiday calendars for other locations</h2><p class="muted small-t">The list above is the default calendar. When some people follow different holidays, for example another state or a vendor's office, add a calendar here and pick it for them under Team and leave → Holidays. Their capacity then uses their own holidays.</p>`;
 (st.calendars||[]).forEach(c=>{const n=allTeams().reduce((k,t)=>k+(t.team||[]).filter(m=>m.cal===c.id&&!m.archived).length,0);
  h+=`<details style="margin-top:8px"><summary><b>${esc(c.name)}</b> · ${c.holidays.length} holidays · ${n} ${n===1?"person":"people"}</summary>
   <div style="margin-top:8px"><label for="cn-${esc(c.id)}">Name</label> <input id="cn-${esc(c.id)}" value="${esc(c.name)}" style="width:220px">
   <label class="sr" for="ch-${esc(c.id)}">Holidays for ${esc(c.name)}</label><textarea id="ch-${esc(c.id)}" style="margin-top:6px">${esc(holTxt(c.holidays))}</textarea>
   <div class="row" style="margin-top:8px"><button class="primary" data-act="saveCal" data-id="${esc(c.id)}">Save ${esc(c.name)}</button><button class="danger" data-act="delCal" data-id="${esc(c.id)}">Delete calendar</button></div></div></details>`;});
 h+=`<div class="row" style="margin-top:10px"><label for="calNew">New calendar</label><input id="calNew" placeholder="Bengaluru office" style="width:220px"><label class="row" style="gap:4px"><input type="checkbox" id="calCopy" checked> Start from the default list</label><button data-act="addCal">Add calendar</button></div></div>`;
 h+=`<div class="card"><h2>Keeping data</h2><label>Keep day-by-day availability for <select data-act="retention">${[[0,"as long as the sprint exists"],[6,"6 months"],[12,"12 months"],[24,"24 months"]].map(([v,l])=>`<option value="${v}" ${st.retention===v?"selected":""}>${l}</option>`).join("")}</select></label>
  <p class="muted small-t" style="margin-bottom:0">After that, a finished sprint keeps only each person's number of days off and half days, so capacity and trends still add up but nobody can see which day someone was off. This can't be undone for the sprints it trims.</p></div>
 <div class="card"><h2>Health rules (red, amber, green)</h2><p class="small-t" style="margin-top:0">When a number turns amber or red on the Dashboard, the Leadership tab and the report. The rules are saved in this file, so everyone sharing it uses the same ones, and they judge every team shown here, including watched teams, so teams compare fairly. Start with the defaults, then tune them after a few sprints so red means "act now", not "normal for us".</p>
  <div class="grid two" style="gap:8px 16px">${RULEDEF.map(([k,l])=>`<label class="small-t">${esc(l)}<br><input type="number" min="0" max="300" step="1" data-act="rule" data-k="${k}" value="${esc(RL()[k])}" style="width:90px"></label>`).join("")}</div>
  <p style="margin:12px 0 0"><label>Say/do is measured against <select data-act="set" data-k="commitBase" style="max-width:100%"><option value="dayone" ${st.commitBase!=="left"?"selected":""}>the commitment as planned (stories taken out or cancelled still count)</option><option value="left" ${st.commitBase==="left"?"selected":""}>what is left of the commitment (how Headroom counted up to 2.20.5)</option></select></label></p>
  <p class="muted small-t" style="margin:4px 0 0">As planned is the stricter reading: a team can't raise its say/do by taking stories out. The Committed figure, the burndown and the stakeholder email follow this choice.</p>
  <div class="row" style="margin-top:10px"><button data-act="ruleSuggest">Suggest from our last sprints</button>${RULESUG?'<button class="primary" data-act="ruleApply">Use these</button>':""}<button data-act="ruleReset">Back to defaults</button></div></div>
 <div class="card"><h2>What leadership sees</h2><label><input type="checkbox" data-act="privacy" data-k="names" ${st.privacy.names?"checked":""}> Show people's names (over capacity, owners)</label>
  <p class="muted small-t" style="margin-bottom:0">Applies to the Leadership tab and the downloaded report. With names off, names of people on your teams are also replaced by [name] in text people typed (blockers, retro actions, story titles, replies); a name Headroom doesn't know, such as someone outside the program, is shown as typed, so write "Infra team" rather than a person's name. Off by default: leadership sees hours off and counts, not who is off or overloaded. Headroom never records why someone is off, so there is no health data to protect. Team pages always show the detail the team needs. The change history records that leave was updated, never whose leave or what kind.</p></div>`;
 const LG=(S.log||[]).slice(-60).reverse();
 const clearLog=LG.length&&!ro()?`<p style="margin:8px 0 0"><button class="small danger" data-act="clearLog">Clear change history</button></p>`:"";
 h+=`<div class="card"><h2>Change history</h2>${LG.length?`<div class="scroll"><table><thead><tr><th>When</th><th>Who</th><th>Team</th><th>What</th></tr></thead><tbody>${LG.map(l=>`<tr><td style="white-space:nowrap">${esc(new Date(l.at).toLocaleString([], {day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}))}</td><td>${esc(l.who||"someone")}</td><td>${esc(l.team)}</td><td>${esc(l.text)}</td></tr>`).join("")}</tbody></table></div><p class="muted small-t" style="margin-bottom:0">Latest 60 of ${(S.log||[]).length}. The full history is in the backup file.</p>`:`<p class="muted" style="margin:0">No changes recorded yet.</p>`}${clearLog}</div>`;
 h+=viewEnv();
 h+=`<div class="card"><h2>Your data</h2><p class="small-t">${storeTxt()}</p><p class="muted small-t">${SYNC.fh||SYNC.saved?"A copy is also kept in "+esc((SYNC.fh||SYNC.saved).name)+", so it survives a browser clean-up.":"Clearing browser data or changing computer would lose it. To keep a copy that survives, use Create shared file under Share with your team on this page. It works when you're the only user too, and if you save it in your OneDrive folder, OneDrive backs it up."} Downloading a backup now and then is still a good idea.</p>${STORE.hasOld?`<p class="small-t">An earlier copy of your data was set aside when you chose to start with empty data. <button class="small" data-act="dlOld">Download it</button> <button class="small danger" data-act="delOld">Delete it</button></p>`:""}
  <div class="row"><button data-act="backup">Download backup</button><label class="btn">Restore from backup<input type="file" id="restore" accept=".json" class="sr"></label><button data-act="demo">Load sample data</button><button class="danger" data-act="reset">Erase everything</button></div>${viewLockSettings()}</div>`;
 const bu=beforeUpdate();
 h+=`<div class="card"><h2>About</h2><p class="small-t">Headroom ${VERSION} (data format ${DATA_VERSION}). <a href="${esc(feedbackUrl())}" target="_blank" rel="noopener noreferrer">Send feedback</a> · <a href="${REPO}/releases/latest" target="_blank" rel="noopener noreferrer">Get the latest version</a>. Created by Sameer Kinger. Free and open source (MIT). One HTML file, no install, no tracking, no network calls.</p>
  <p class="small-t">To update, replace Headroom.html with the new version in the same place (or keep using the same web address) and open it in the same browser. Your data stays where it is.</p>
  ${bu?`<p class="small-t">A copy of your data from before the update from ${esc(bu.from)} to ${esc(bu.to)} (${esc(new Date(bu.at).toLocaleString())}) is kept. <button class="small" data-act="dlBefore">Download that copy</button> <button class="small danger" data-act="delBefore">Delete it</button></p>`:""}
  <h3>What's new</h3>${CHANGES.slice(0,3).map(([v,it])=>`<p class="small-t" style="margin:6px 0 2px"><b>${v}</b></p><ul class="small-t" style="margin:0;padding-left:20px">${it.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`).join("")}</div>`;
 return h;}

/* makes sure the selected team still exists (a watched file may have gone) */
function fixActive(){if(!allTeams().some(t=>t.id===S.active))S.active=(S.teams.find(t=>!t.archived)||S.teams[0]||extTeams()[0]||{}).id||null;}
/* rebuilds the page for the current tab; caches are cleared first so every number is fresh */
function render(){if(PODONE&&!(tab==="dash"&&sub.dash==="po"))PODONE=null;if(PENDAPPR&&!(tab==="dash"&&sub.dash==="po"&&sprint()&&PENDAPPR.startsWith(sprint().id+"|")))PENDAPPR=null;if(!STORE.ready){$("#main").innerHTML=locked()?viewUnlock():`<div class="card"><p class="muted" style="margin:0">Loading your data…</p></div>`;return;}PPH={};EXTC=null;MEMO=new WeakMap();fixActive();applyPalette();renderNav();if(S.teams.length&&!setupDone())setSetup();
 const first=!S.teams.length&&!setupDone()&&!SYNC.fh&&!["help","settings"].includes(tab);
 /* hidden features: never land on a tab or sub-tab that's switched off */
 if(tab==="lead"&&!on("multiTeam")&&!EXT.length)tab="dash";
 if(tab!=="lead")DRILL=null;
 if((sub.dash==="standup"&&!on("standup"))||(sub.dash==="unplanned"&&!on("unplanned")))sub.dash="today";
 if(sub.dash==="scope")sub.dash="po";
 if(["deps","epics","companies"].includes(sub.lead)&&!on(sub.lead))sub.lead="overview";
 const all=!first&&combinedOn()&&(tab==="dash"||tab==="trends"||combinedTeamOnly(tab));
 const v=all?(tab==="dash"?viewCombined:tab==="trends"?viewCombinedTrends:viewCombinedPick):first?viewSetup:{wizard:viewWizard,help:viewHelp,lead:viewLead,me:viewMe,dash:viewDash,team:viewTeam,stories:viewStories,trends:viewTrends,settings:viewSettings,sprint:viewSprintForm}[tab]||viewDash;const viewing=!all&&ro()&&!["settings","help","lead","wizard"].includes(tab)&&!first,ws=S.settings,ve=viewing?extOf(activeT()):null;
 if(ve&&ve.settings)S.settings=Object.assign({},ve.settings,{palette:ws.palette,commitBase:ws.commitBase,privacy:ws.privacy});
 let html;try{html=v();}finally{S.settings=ws;}
 const pv=ve&&ve.settings&&ve.settings.privacy,priv=pv&&pv.names===false,meOk=viewing&&member(myId());
 if(viewing&&priv&&!meOk&&tab!=="me")html=`<div class="card"><h2>${esc(activeT().name)} keeps names and leave for its own members</h2><p>If you're on this team, open My sprint and pick your name to see the team's Dashboard, calendar, Stories and Trends. Leaders see this team, as its file allows, on the Leadership tab.</p><div class="row"><button class="primary" data-act="go" data-tab="me">Open My sprint</button><button data-act="go" data-tab="lead">Leadership</button></div></div>`;
 if(viewing)html=`<div class="note" role="status"><b>View only:</b> ${esc(activeT().name)}, from ${esc(ve?ve.name:"a watched file")}${ve&&ve.at?", read "+esc(new Date(ve.at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})):""}. ${esc(ownerAsk())} to change anything, including your leave.</div>`+html;
 $("#main").innerHTML=html;document.body.classList.toggle("ro",viewing);
 /* a new top tab opens at its top; re-drawing the same view keeps the scroll */
 if(render.lastTab!==undefined&&render.lastTab!==tab)window.scrollTo(0,0);render.lastTab=tab;
 segFade();
 if(viewing)document.querySelectorAll("#main button[data-act], #main input, #main select, #main textarea").forEach(x=>{const a=x.dataset.act||"";if(x.id==="helpQ"||x.id==="askMsg"||x.id==="sumTxt"||x.id==="pplFind"||RO_SAFE.has(a)&&a!=="brush")return;if(x.tagName==="BUTTON")x.hidden=true;else x.disabled=true;});$("#ver").textContent="v"+VERSION;applyPplFind();
 if(tab==="sprint")updEnd();;if(DRILL&&tab==="lead"){const ae=document.activeElement;if(!ae||ae===document.body){const t=$("#drillH");if(t)setTimeout(()=>{if(DRILL&&(document.activeElement===document.body||!document.activeElement))t.focus();},0);}}}
/* phone pill groups fade at the edge only when they scroll */
function segFade(){document.querySelectorAll(".seg").forEach(e=>e.classList.toggle("ov",e.scrollWidth>e.clientWidth+1));}
window.addEventListener("resize",()=>{clearTimeout(segFade.t);segFade.t=setTimeout(segFade,150);});
/* shows the end date while a new sprint's start and length are typed */
function updEnd(){const s=$("#ss"),l=$("#sl"),o=$("#sEnd");if(!s||!o||!s.value)return;o.textContent="Ends "+niceDate(endFromLength(s.value,Math.max(1,+l.value||1)))+", skipping weekends and holidays.";}

