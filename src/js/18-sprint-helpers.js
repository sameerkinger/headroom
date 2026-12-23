/* the addition whose trade-off is being chosen in the Product Owner view, and whether the sprint summary is open */
let PENDAPPR=null,PODONE=null,SUMMARY=false,IMPORT_ASOF="",PPLFIND="";
/* the latest date in the Export date column, if it's mapped */
function fileDateOf(d){if(!d||d.map.exportDate<0)return "";const ds=d.table.rows.map(r=>parseDate(r[d.map.exportDate])).filter(x=>ISO.test(x)&&x<=today()).sort();return ds.length?ds[ds.length-1]:"";}
/* before a person's usual % changes, finished sprints keep the % they had, so past capacity doesn't move */
function pinPct(T,m){const t=today();(T.sprints||[]).filter(x=>x.end<t).forEach(x=>{x.pct=x.pct||{};if(!(m.id in x.pct))x.pct[m.id]=m.pct==null?100:m.pct;});}
function mergeInto(ex,m){ex.archived=false;ex.aliases=[...new Set((ex.aliases||[]).concat(m.aliases||[]))];if(!ex.role)ex.role=m.role||"";if(!ex.company)ex.company=m.company||"";ex.link=ex.link||m.link||m.id;}
/* filters the people table as you type, without redrawing the page (so focus stays in the box) */
function applyPplFind(){const q=$("#pplFind")?norm(PPLFIND):"",rows=[...document.querySelectorAll("#pplTable tbody tr")];let n=0;rows.forEach(r=>{const hit=!q||(r.dataset.find||"").includes(q);r.hidden=!hit;if(hit)n++;});const c=$("#pplCount");if(c)c.textContent=q?n+" of "+rows.length:"";}
document.addEventListener("input",e=>{if(e.target&&e.target.id==="pplFind"){PPLFIND=e.target.value.slice(0,80);applyPplFind();}});
/* open stories that could move out to make room for an addition: not done, not in test, not added late; closest in size first */
function swapCandidates(sp,s){const tst=listSet(S.settings.testStates),late=new Set(added(sp).map(x=>x.id)),
  used=new Set(Object.entries(sp.approvals||{}).filter(([k,a])=>k!==s.id&&a&&a.status==="approved"&&a.trade&&a.trade.out).map(([,a])=>a.trade.out));
 return liveStories(sp).filter(x=>x.id!==s.id&&!late.has(x.id)&&!used.has(x.id)&&stState(x)==="open"&&!tst.has(norm(x.state))).sort((a,b)=>Math.abs(a.points-s.points)-Math.abs(b.points-s.points)||a.id.localeCompare(b.id)).slice(0,12);}
/* one line on how an approved addition was paid for */
function tradeTxt(sp,a){if(!a||!a.trade||a.status!=="approved")return "";if(a.trade.kind==="risk"||!a.trade.out)return "risk accepted, nothing moved out";const o=liveStories(sp).find(x=>x.id===a.trade.out);return "made room by moving out "+a.trade.out+(o?" ("+fmt(o.points)+" pts)":"")+(o&&doneBy(o,sp)?", which has since been finished":"");}
/* plain-text sprint summary to paste into an email or chat. Follows the privacy setting: no people's names unless names are on. */
function sprintSummary(sp){const T=activeT(),r0=teamStats(T),r=r0.sp===sp?r0:null,st=sprintStatus(sp),NM=withTeam(T,()=>S.settings.privacy.names),team=activeTeam(),wd=workingDays(sp),t=today();
 const cap=sum(team,m=>capPts(sp,m)),capH=sum(team,m=>capHours(sp,m)),live=liveStories(sp),planned=sum(live,x=>x.points),done=donePts(sp),sc=sp.committed?scope(sp):null;
 const pc=(a,b)=>b?Math.round(a/b*100)+"%":"–",L=[];
 L.push(T.name+" · "+sp.name+" ("+niceDate(sp.start)+" to "+niceDate(sp.end)+")"+(st==="active"?" · day "+wd.filter(d=>d<=t).length+" of "+wd.length:st==="finished"?" · ended":" · not started"));
 if(r&&r.level>=0){const w=r.why.join("; ");L.push("Status: "+LEVEL[r.level][0]+(w?". "+w.charAt(0).toUpperCase()+w.slice(1)+".":"."));}else if(st==="finished")L.push("Status: ended"+(sp.goalStatus?", goal "+(GOAL[sp.goalStatus]||"").toLowerCase():"")+".");
 L.push("Goal: "+(sp.goal||"not set"));
 L.push("Capacity: "+fmt(cap)+" pts ("+fmt(capH)+" focus hours after leave). Planned: "+fmt(planned)+" pts ("+pc(planned,cap)+" of capacity). Done: "+fmt(done)+" pts ("+pc(done,planned)+" of planned).");
 let off=0,half=0;team.forEach(m=>personDays(sp,m).forEach(d=>{const c=code(sp,m.id,d);if(c==="P")off++;else if(c==="HD")half++;}));
 L.push("Availability: "+(off||half?[off?off+" day"+(off===1?"":"s")+" off":"",half?half+" half day"+(half===1?"":"s"):""].filter(Boolean).join(" and ")+" across the team":"everyone available")+(S.settings.holidays.some(h=>wd.includes(h.date))?", plus public holidays":"")+".");
 if(sc&&sc.a.length){L.push("");L.push("Added mid-sprint: "+fmt(sc.aPts)+" pts ("+pctTxt(sc.pct)+" of the commitment)");sc.a.forEach(x=>{const ap=appr(sp,x.id);L.push("- "+x.id+" "+x.title+" ("+fmt(x.points)+" pts): "+(ap.status==="approved"?"approved"+(ap.trade?", "+tradeTxt(sp,ap):""):ap.status==="rejected"?"not approved":"waiting for a decision"));});}
 const bl=blockersFor(T).filter(b=>b.status==="open");
 if(bl.length){L.push("");L.push("Blockers: "+bl.length+" open"+(bl.filter(bLate).length?", "+bl.filter(bLate).length+" overdue":""));bl.slice(0,8).forEach(b=>{const w=bWho(b);L.push("- "+b.text+(w?" (waiting on "+w+")":"")+", "+bAge(b)+" working day"+(bAge(b)===1?"":"s")+(bLate(b)?", overdue":""));});if(bl.length>8)L.push("- and "+(bl.length-8)+" more");}
 const bs=live.filter(isBlocked);if(bs.length){L.push("");L.push("Blocked in the Scrum tool: "+bs.length);bs.slice(0,8).forEach(x=>L.push("- "+x.id+" "+x.title+(x.state?" ("+x.state+")":"")));if(bs.length>8)L.push("- and "+(bs.length-8)+" more");}
 const open=live.filter(x=>!doneBy(x,sp));if(open.length&&st!=="finished"){L.push("");L.push("Open: "+open.length+" stor"+(open.length===1?"y":"ies")+", "+fmt(sum(open,x=>x.points))+" pts. Largest: "+open.slice().sort((a,b)=>b.points-a.points).slice(0,3).map(x=>x.id+" "+x.title+" ("+fmt(x.points)+" pts)"+(NM&&x.pid&&member(x.pid)?", "+member(x.pid).name:"")).join("; ")+".");}
 L.push("");L.push("From Headroom, "+niceDate(t)+".");
 return L.join("\n");}

/* the same name on another of your teams: almost always the same person. Linking them shares planned leave and lets
   Team and leave warn when their % adds up to more than 100 */
function twinsOf(T,m){const out=[];if(!T||!m)return out;S.teams.forEach(x=>{if(x===T||x.archived||isExt(x))return;(x.team||[]).forEach(p=>{if(!p.archived&&norm(p.name)===norm(m.name)&&(p.link||p.id)!==(m.link||m.id))out.push({T:x,p});});});return out;}
function linkTwins(T,m){const tw=twinsOf(T,m);if(!tw.length)return [];const mine=m.link||m.id,k=mine,olds=new Set(tw.map(o=>o.p.link||o.p.id));
 S.teams.forEach(x=>(x.team||[]).forEach(q=>{const kk=q.link||q.id;if(kk===mine||olds.has(kk))q.link=k;}));MEMO=new WeakMap();return tw.map(o=>o.T.name);}
/* the others in this person's link group, on other teams */
function linkMates(T,m){const out=[];if(!m||!m.link)return out;S.teams.forEach(x=>{if(x===T)return;(x.team||[]).forEach(p=>{if(!p.archived&&p.link===m.link)out.push({T:x,p});});});return out;}
/* undo a link: this person stands alone again; a group left with one member is no group */
function unlinkPerson(T,m){const k=m.link;if(!k)return;const rest=[];S.teams.forEach(x=>(x.team||[]).forEach(q=>{if(q!==m&&q.link===k)rest.push(q);}));m.link="";
 if(rest.length){const nk=rest.some(q=>q.id===k)?k:rest[0].id;rest.forEach(q=>{q.link=rest.length>1?nk:"";});}MEMO=new WeakMap();}
