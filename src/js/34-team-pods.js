/* ---------- PODs inside a team: Team → POD → people ---------- */
/* A team can split into PODs (for example ITSM and ITOM), each with its own people. A story belongs to a POD through its
   export's Team or module value when that names a POD, otherwise through its assignee's POD. Capacity, commitment and
   delivery add up per POD, so a team and its leadership can see which POD is stretched. Stored: the team's POD list and
   each person's POD. */
function teamPods(T){T=T||activeT();return (T&&T.pods)||[];}
function podById(T,id){return teamPods(T).find(p=>p.id===id)||null;}
/* every POD a person is in, the first one being their main POD (where their stories count unless the export's module
   column names another, and where an overload shows); capacity is shared evenly between them */
function podsOf(m,T){return m?((m.pods&&m.pods.length?m.pods:m.pod?[m.pod]:[]).map(id=>podById(T,id)).filter(Boolean)):[];}
function podOf(m,T){return podsOf(m,T)[0]||null;}
function setPods(m,ids){m.pods=[...new Set(ids)];m.pod=m.pods[0]||"";}
/* the module filter a team imports with names every story the same, so it can't pick a POD */
function storyPod(s,T,byId){T=T||activeT();const ps=teamPods(T);if(!ps.length)return null;
 if(s.module&&norm(s.module)!==norm(T.moduleVal||"")){const p=ps.find(x=>norm(x.name)===norm(s.module));if(p)return p;}
 const m=s.pid&&(byId?byId.get(s.pid):(T.team||[]).find(x=>x.id===s.pid));return m&&!m.archived?podOf(m,T):null;}
/* one row per POD, plus "No POD" when anyone or anything is outside one */
function podStats(sp,T){T=T||activeT();const ps=teamPods(T);if(!ps.length||!sp)return [];return memo("podStats",T.id+"|"+sp.id,()=>podStats0(sp,T,ps));}
function podStats0(sp,T,ps){const cap=!T.noCap,t=today(),run=sprintStatus(sp)==="active",byId=new Map((T.team||[]).map(m=>[m.id,m]));
 const live=liveStories(sp),com=new Set(sp.committed||live.map(s=>s.id)),rows=ps.map(p=>({p,people:[],stories:[]})).concat([{p:null,people:[],stories:[]}]);
 const row=p=>rows.find(r=>r.p===p)||rows[rows.length-1];
 (T.team||[]).filter(m=>!m.archived).forEach(m=>{const ps=podsOf(m,T);(ps.length?ps:[null]).forEach((p,i)=>row(p).people.push({m,share:1/Math.max(1,ps.length),main:i===0}));});live.forEach(s=>row(storyPod(s,T,byId)).stories.push(s));
 if(dayOneBase())takenOut(sp).forEach(x=>{const m=x.pid&&byId.get(x.pid),r=row(x.s?storyPod(x.s,T,byId):m?podOf(m,T):null);r.gone=(r.gone||0)+x.points;});
 return rows.filter(r=>r.p||r.people.length||r.stories.length||r.gone).map(r=>{const pl=sum(r.stories,s=>s.points),dn=sum(r.stories.filter(s=>doneBy(s,sp)),s=>s.points);
  const c=cap?sum(r.people,x=>capPts(sp,x.m)*x.share):null,left=cap&&run?sum(r.people,x=>capPts(sp,x.m,t)*x.share):null,open=sum(r.stories.filter(s=>!doneBy(s,sp)),s=>s.points);
  return {...r,name:r.p?r.p.name:"No POD",planned:pl,committed:sum(r.stories.filter(s=>com.has(s.id)),s=>s.points)+(sp.committed?r.gone||0:0),done:dn,cap:c,left,open,
   blocked:r.stories.filter(isBlocked).length,over:cap?r.people.filter(x=>x.main).map(x=>x.m).filter(m=>(run?openWork(sp,m)-capPts(sp,m,t):sum(personStories(sp,m.id),s=>s.points)-capPts(sp,m))>0.5).length:0};});}
/* the By POD card on the Dashboard */
function viewPodCard(sp){const R=podStats(sp);if(!R.length)return "";const cap=!noCap(),run=sprintStatus(sp)==="active";
 return `<div class="card"><h2>By POD</h2><div class="scroll"><table><thead><tr><th scope="col">POD</th><th scope="col">People</th>${cap?'<th scope="col">Capacity</th>':""}<th scope="col">Committed</th><th scope="col">Planned</th><th scope="col">Done</th>${cap&&run?'<th scope="col">Open vs time left</th>':""}<th scope="col">Blocked</th></tr></thead><tbody>
  ${R.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td>${r.people.length}${r.over?` <span class="chip c-bad" style="margin:0">${r.over} over</span>`:""}</td>${cap?`<td>${fmt(r.cap)} pts</td>`:""}<td>${fmt(r.committed)} pts</td>
   <td>${fmt(r.planned)} pts${cap&&r.cap?` <span class="muted small-t">${Math.round(r.planned/r.cap*100)}%</span>`:""}</td><td>${fmt(r.done)} pts <span class="muted small-t">${r.planned?Math.round(r.done/r.planned*100):0}%</span></td>
   ${cap&&run?`<td>${r.open>r.left+0.5?`<span style="color:var(--bad)">${fmt(r.open)} pts open, time for ${fmt(r.left)} (behind)</span>`:`${fmt(r.open)} pts open, time for ${fmt(r.left)}`}</td>`:""}<td>${r.blocked||"–"}</td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">A story counts for a POD when its Team or module column names the POD, otherwise through the main POD of the person it's assigned to. Someone in two PODs is counted in both People columns, with their capacity shared. Set up PODs under Team and leave.</p></div>`;}
/* the PODs card on Team and leave */
function viewPodSetup(T){if(!T)return "";const ps=teamPods(T),R=ro(),n=p=>(T.team||[]).filter(m=>!m.archived&&podsOf(m,T).includes(p)).length;
 return `<div class="card"><h2>PODs in ${esc(T.name)}</h2><p class="muted small-t">Split the team into PODs, such as ITSM and ITOM, then tick who's in each one, here or in the people table below. Dashboard and Leadership then show capacity, commitment and progress per POD.</p>
  ${ps.length?`<div class="scroll"><table><thead><tr><th>POD</th><th>People</th><th></th></tr></thead><tbody>${ps.map(p=>`<tr><td>${R?esc(p.name):`<input aria-label="Name of POD ${esc(p.name)}" value="${esc(p.name)}" data-act="podName" data-id="${esc(p.id)}" style="width:180px">`}</td><td>${R?n(p):podPicker(T,p)}</td><td>${R?"":`<button class="small danger" data-act="delPod" data-id="${esc(p.id)}" aria-label="Remove POD ${esc(p.name)}">Remove</button>`}</td></tr>`).join("")}</tbody></table></div>`:""}
  ${R?"":`<div class="row" style="margin-top:8px"><label class="sr" for="newPod">New POD name</label><input id="newPod" placeholder="ITSM" style="width:180px"><button data-act="addPod">Add POD</button></div>`}
  ${ps.length?`<p class="muted small-t" style="margin-bottom:0">Someone can be in more than one POD: their capacity is shared evenly between them, and their stories count in the first POD you put them in, unless the export's Team or module column names another. Removing a POD keeps its people in the team.</p>`:""}</div>`;}
/* tick boxes: who's in this POD */
function podPicker(T,p){const ppl=(T.team||[]).filter(m=>!m.archived),inP=ppl.filter(m=>podsOf(m,T).includes(p));
 return `<details data-k="pp-${esc(p.id)}" ${PODOPEN==="pp-"+p.id?"open":""}><summary>${inP.length} ${inP.length===1?"person":"people"}${inP.length?": "+esc(inP.slice(0,3).map(m=>m.name).join(", "))+(inP.length>3?"…":""):""}</summary><div style="display:flex;flex-direction:column;gap:2px;margin-top:6px">
  ${ppl.map(m=>`<label class="small-t" style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" style="width:auto;margin:0" aria-label="${esc(m.name)} in ${esc(p.name)}" data-act="podMember" data-pod="${esc(p.id)}" data-id="${esc(m.id)}" data-k="pp${esc(p.id)}" ${podsOf(m,T).includes(p)?"checked":""}> ${esc(m.name)}${podsOf(m,T).length>1&&podOf(m,T)===p?' <span class="muted">(main)</span>':""}</label>`).join("")||'<span class="muted">No people yet</span>'}</div></details>`;}
/* tick boxes: which PODs this person is in */
function personPods(T,m){const ps=teamPods(T),mine=podsOf(m,T);
 return `<details data-k="pm-${esc(m.id)}" ${PODOPEN==="pm-"+m.id?"open":""}><summary>${mine.length?esc(mine.map(p=>p.name).join(", ")):"No POD"}</summary><div style="display:flex;flex-direction:column;gap:2px;margin-top:6px">
  ${ps.map(p=>`<label class="small-t" style="display:flex;gap:8px;align-items:center;margin:0"><input type="checkbox" style="width:auto;margin:0" aria-label="${esc(m.name)} in ${esc(p.name)}" data-act="podMember" data-pod="${esc(p.id)}" data-id="${esc(m.id)}" data-k="pm${esc(p.id)}" ${mine.includes(p)?"checked":""}> ${esc(p.name)}${mine.length>1&&mine[0]===p?' <span class="muted">(main)</span>':""}</label>`).join("")}</div></details>`;}
/* one line per POD on a Leadership team card */
function podLine(T,sp){const R=withTeam(T,()=>podStats(sp,T));if(!R.length)return "";
 return `<div class="small-t" style="margin:6px 0"><b>PODs:</b> ${R.map(r=>`${esc(r.name)} ${fmt(r.done)}/${fmt(r.planned)} pts done${r.cap!=null&&r.cap>0?` (${Math.round(r.planned/r.cap*100)}% of capacity)`:""}${r.blocked?`, ${r.blocked} blocked`:""}`).join(" · ")}</div>`;}
