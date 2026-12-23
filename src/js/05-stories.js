/* ---------- stories ---------- */
function stState(st){const n=norm(st.state);if(listSet(S.settings.cancelStates).has(n))return "cancel";if(listSet(S.settings.doneStates).has(n))return "done";return "open";}
/* stories that count: everything except cancelled states */
function liveStories(sp){return (sp.stories||[]).filter(s=>stState(s)!=="cancel");}
/* when a story was done: the export's Closed date, else the first paste that showed it done */
function doneDate(s){return s.closed||s.doneSeen||null;}
/* true for states that look like work has begun */
function startedLike(s){return /progress|test|review|qa|verify|develop|doing|active|block/i.test(s.state||"");}
/* a person's counted stories in a sprint */
function personStories(sp,pid){return liveStories(sp).filter(s=>s.pid===pid);}
/* adds up an array, optionally through f */
function sum(a,f){return a.reduce((t,x)=>t+(f?f(x):x),0);}
/* points committed at the start of the sprint (all counted stories before the first paste fixes the commitment) */
/* committed stories that are no longer counted: taken out of the sprint, or cancelled. A story that went to another team
   with its person isn't here: it keeps its commitment in that team. One entry a story, with the day it left. */
function takenOut(sp){if(!sp||!sp.committed)return [];const c=new Set(sp.committed),live=new Set(liveStories(sp).map(s=>s.id)),mo=sp.movedOut||{},out=new Map();
 (sp.stories||[]).forEach(s=>{if(c.has(s.id)&&stState(s)==="cancel")out.set(s.id,{id:s.id,points:s.points||0,cancel:true,date:stateStart(s,sp),guess:true,pid:s.pid||null,s});});
 (sp.changes||[]).forEach(x=>{if(x.type!=="removed"||!c.has(x.id)||live.has(x.id)||mo[x.id])return;const e=out.get(x.id);
  if(e){if(e.cancel){/* the paste that first showed it cancelled dates it better than the state's own clock */if(x.date&&(e.guess||x.date<e.date)){e.date=x.date;e.guess=false;}/* a tracker that clears the points on cancel: the paste before still had them */if(!e.points&&x.points)e.points=x.points;}else if(x.date>e.date){e.date=x.date;e.points=x.points||0;}}else out.set(x.id,{id:x.id,points:x.points||0,cancel:false,date:x.date||"",pid:x.owner||null});});
 return [...out.values()];}
/* say/do against the commitment as it was planned (the default), or against what is left of it (how Headroom counted up to 2.20.5) */
function dayOneBase(){return !(S&&S.settings&&S.settings.commitBase==="left");}
/* committed points still in the sprint */
function committedLeft(sp){if(!sp.committed)return sum(liveStories(sp),s=>s.points);const c=new Set(sp.committed);return sum(liveStories(sp).filter(s=>c.has(s.id)),s=>s.points);}
/* the commitment: committed stories at their current points, plus those taken out or cancelled since, at the points they had */
function committedPts(sp){const left=committedLeft(sp);return sp.committed&&dayOneBase()?left+sum(takenOut(sp),x=>x.points):left;}
function takenOutPts(sp){return dayOneBase()?sum(takenOut(sp),x=>x.points):0;}
/* a story counts as done for a sprint only if it was done by the sprint's last day */
function doneBy(s,sp){return stState(s)==="done"&&(doneDate(s)||sp.end)<=sp.end;}
/* points done by the sprint's end (or by upto) */
function donePts(sp,upto){return sum(liveStories(sp).filter(s=>doneBy(s,sp)&&(!upto||(doneDate(s)||"")<=upto)),s=>s.points);}
/* the day a story joined the sprint: the start for committed stories, else Created or first seen */
function addedFrom(sp,s){if(!sp.committed||sp.committed.includes(s.id))return sp.start;let a=(s.created&&s.created>sp.start?s.created:null)||s.firstSeen||sp.start;
 const dd=doneDate(s);if(dd&&dd<a)a=dd;return a<sp.start?sp.start:a;}
/* upcoming, active or finished, by today's date */
function sprintStatus(sp){const t=today();return t<sp.start?"upcoming":t>sp.end?"finished":"active";}
/* the last n sprints that ended before this one and have stories */
function history(sp,n){return S.sprints.filter(x=>x.end<sp.start&&(x.stories||[]).length).sort((a,b)=>a.start<b.start?1:-1).slice(0,n||3);}
/* share of committed points done by the sprint's end */
function sayDo(sp){const c=committedPts(sp);if(!c)return null;const cset=new Set(sp.committed||[]);
 const d=sum(liveStories(sp).filter(s=>doneBy(s,sp)&&(!sp.committed||cset.has(s.id))),s=>s.points);return d/c;}
/* stories that weren't in the commitment */
function added(sp){if(!sp.committed)return [];const c=new Set(sp.committed);return liveStories(sp).filter(s=>!c.has(s.id));}
/* the approval recorded for an added story */
function appr(sp,id){return (sp.approvals||{})[id]||{status:"",note:""};}
const APPR={"":"Not recorded",approved:"Approved",rejected:"Not approved"};
/* scope change in a sprint: added, unapproved, removed and re-estimated points */
function scope(sp){const a=added(sp),c=committedPts(sp),ch=sp.changes||[];const un=a.filter(s=>appr(sp,s.id).status!=="approved");
 return {a,aPts:sum(a,s=>s.points),un,unPts:sum(un,s=>s.points),rem:ch.filter(x=>x.type==="removed"),remPts:sum([...new Map(ch.filter(x=>x.type==="removed").map(x=>[x.id,x])).values()],x=>x.points),
  re:ch.filter(x=>x.type==="reestimated"),reDelta:sum(ch.filter(x=>x.type==="reestimated"),x=>x.to-x.from),c,pct:c?sum(a,s=>s.points)/c:0};}
/* what was still open when a finished sprint ended */
function spill(sp){if(sprintStatus(sp)!=="finished")return null;const live=liveStories(sp),open=live.filter(s=>!doneBy(s,sp)),all=sum(live,s=>s.points);
 return {n:open.length,pts:sum(open,s=>s.points),rate:all?sum(open,s=>s.points)/all:0,stories:open};}
/* focus hours lost to one attendance code across the team */
function lostHours(sp,codeWanted){return sum(S.team,m=>{const pct=pctFor(sp,m)/100,sm=sp.attSum&&sp.attSum[m.id];return (sum(personDays(sp,m).filter(d=>code(sp,m.id,d)===codeWanted),()=>1)+(sm&&sm[codeWanted]||0))*S.settings.focusHours*pct;});}
const GOAL={"":"Not recorded",met:"Met",partly:"Partly met",missed:"Not met"};
const GOALC={met:"c-ok",partly:"c-warn",missed:"c-bad"};
/* how many sprint goals were met, partly met or missed */
function goalStats(sps){const r=sps.filter(x=>x.goalStatus);return {n:r.length,met:r.filter(x=>x.goalStatus==="met").length,partly:r.filter(x=>x.goalStatus==="partly").length,missed:r.filter(x=>x.goalStatus==="missed").length};}
/* '3 of 5 met' style text */
function goalTxt(g){return g.n?`${g.met} of ${g.n} met${g.partly?" · "+g.partly+" partly":""}`:"–";}
/* the selected team's sprints, oldest first */
function sortedSprints(){return S.sprints.slice().sort((a,b)=>a.start<b.start?-1:1);}
/* how many sprints an action has stayed open: sprints that started after the one it came from, up to today */
function actionAge(a){const from=S.sprints.find(x=>x.id===a.sprint);if(!from)return 0;const end=a.status==="done"&&a.doneAt?a.doneAt:today();return S.sprints.filter(x=>x.start>from.start&&x.start<=end).length;}
/* average and spread of points done over the last 6 finished sprints */
function velocity(){const fin=sortedSprints().filter(x=>sprintStatus(x)==="finished"&&(x.stories||[]).length).slice(-6).map(x=>donePts(x));
 if(!fin.length)return null;const avg=sum(fin)/fin.length,sd=fin.length>1?Math.sqrt(sum(fin,v=>(v-avg)**2)/(fin.length-1)):0;return {avg,sd,n:fin.length};}
/* a 0–1 ratio as a whole percentage, or – when unknown */
function pctTxt(v){return v==null||isNaN(v)?"–":Math.round(v*100)+"%";}
/* working days after a up to and including b */
/* working days a story has sat in its current state in this sprint: never counted from before the sprint started,
   so a story pulled in after months in the backlog starts at zero */
function stateStart(s,sp){if(s.stateSince)return s.stateSince>sp.start?s.stateSince:sp.start;
 /* no record yet (data from before 2.14): the state can't be older than the last edit in the sprint */
 const c=[s.updated,s.firstSeen].filter(x=>x&&x>sp.start).sort();return c.length?c.pop():sp.start;}
function stateAge(s,sp,end){return workDaysBetween(stateStart(s,sp),end||today());}
function workDaysBetween(a,b){if(!a||!b||a>=b)return 0;let n=0,d=a,ww=S.settings.workWeek,hol=holidayMap(),g=0;while(d<b&&g++<500){d=addDays(d,1);if(ww.includes(parseIso(d).getDay())&&!hol[d])n++;}return n;}

