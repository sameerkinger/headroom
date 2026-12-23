/* ---------- A story's past: taken out, blocked at a sprint's end, carried over ---------- */
/* Built from the team's own sprints each time, so nothing extra is stored. A story that comes back after being taken
   out shows when and why, wherever it appears again. */
function pastIndex(){const T=activeT();return memo("past",(T&&T.id)||"",()=>{const ix=new Map(),add=(id,e)=>{if(!ix.has(id))ix.set(id,[]);ix.get(id).push(e);};
 sortedSprints().forEach(x=>{(x.changes||[]).forEach(c=>{if(c.type==="removed"){const w=remWhy(x,c);add(c.id,{k:"removed",sp:x,date:c.date,why:w.why,note:w.note,po:w.po});}});
  (x.stories||[]).forEach(s=>{if(stState(s)!=="cancel")add(s.id,{k:"in",sp:x,done:stState(s)==="done"});});});
 blockedRegister(T).items.forEach(e=>e.blockedIn.forEach(b=>add(e.id,{k:"blocked",sp:b,date:b.end})));
 return ix;});}
/* what happened to a story before it showed up in this sprint (and earlier in this sprint, if it was taken out and came back) */
function storyPast(sp,id){const all=pastIndex().get(id)||[],here=liveStories(sp).some(s=>s.id===id);
 const rem=all.filter(e=>e.k==="removed"&&(e.sp.start<sp.start||(e.sp===sp&&here)));
 const blk=all.filter(e=>e.k==="blocked"&&e.sp.start<sp.start);
 const before=[...new Set(all.filter(e=>e.k==="in"&&e.sp.start<sp.start&&!e.done).map(e=>e.sp))];
 return {rem,blk,before,any:!!(rem.length||blk.length||before.length)};}
/* one line for tables and flags: the latest removal with its reason first */
function pastLine(sp,id,noBefore){const P=storyPast(sp,id);if(!P.any)return "";const out=[];
 if(P.rem.length){const r=P.rem[P.rem.length-1];out.push("Back: taken out of "+(r.sp===sp?"this sprint":r.sp.name)+" on "+niceDate(r.date)+(r.why?" ("+(REMWHY[r.why]||r.why).toLowerCase()+(r.note?": "+r.note:"")+")":" (no reason recorded)")+(P.rem.length>1?", "+P.rem.length+" times in all":""));}
 if(P.blk.length)out.push("blocked at the end of "+P.blk.map(b=>b.sp.name).slice(-2).join(" and "));
 if(P.before.length&&!P.rem.length&&!noBefore)out.push("in "+P.before.length+" earlier sprint"+(P.before.length>1?"s":""));
 return out.join(" · ");}

/* Trends → Taken out: every removal across the team's sprints, with reasons counted, so a retro can see the pattern */
function viewRemovedLog(){const sps=sortedSprints().filter(x=>(x.changes||[]).some(c=>c.type==="removed"));
 if(!sps.length)return `<div class="card"><h2>Stories taken out mid-sprint</h2><p class="muted" style="margin:0">None so far. When a paste no longer has a story the sprint had, it shows here with the reason you record.</p></div>`;
 const rows=[];sps.forEach(x=>(x.changes||[]).filter(c=>c.type==="removed").forEach(c=>rows.push({x,c,w:remWhy(x,c),f:remFate(x,c)})));
 const by=new Map();rows.forEach(r=>{const k=r.f.k==="back"?"_back":r.w.why||(r.f.k==="cancel"?"_cancel":"_none");const o=by.get(k)||{n:0,pts:0};o.n++;o.pts+=r.c.points||0;by.set(k,o);});
 const lab=k=>k==="_none"?"No reason recorded":k==="_back"?"Came straight back":k==="_cancel"?"Cancelled":REMWHY[k]||k,tot=rows.length;
 let h=`<div class="card"><h2>Why stories were taken out</h2><p class="muted small-t">${tot} ${tot===1?"story":"stories"} taken out or cancelled across ${sps.length} sprint${sps.length===1?"":"s"}. Record the reason on Dashboard → Product Owner and scope, in the sprint it happened.</p>
  ${hbars([...by.entries()].sort((a,b)=>b[1].n-a[1].n).map(([k,o])=>({label:lab(k),v:o.n,txt:o.n+" · "+fmt(o.pts)+" pts",tone:k==="_none"?"bad":""})),{max:Math.max(...[...by.values()].map(o=>o.n)),label:"Stories taken out, by reason"})}</div>`;
 h+=`<div class="card"><h2>Every story taken out</h2><div class="scroll"><table><thead><tr><th>Sprint</th><th>Story</th><th>Pts</th><th>Out on</th><th>Why</th><th>PO told</th><th>What happened next</th></tr></thead><tbody>`;
 rows.slice().reverse().forEach(({x,c,w,f})=>{h+=`<tr><td>${esc(x.name)}</td><td><b>${esc(c.id)}</b> ${esc(c.title)}</td><td>${fmt(c.points)}</td><td>${niceDate(c.date)}</td>
  <td>${w.why?esc(REMWHY[w.why]||w.why):f.k==="back"?'<span class="muted">came back</span>':f.k==="cancel"?"Cancelled":'<span class="chip c-warn" style="margin:0">Not recorded</span>'}${w.note?`<div class="muted small-t">${esc(w.note)}</div>`:w.why==="other"?' <span class="chip c-warn" style="margin:0">needs a note</span>':""}</td><td>${w.po?"Yes":"–"}</td><td class="small-t">${esc(f.txt)}</td></tr>`;});
 return h+`</tbody></table></div></div>`;}

/* ---------- Lead time: from Created to done, or to Released on when the export has it ---------- */
/* a release date counts only once it has happened and isn't before the story was done: a planned date isn't a release */
function ltEnd(s){const d=doneDate(s);return s.released&&s.released<=today()&&s.released>=(s.created||"")&&(!d||s.released>=d)?s.released:d;}
function ltDays(s){const e=ltEnd(s);if(!s.created||!e||e<s.created)return null;return Math.round((parseIso(e)-parseIso(s.created))/864e5);}
function quant(a,q){if(!a.length)return null;const b=a.slice().sort((x,y)=>x-y),i=(b.length-1)*q,lo=Math.floor(i),hi=Math.ceil(i);return b[lo]+(b[hi]-b[lo])*(i-lo);}
/* stories finished in a sprint, with their lead time in calendar days */
/* only stories finished inside this sprint's dates, so a done story pasted again in the next sprint isn't counted twice */
function leadOf(sp){return liveStories(sp).filter(s=>{const d=doneDate(s);return doneBy(s,sp)&&d&&d>=sp.start&&d<=sp.end;}).map(s=>({s,d:ltDays(s)})).filter(x=>x.d!=null);}
function viewLeadTime(){const sps=sortedSprints().filter(x=>(x.stories||[]).length&&sprintStatus(x)!=="upcoming").slice(-8);
 const hasCreated=sps.some(x=>(x.stories||[]).some(s=>s.created)),rel=sps.some(x=>(x.stories||[]).some(s=>s.released));
 const name=rel?"Time to production":"Lead time";
 if(!hasCreated)return `<div class="card"><h2>Lead time</h2><p style="margin:0">Add the <b>Created</b> column to your stories export (sys_created_on in ServiceNow, Created in Jira and Azure DevOps). Headroom then shows how long stories take from being created to done.${""} Add a <b>Released on</b> column too, if your tool records a deploy date, to see time to production.</p></div>`;
 const rows=sps.map(sp=>{const L=leadOf(sp),d=L.map(x=>x.d);return {sp,L,n:d.length,med:quant(d,0.5),p85:quant(d,0.85),max:d.length?Math.max(...d):null};});
 const last=rows.filter(r=>r.n).slice(-3),seen=new Set(),pool=last.flatMap(r=>r.L).filter(x=>!seen.has(x.s.id)&&seen.add(x.s.id)).map(x=>x.d),med=quant(pool,0.5),p85=quant(pool,0.85);
 const days=v=>v==null?"–":Math.round(v)+(Math.round(v)===1?" day":" days");
 let h=`<div class="grid metrics"><div class="metric"><div class="l">${name}, median</div><div class="v">${days(med)}</div><div class="s">${pool.length?pool.length+" stories done in the last "+last.length+" sprint"+(last.length===1?"":"s"):"no finished stories with a Created date yet"}</div></div>
  <div class="metric"><div class="l">85% of stories within</div><div class="v">${days(p85)}</div><div class="s">the number to promise from</div></div>
  <div class="metric"><div class="l">Measured</div><div class="v small-v">${rel?"Created → Released on":"Created → done"}</div><div class="s">${rel?"stories without a release date use their done date":"add a Released on column for time to production"}</div></div></div>`;
 h+=`<div class="card"><h2>${name} by sprint</h2><p class="small-t muted" style="margin-top:0">Median days · 85% of stories within</p>${hbars(rows.map(r=>({label:r.sp.name,v:r.med,txt:r.n?Math.round(r.med)+" · "+Math.round(r.p85)+" days":"–",tone:""})),{max:Math.max(1,...rows.map(r=>r.p85||0)),label:name+" median per sprint, in calendar days"})}
  <p class="muted small-t" style="margin-bottom:0">Calendar days from the story's Created date to ${rel?"its Released on date (or done, if it has none)":"the day it was closed or first seen done"}. The median and 85th percentile are used because one old story would pull an average far off. Long times often mean stories wait in the backlog, not that the team is slow: compare with how long stories sit in the sprint.</p></div>`;
 const L=rows.slice(-3).flatMap(r=>r.L.map(x=>({...x,sp:r.sp}))).sort((a,b)=>b.d-a.d).slice(0,10);
 if(L.length)h+=`<div class="card"><h2>Longest in the last sprints</h2><div class="scroll"><table><thead><tr><th>Story</th><th>Sprint</th><th>Created</th><th>${rel?"Released or done":"Done"}</th><th>Days</th></tr></thead><tbody>${L.map(x=>`<tr><td><b>${esc(x.s.id)}</b> ${esc(x.s.title)}</td><td>${esc(x.sp.name)}</td><td>${niceDate(x.s.created)}</td><td>${niceDate(ltEnd(x.s))}</td><td>${x.d}</td></tr>`).join("")}</tbody></table></div></div>`;
 return h;}
