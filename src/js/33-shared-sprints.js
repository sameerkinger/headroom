/* ---------- Teams that share a sprint calendar ---------- */
/* Each team keeps its own sprints (stories, leave marks and commitments differ), but most programs run every team on
   the same dates. A new team takes the running and upcoming sprints of the team you were on, a team with no sprints
   can copy another team's, and a new sprint can be created in every team at once. Only name and dates are copied. */
function liveOwnTeams(){return S.teams.filter(T=>!T.archived);}
/* the sprints of a team that haven't finished yet, earliest first */
function openSprintsOf(T){const t=today();return (T.sprints||[]).filter(x=>x.end>=t).sort((a,b)=>a.start<b.start?-1:1);}
/* the team to copy from: the given one if it has open sprints, else the first team that has any */
function sprintSource(not,prefer){const c=liveOwnTeams().filter(T=>T!==not&&openSprintsOf(T).length);return c.find(T=>T.id===prefer)||c[0]||null;}
/* after adding sprints: move off a finished sprint onto the one running today */
function toRunning(T){fixCurrent(T);const t=today(),c=(T.sprints||[]).find(x=>x.id===T.current),run=(T.sprints||[]).find(x=>x.start<=t&&x.end>=t);if(run&&(!c||c.end<t))T.current=run.id;}
function blankSprint(x){return {id:uid(),name:x.name,start:x.start,end:x.end,goal:"",att:{},events:[],stories:[],pct:{},committed:null};}
/* true when T already has a sprint that overlaps these dates */
function overlaps(T,a,b){return (T.sprints||[]).some(y=>y.start<=b&&y.end>=a);}
/* adds the source's open sprints to T, skipping any that overlap a sprint T already has; returns their names */
function copySprints(T,src){if(!T||!src||T===src)return [];T.sprints=T.sprints||[];const added=[];
 openSprintsOf(src).forEach(x=>{if(overlaps(T,x.start,x.end))return;const ns=blankSprint(x);T.sprints.push(ns);added.push(ns);});
 if(added.length)toRunning(T);return added.map(x=>x.name);}
/* a new sprint, created in the other teams too, unless they have a sprint on those dates; returns the teams it went to */
function sprintToAll(ns,from){const out=[];liveOwnTeams().forEach(T=>{if(T===from)return;T.sprints=T.sprints||[];if(overlaps(T,ns.start,ns.end))return;
 const x=blankSprint(ns);const prev=T.sprints.filter(y=>y.start<x.start).sort((a,b)=>a.start<b.start?1:-1)[0];if(prev&&prev.pct)x.pct=Object.assign({},prev.pct);
 T.sprints.push(x);toRunning(T);out.push(T.name);});
 return out;}
/* the offer shown where a team has no sprint yet */
function copyOffer(T){const src=sprintSource(T);if(!src)return "";const ns=openSprintsOf(src);
 return `<button class="primary" data-act="copySprints" data-from="${esc(src.id)}">Use ${esc(src.name)}'s sprints</button> <span class="muted small-t">${esc(ns.map(x=>x.name+" ("+niceDate(x.start)+" – "+niceDate(x.end)+")").join(", "))}. Same names and dates; this team's stories and leave stay its own.</span>`;}
/* stories that follow their people: when someone has left a team (moved, so archived there) and is active in T, their open
   stories in the other team's running or upcoming sprint move to T's sprint with the same start. The move is remembered
   on both sprints (movedIn, movedOut), so a later paste of either team's own export keeps it, and T's commitment counts
   the story if it was committed where it came from. It's a move, not a scope change: neither team logs it as taken out
   or added. Done stories stay where they were delivered. `only` limits the move to one person (by link). */
function rehome(T,dry,only){if(!T||isExt(T))return 0;const t=today();let n=0;const act=(T.team||[]).filter(m=>!m.archived);if(!act.length)return 0;
 const key=m=>m.link||m.id;
 /* the active person in T who is the archived person om: by link, or by name when neither copy has a link */
 const mine=om=>act.find(m=>key(m)===key(om))||((!om.link)&&act.find(m=>!m.link&&norm(m.name)===norm(om.name)))||null;
 liveOwnTeams().forEach(X=>{if(X===T||!(X.team||[]).some(m=>m.archived))return;(X.sprints||[]).filter(xs=>xs.end>=t).forEach(xs=>{const ts=(T.sprints||[]).find(y=>y.start===xs.start);if(!ts)return;
  const moving=[];(xs.stories||[]).forEach(s=>{const st=stState(s);if(st==="done"||st==="cancel")return;let om=null;
   if(s.pid)om=(X.team||[]).find(m=>m.id===s.pid)||null;
   else if(s.assignee){const p=withTeam(X,()=>matchPerson(s.assignee));om=p?(X.team||[]).find(m=>m.id===p)||null:null;}
   if(!om||!om.archived||(only&&key(om)!==only))return;const tm=mine(om);
   if(tm&&!(ts.stories||[]).some(y=>y.id===s.id))moving.push({s,tm});});
  if(!moving.length)return;if(dry){n+=moving.length;return;}const ids=new Set(moving.map(x=>x.s.id));ts.stories=ts.stories||[];ts.movedIn=ts.movedIn||{};xs.movedOut=xs.movedOut||{};
  moving.forEach(({s,tm})=>{const c=!!(xs.committed&&xs.committed.includes(s.id));ts.stories.push(Object.assign({},s,{pid:tm.id,module:""}));
   if(c&&Array.isArray(ts.committed)&&!ts.committed.includes(s.id))ts.committed.push(s.id);
   if(xs.approvals&&xs.approvals[s.id]){ts.approvals=ts.approvals||{};ts.approvals[s.id]=xs.approvals[s.id];delete xs.approvals[s.id];}
   ts.movedIn[s.id]={t:X.id,c};xs.movedOut[s.id]={t:T.id,c,p:true};if(ts.movedOut)delete ts.movedOut[s.id];});
  xs.stories=xs.stories.filter(s=>!ids.has(s.id));if(xs.committed)xs.committed=xs.committed.filter(id=>!ids.has(id));n+=ids.size;
  withTeam(X,()=>logChange("Moved "+ids.size+" "+(ids.size===1?"story":"stories")+" from "+xs.name+" to "+T.name+" with their people"));});});
 if(n&&!dry)MEMO=new WeakMap();return n;}
/* stories moved here with their people that a paste of this team's own export doesn't have: kept, so they don't vanish */
function keepMovedIn(sp,fresh,old){const mi=sp.movedIn||{},have=new Set(fresh.map(s=>s.id));Object.keys(mi).forEach(id=>{if(have.has(id))return;const o=old.get(id);if(o)fresh.push(o);else delete mi[id];});}
/* rows in this team's export for stories that moved to another team with their person: left out, unless the person is back here */
/* only moves with a person (p) are held back; a split routes by assignee each time, so its record never hides a row */
function dropMovedOut(sp,fresh,d,keep){const mo=sp.movedOut||{},me=activeT(),forget=id=>{if(!keep)delete mo[id];};return fresh.filter(s=>{if(!mo[s.id])return true;if(!mo[s.id].p||(d&&d.goesTo&&d.goesTo.get(s.id)===me)){forget(s.id);return true;}const m=s.pid&&S.team.find(x=>x.id===s.pid&&!x.archived);if(m){forget(s.id);return true;}return false;});}
/* existing teams that have fallen out of step: another team is in a sprint today and this one has no sprint on those
   dates. Offered on the team's dashboard and, for every team at once, on Leadership. */
function runningElsewhere(T){const t=today();if(!T||isExt(T)||(T.sprints||[]).some(x=>x.start<=t&&x.end>=t))return null;
 for(const X of liveOwnTeams()){if(X===T)continue;const run=(X.sprints||[]).find(x=>x.start<=t&&x.end>=t);if(run&&!overlaps(T,run.start,run.end))return {X,sp:run};}return null;}
function teamsOutOfStep(){return liveOwnTeams().map(T=>({T,r:runningElsewhere(T)})).filter(x=>x.r);}
/* gives every team out of step the running and upcoming sprints of the team that has them */
function lineUpAll(){const done=[];teamsOutOfStep().forEach(({T,r})=>{const got=copySprints(T,r.X);if(got.length){withTeam(T,()=>logChange("Copied "+got.join(", ")+" from "+r.X.name));rehome(T);done.push(T.name);}});return done;}
/* ---------- A story's status travels with it between teams ---------- */
/* When a story reaches this team's sprint from another team's sprint with the same start (a split export, a person
   moving), it keeps what it was there: committed at the start, or added mid-sprint on the day it first appeared. Without
   this, the new team's first paste would count stories added mid-sprint elsewhere as part of its commitment. */
/* mode "import": everything another team's same-start sprint knows (used only for stories a split sends here).
   mode "repair": only clear moves: records aimed at T, and removals logged on the day T's sprint got its first paste
   (how 2.20.0-2.20.3 recorded a split), so a story T committed or added on its own is never touched. */
function firstPasteDay(sp){const d=Object.keys(pasteDays0(sp)).sort();return d[0]||null;}
function inheritMap(sp,T,mode){T=T||activeT();if(!T||!sp)return new Map();return memo("inh",T.id+"|"+sp.id+"|"+(mode||"import"),()=>inheritMap0(sp,T,mode||"import"));}
function inheritMap0(sp,T,mode){const M=new Map(),fp=mode==="repair"?firstPasteDay(sp):null;
 liveOwnTeams().forEach(X=>{if(X===T)return;(X.sprints||[]).filter(xs=>xs.start===sp.start&&Array.isArray(xs.committed)).forEach(xs=>{const com=new Set(xs.committed);
  (xs.changes||[]).forEach(c=>{if(c.type==="removed"&&!M.has(c.id)&&(mode==="import"||(fp&&c.date===fp)))M.set(c.id,{c:com.has(c.id),firstSeen:null,holds:false,X});});
  /* stories this sprint handed to T, with how they counted and when they first appeared */
  Object.entries(xs.movedOut||{}).forEach(([id,v])=>{if(v.t===T.id)M.set(id,{c:!!v.c,firstSeen:v.f||null,holds:false,X});});
  if(mode==="import")(xs.stories||[]).forEach(s=>M.set(s.id,{c:com.has(s.id),firstSeen:s.firstSeen||null,holds:true,X}));});});
 return M;}
/* fixes this sprint's commitment and first-seen dates for stories that came from another team; returns how many changed */
function repairInherited(sp,T,dry){T=T||activeT();if(!sp||!Array.isArray(sp.committed))return 0;const M=new Map(inheritMap(sp,T,"repair"));
 /* stories that moved here with their person remember how they counted there */
 Object.entries(sp.movedIn||{}).forEach(([id,v])=>{if(!M.has(id))M.set(id,{c:!!v.c,firstSeen:null,holds:false,X:null});});if(!M.size)return 0;let n=0;const com=new Set(sp.committed);
 (sp.stories||[]).forEach(s=>{const h=M.get(s.id);if(!h)return;
  if(!h.c&&com.has(s.id)){n++;if(!dry){com.delete(s.id);if(h.firstSeen&&(!s.firstSeen||h.firstSeen<s.firstSeen||s.firstSeen<=sp.start))s.firstSeen=h.firstSeen<sp.start?sp.start:h.firstSeen;}}
  else if(h.c&&!com.has(s.id)){n++;if(!dry)com.add(s.id);}});
 if(n&&!dry){sp.committed=[...com];MEMO=new WeakMap();}return n;}
/* stories logged as taken out of this sprint that are now in another team's sprint with the same start: they moved
   (a split export or a person moving, before 2.20.4 kept track), so the removal comes off the log */
function fixMovedRemovals(sp,T,dry){T=T||activeT();if(!sp||!(sp.changes||[]).length)return 0;if(dry)return memo("fmr",T.id+"|"+sp.id,()=>fixMovedRemovals0(sp,T,true));return fixMovedRemovals0(sp,T,false);}
function fixMovedRemovals0(sp,T,dry){const held=new Map();
 liveOwnTeams().forEach(X=>{if(X===T)return;(X.sprints||[]).filter(x=>x.start===sp.start).forEach(x=>(x.stories||[]).forEach(s=>held.set(s.id,X)));});
 const live=new Set(liveStories(sp).map(s=>s.id)),fp=new Map();
 const mv=sp.changes.filter(c=>{if(c.type!=="removed"||!held.has(c.id)||live.has(c.id)||remWhy(sp,c).why)return false;const X=held.get(c.id);
  if(!fp.has(X))fp.set(X,(X.sprints||[]).filter(x=>x.start===sp.start).map(firstPasteDay).filter(Boolean).sort()[0]||null);return fp.get(X)===c.date;});if(dry||!mv.length)return mv.length;
 sp.movedOut=sp.movedOut||{};mv.forEach(c=>{sp.movedOut[c.id]={t:held.get(c.id).id,c:!!(sp.committed&&sp.committed.includes(c.id))};if(sp.remWhy)delete sp.remWhy[remKey(c)];});
 sp.changes=sp.changes.filter(c=>!mv.includes(c));MEMO=new WeakMap();return mv.length;}
