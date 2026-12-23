/* ---------- storage ---------- */
function defaults(){return {version:DATA_VERSION,deleted:{},settings:{palette:Object.assign({},PALETTES.brand),testStates:"Ready for testing, Testing, In test, QA, In QA, Ready for QA",blockedStates:"Blocked, On hold, Impeded",pointLabels:"",estimation:"hours",privacy:{names:false},rules:defRules(),focusHours:6,hoursPerPoint:4,sprintDays:10,workWeek:[1,2,3,4,5],staleDays:3,ceremonyHours:0,dateOrder:"DMY",
 doneStates:"Complete, Completed, Closed, Done, Resolved, Accepted",cancelStates:"Cancelled, Canceled, Removed, Won't do, Rejected",holidays:INDIA.map(h=>({date:h[0],name:h[1]}))},
 teams:[],active:null,log:[]};}
/* an empty Scrum team with every list the views expect */
function newTeam(name){return {id:uid(),name,team:[],sprints:[],current:null,mapping:null,actions:[],blockers:[],reserve:0,ignore:[]};}
/* keep one copy of the data from before each update, and remember what changed since */
function upgradeCheck(){let last=null;try{last=localStorage.getItem(KEY+".app");}catch(e){}
 if(last&&last!==VERSION&&S.teams.length){BEFORE={from:last,to:VERSION,at:new Date().toISOString(),data:JSON.parse(J(S))};kvSet("before",BEFORE).catch(e=>console.warn(e));UPDATED=last;}
 try{if(!NEWER)localStorage.setItem(KEY+".app",VERSION);}catch(e){}}
/* the copy of the data saved just before this version first opened, if any */
function beforeUpdate(){return BEFORE;}
/* hand a file to the browser's downloads; nothing leaves the computer */
function downloadText(text,type,name){const u=URL.createObjectURL(new Blob([text],{type}));const l=document.createElement("a");l.href=u;l.download=name;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),1000);}
function downloadJson(obj,name){downloadText(JSON.stringify(obj,null,1),"application/json",name);}
/* release notes newer than the version this browser last ran */
function whatsNew(since){return CHANGES.filter(([v])=>vNum(v)>vNum(since)&&vNum(v)<=vNum(VERSION));}
/* S.team, S.sprints, S.current and S.mapping always point at the selected Scrum team */
/* Everything loaded from storage, a backup or the shared file passes through clean(): unknown keys dropped, types forced,
   dates, leave codes, statuses and colours checked. Data written by someone else can't inject markup or break rendering. */
const isObj=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const BADK=new Set(["__proto__","constructor","prototype"]),ISO=/^\d{4}-\d{2}-\d{2}$/,HEX=/^#[0-9a-fA-F]{6}$/;
const arr=v=>Array.isArray(v)?v:[];
/* a key is safe to use on a plain object only if it isn't something every object already has (__proto__, constructor, toString...) */
const okKey=k=>typeof k==="string"&&k.length>0&&k.length<=120&&!(k in Object.prototype);
/* ids we create or keep: short, plain characters, never a built-in property name; anything else gets a fresh id */
const sid=v=>{const x=typeof v==="string"?v.trim():"";return /^[\w.:-]{1,80}$/.test(x)&&okKey(x)?x:uid();};
/* story ids come from the export and must stay stable between pastes, so an unsafe one is prefixed rather than replaced */
const storyId=v=>{const x=str(v,80).trim();return !x?"":okKey(x)?x:"id:"+x;};
const str=(v,max)=>typeof v==="string"||typeof v==="number"?String(v).slice(0,max||500):"";
const num=(v,def,min,max)=>{const n=Number(v);return Number.isFinite(n)&&n>=min&&n<=max?n:def;};
const isoOr=(v,def)=>typeof v==="string"&&ISO.test(v)&&iso(parseIso(v))===v?v:def;
/* plain copy of untrusted JSON: drops __proto__/constructor/prototype keys, caps depth and array length */
function deepClean(x,depth){if(depth>14)return null;if(Array.isArray(x))return x.slice(0,50000).map(v=>deepClean(v,depth+1));
 if(x&&typeof x==="object"){const o={};Object.keys(x).forEach(k=>{if(!BADK.has(k))o[k]=deepClean(x[k],depth+1);});return o;}return x;}
/* one story from storage or a file, with every field typed and length-limited */
function cleanStory(x){return {id:storyId(x.id),title:str(x.title,300),assignee:str(x.assignee,120),pid:typeof x.pid==="string"?x.pid:null,points:num(x.points,0,0,1000),unpointed:!!x.unpointed,
 state:str(x.state,80),openedBy:str(x.openedBy,120),epic:str(x.epic,160),closed:isoOr(x.closed,""),updated:isoOr(x.updated,""),created:isoOr(x.created,""),released:isoOr(x.released,""),module:str(x.module,80),firstSeen:isoOr(x.firstSeen,null),doneSeen:isoOr(x.doneSeen,null),stateSince:isoOr(x.stateSince,null),blocked:!!x.blocked};}
/* one sprint, validated; returns null for impossible dates so a bad record can't break the views */
function cleanSprint(x){const start=isoOr(x.start,null),end=isoOr(x.end,null);if(!start||!end||end<start||(parseIso(end)-parseIso(start))/864e5>400)return null;
 const att={};if(isObj(x.att))Object.keys(x.att).filter(okKey).forEach(pid=>{const row=x.att[pid];if(!isObj(row))return;const r={};Object.keys(row).forEach(d=>{const c=Object.prototype.hasOwnProperty.call(OLDCODE,row[d])?OLDCODE[row[d]]:row[d];/* older files: sick becomes not available; office, home and remote become available */if(ISO.test(d)&&typeof c==="string"&&c&&Object.prototype.hasOwnProperty.call(CODES,c))r[d]=c;});att[pid]=r;});
 const pct={};if(isObj(x.pct))Object.keys(x.pct).filter(okKey).forEach(k=>{const v=num(x.pct[k],null,0,100);if(v!=null)pct[k]=v;});
 const ap={};if(isObj(x.approvals))Object.keys(x.approvals).filter(okKey).forEach(k=>{const a=x.approvals[k];if(isObj(a))ap[k]={status:["approved","rejected"].includes(a.status)?a.status:"",note:str(a.note,300),by:str(a.by,80),at:typeof a.at==="string"&&!isNaN(Date.parse(a.at))?a.at:"",
  /* what made room for an approved addition: a story moved out, or the risk accepted on purpose */
  trade:a.status==="approved"&&isObj(a.trade)&&["swap","risk"].includes(a.trade.kind)?{kind:a.trade.kind,out:a.trade.kind==="swap"?str(a.trade.out,60):""}:null};});
 return {id:sid(x.id),name:str(x.name,80)||"Sprint",start,end,goal:str(x.goal,300),goalStatus:["met","partly","missed"].includes(x.goalStatus)?x.goalStatus:"",goalNote:str(x.goalNote,300),
  att,pct,events:arr(x.events).filter(isObj).map(e=>({date:isoOr(e.date,start),label:str(e.label,120),hours:num(e.hours,0,0,24)})),
  stories:arr(x.stories).filter(isObj).map(cleanStory).filter(s=>s.id),committed:Array.isArray(x.committed)?x.committed.map(storyId).filter(Boolean):null,approvals:ap,
  remWhy:isObj(x.remWhy)?Object.fromEntries(Object.keys(x.remWhy).filter(k=>k.length<=100&&okKey(k)&&isObj(x.remWhy[k])).slice(0,500).map(k=>{const w=x.remWhy[k];return [k,{why:Object.prototype.hasOwnProperty.call(REMWHY,w.why)?w.why:"",note:str(w.note,300),po:w.po===true,by:str(w.by,80),at:typeof w.at==="string"&&w.at.length<=40&&!isNaN(Date.parse(w.at))?new Date(w.at).toISOString():""}];})):{},
  changes:arr(x.changes).filter(c=>isObj(c)&&(c.type==="removed"||c.type==="reestimated")).map(c=>({type:c.type,id:storyId(c.id),title:str(c.title,300),points:num(c.points,0,0,1000),from:num(c.from,0,0,1000),to:num(c.to,0,0,1000),owner:typeof c.owner==="string"?c.owner:null,by:str(c.by,120),date:isoOr(c.date,start)})),
  snaps:isObj(x.snaps)?Object.fromEntries(Object.keys(x.snaps).filter(d=>ISO.test(d)&&isObj(x.snaps[d])).slice(0,400).map(d=>{const v=x.snaps[d];return [d,{done:num(v.done,0,0,1e5),open:num(v.open,0,0,1e5),scope:num(v.scope,0,0,1e5),n:Math.round(num(v.n,0,0,1e5)),test:num(v.test,0,0,1e5)}];})):{},
  confirm:isObj(x.confirm)?Object.fromEntries(Object.keys(x.confirm).filter(k=>okKey(k)&&typeof x.confirm[k]==="string"&&!isNaN(Date.parse(x.confirm[k]))).map(k=>[k,x.confirm[k]])):{},
  dismissed:isObj(x.dismissed)?Object.fromEntries(Object.keys(x.dismissed).filter(k=>/^[a-z-]{1,40}$/.test(k)&&okKey(k)&&x.dismissed[k]===true).map(k=>[k,true])):{},
  interrupts:arr(x.interrupts).filter(isObj).map(i=>({id:sid(i.id),date:isoOr(i.date,start),hours:num(i.hours,0,0,500),type:["incident","support","other"].includes(i.type)?i.type:"other",note:str(i.note,200),by:str(i.by,80)})),
  importedAt:typeof x.importedAt==="string"&&!isNaN(Date.parse(x.importedAt))?x.importedAt:null,
  attSum:isObj(x.attSum)?Object.fromEntries(Object.keys(x.attSum).filter(okKey).filter(k=>isObj(x.attSum[k])).map(k=>[k,{P:Math.round(num(x.attSum[k].P,0,0,400)),HD:Math.round(num(x.attSum[k].HD,0,0,400)),ev:num(x.attSum[k].ev,0,0,5000)}])):{},
  standups:arr(x.standups).filter(r=>isObj(r)&&isoOr(r.date,null)).slice(-200).map(r=>({id:sid(r.id),date:r.date,start:typeof r.start==="string"&&!isNaN(Date.parse(r.start))?r.start:new Date(0).toISOString(),end:typeof r.end==="string"&&!isNaN(Date.parse(r.end))?r.end:"",mode:r.mode==="story"?"story":"person",
   entries:arr(r.entries).filter(isObj).slice(0,400).map(e=>({id:sid(e.id),pid:typeof e.pid==="string"&&okKey(e.pid)?e.pid:"",story:storyId(e.story),did:str(e.did,300),next:str(e.next,300),status:["ok","help","blocker"].includes(e.status)?e.status:"ok",blocker:typeof e.blocker==="string"&&okKey(e.blocker)?e.blocker:"",blk:str(e.blk,300),same:e.same===true,tag:["ok","same","test","done","help","blocked"].includes(e.tag)?e.tag:"",...keepExtra(e,["id","pid","story","did","next","status","blocker","blk","same","tag","at","by"]),at:typeof e.at==="string"&&!isNaN(Date.parse(e.at))?e.at:"",by:str(e.by,80)}))})),
  pruned:!!x.pruned,movedIn:cleanMoved(x.movedIn),movedOut:cleanMoved(x.movedOut),...keepExtra(x,["id","name","start","end","goal","goalStatus","goalNote","att","pct","events","stories","committed","approvals","remWhy","changes","snaps","confirm","dismissed","interrupts","importedAt","standups","attSum","pruned","movedIn","movedOut"])};}
/* stories moved between teams with their people: story id -> {t: the other team's id, c: committed where it came from} */
function cleanMoved(m){if(!isObj(m))return {};return Object.fromEntries(Object.keys(m).filter(k=>k.length<=100&&okKey(k)&&isObj(m[k])&&typeof m[k].t==="string").slice(0,2000).map(k=>[k,Object.assign({t:sid(m[k].t),c:m[k].c===true},/^\d{4}-\d{2}-\d{2}$/.test(m[k].f||"")?{f:m[k].f}:{},m[k].p===true?{p:true}:{})]));}
/* fields a newer version added are carried through untouched, so an older copy never erases them when it syncs */
/* planned leave on a person: whole days off from–to, or one half day; no reason is ever recorded. Entries without an id get one from their dates, so loading twice gives the same data */
function cleanLeave(a){const seen=new Set();return arr(a).filter(isObj).map(x=>{const from=isoOr(x.from,null),to=isoOr(x.to,null)||from;
 if(!from||to<from||(parseIso(to)-parseIso(from))/864e5>180)return null;const raw=typeof x.id==="string"?x.id.trim():"",id=/^[\w.:-]{1,80}$/.test(raw)&&okKey(raw)?raw:"lv"+from.replace(/-/g,"")+to.replace(/-/g,"");
 if(seen.has(id))return null;seen.add(id);return {id,from,to,half:!!x.half&&from===to};}).filter(Boolean).sort((a,b)=>a.from<b.from?1:-1).slice(0,200).reverse();}
const cleanHols=h=>arr(h).filter(x=>isObj(x)&&isoOr(x.date,null)).map(x=>({date:x.date,name:str(x.name,100)})).slice(0,400);
/* holiday calendars for other locations; the main list (settings.holidays) is the default calendar */
function cleanCals(a){const seen=new Set();return arr(a).filter(isObj).map(c=>{const id=typeof c.id==="string"&&/^[\w.:-]{1,80}$/.test(c.id)&&okKey(c.id)?c.id:"";
 if(!id||seen.has(id))return null;seen.add(id);return {id,name:str(c.name,60)||"Calendar",holidays:cleanHols(c.holidays)};}).filter(Boolean).slice(0,20);}
function keepExtra(o,known){const k=new Set(known),out={};Object.keys(o).forEach(x=>{if(!k.has(x)&&okKey(x)&&/^[A-Za-z][A-Za-z0-9_]{0,40}$/.test(x))out[x]=o[x];});return out;}
/* one team with its people, sprints, actions, blockers and cross-team answers validated */
function cleanTeam(t){const mp=isObj(t.mapping)&&isObj(t.mapping.map)?{map:Object.fromEntries(FIELDS.map(([k])=>[k,Math.round(num(t.mapping.map[k],-1,-1,500))])),preset:str(t.mapping.preset,20),headers:arr(t.mapping.headers).map(h=>str(h,200))}:null;
 return {...keepExtra(t,["id","name","archived","current","mapping","team","sprints","actions","blockers","reserve","moduleVal","ignore","answers","blockClose","backlog","backlogLog","idNames","noCap","pods"]),id:sid(t.id),noCap:t.noCap===true,
  pods:(()=>{const seen=new Set();return arr(t.pods).filter(p=>isObj(p)&&typeof p.name==="string"&&p.name.trim()).filter((p,i,a)=>a.findIndex(q=>isObj(q)&&norm(q.name)===norm(p.name))===i).slice(0,30).map((p,i)=>{let id=typeof p.id==="string"&&/^[\w.:-]{1,80}$/.test(p.id)&&okKey(p.id)?p.id:"pod"+hashId(t.id+"|pod|"+i+"|"+p.name);if(seen.has(id))id="pod"+hashId(t.id+"|podx|"+i+"|"+p.name);seen.add(id);return {id,name:str(p.name,60)};});})(),
  idNames:isObj(t.idNames)?Object.fromEntries(Object.keys(t.idNames).filter(k=>k.length<=40&&okKey(k)&&typeof t.idNames[k]==="string"&&t.idNames[k].trim()).slice(-500).map(k=>[k,str(t.idNames[k],120)])):{},name:str(t.name,80)||"Team",archived:t.archived===true,current:typeof t.current==="string"?t.current:null,mapping:mp,
  team:arr(t.team).filter(isObj).map(m=>({id:sid(m.id),name:str(m.name,120)||"(no name)",role:str(m.role,80),pct:num(m.pct,100,0,100),aliases:arr(m.aliases).map(a=>str(a,120)).filter(Boolean),company:str(m.company,80),archived:!!m.archived,link:typeof m.link==="string"&&m.link.trim()?sid(m.link):"",leave:cleanLeave(m.leave),cal:typeof m.cal==="string"&&/^[\w.:-]{1,80}$/.test(m.cal)&&okKey(m.cal)?m.cal:"",...(()=>{const ok=x=>typeof x==="string"&&/^[\w.:-]{1,80}$/.test(x)&&okKey(x);let ps=[...new Set(arr(m.pods).filter(ok))].slice(0,10);if(ok(m.pod)&&ps[0]!==m.pod)ps=[m.pod].concat(ps.filter(x=>x!==m.pod)).slice(0,10); /* an older copy changes only pod: it becomes the main POD */return {pods:ps,pod:ps[0]||""};})(),...keepExtra(m,["id","name","role","pct","aliases","company","archived","link","leave","cal","pod","pods"])})),
  sprints:arr(t.sprints).filter(isObj).map(cleanSprint).filter(Boolean),
  actions:arr(t.actions).filter(isObj).map(a=>({id:sid(a.id),text:str(a.text,500),owner:str(a.owner,60),sprint:str(a.sprint,60),status:a.status==="done"?"done":"open",createdAt:isoOr(a.createdAt,""),doneAt:isoOr(a.doneAt,null),rule:str(a.rule,40),metric:["spill","scope","late","big","blockers","unplanned","sayDo","load"].includes(a.metric)?a.metric:"",baseline:a.baseline==null?null:num(a.baseline,null,-1e6,1e6)})),
  backlog:isObj(t.backlog)&&Array.isArray(t.backlog.items)&&!isNaN(Date.parse(t.backlog.at||""))?{at:new Date(t.backlog.at).toISOString(),more:num(t.backlog.more,0,0,1e6),cols:Object.fromEntries(["ac","desc","dep","updated","rank"].map(k=>[k,!!(isObj(t.backlog.cols)&&t.backlog.cols[k])])),
   items:t.backlog.items.filter((x,i,a)=>isObj(x)&&typeof x.id==="string"&&x.id&&x.id.length<=80&&okKey(x.id)&&a.findIndex(y=>isObj(y)&&y.id===x.id)===i).slice(0,BL_MAX).map((x,i)=>({id:x.id,title:str(x.title,200),points:num(x.points,0,0,1000),unpointed:x.unpointed===true,state:str(x.state,60),blocked:x.blocked===true,updated:isoOr(x.updated,""),epic:str(x.epic,120),ac:typeof x.ac==="boolean"?x.ac:null,desc:typeof x.desc==="boolean"?x.desc:null,dep:typeof x.dep==="boolean"?x.dep:null,rank:i+1}))}:null,
  backlogLog:Array.isArray(t.backlogLog)?t.backlogLog.filter(x=>isObj(x)&&!isNaN(Date.parse(x.at||""))).slice(-24).map(x=>({at:new Date(x.at).toISOString(),n:num(x.n,0,0,1e6),ready:num(x.ready,0,0,1e6),pts:num(x.pts,0,0,1e7)})):[],
  blockClose:isObj(t.blockClose)?Object.fromEntries(Object.keys(t.blockClose).filter(k=>k.length<=80&&okKey(k)&&isObj(t.blockClose[k])).slice(0,2000).map(k=>{const c=t.blockClose[k];return [k,{status:c.status==="dropped"?"dropped":"resolved",at:typeof c.at==="string"&&c.at.length<=40&&!isNaN(Date.parse(c.at))?new Date(c.at).toISOString():"",by:str(c.by,80)}];})):{},
  reserve:num(t.reserve,0,0,90),moduleVal:str(t.moduleVal,120),ignore:[...new Set(arr(t.ignore).map(x=>str(x,120)).filter(Boolean))].slice(0,500),
  answers:isObj(t.answers)?Object.fromEntries(Object.keys(t.answers).filter(k=>/^[\w.:-]{1,80}$/.test(k)&&okKey(k)&&isObj(t.answers[k])).map(k=>{const a=t.answers[k];return [k,{accept:["accepted","declined"].includes(a.accept)?a.accept:"",promised:isoOr(a.promised,""),reply:str(a.reply,300),respondedBy:str(a.respondedBy,80)}];})):{},
  blockers:arr(t.blockers).filter(isObj).map(b=>({id:sid(b.id),kind:["impediment","team","outside"].includes(b.kind)?b.kind:"impediment",text:str(b.text,400),story:str(b.story,80),onTeam:str(b.onTeam,60),onText:str(b.onText,120),owner:str(b.owner,60),raised:isoOr(b.raised,""),due:isoOr(b.due,""),status:b.status==="resolved"?"resolved":"open",resolvedAt:isoOr(b.resolvedAt,""),by:str(b.by,80),accept:["accepted","declined"].includes(b.accept)?b.accept:"",promised:isoOr(b.promised,""),reply:str(b.reply,300),respondedBy:str(b.respondedBy,80),notes:str(b.notes,500)}))};}
/* settings with every number range-checked and every colour a 6-digit hex */
function defRules(){return Object.fromEntries(RULEDEF.map(([k,,d])=>[k,d]));}
/* every rule a number from 0 to 300, and each pair in the right order (amber before red) */
function cleanRules(x){const r=isObj(x)?x:{},out=Object.fromEntries(RULEDEF.map(([k,,d])=>[k,Math.round(num(r[k],d,0,300))]));
 RULEPAIRS.forEach(([a,b])=>{if(out[a]>out[b]){const t=out[a];out[a]=out[b];out[b]=t;}});return out;}
function cleanSettings(x){const D=defaults().settings,s=isObj(x)?x:{},pal=isObj(s.palette)?s.palette:{};
 const ww=[...new Set(arr(s.workWeek).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<=6))];
 return {palette:Object.fromEntries(PSLOTS.map(([k])=>[k,typeof pal[k]==="string"&&HEX.test(pal[k])?pal[k].toUpperCase():PALETTES.brand[k]])),
  testShare:num(s.testShare,15,0,100),focusHours:num(s.focusHours,D.focusHours,0.5,24),hoursPerPoint:num(s.hoursPerPoint,D.hoursPerPoint,0.1,100),sprintDays:Math.round(num(s.sprintDays,D.sprintDays,1,60)),
  workWeek:ww.length?ww.sort():D.workWeek,staleDays:Math.round(num(s.staleDays,D.staleDays,1,60)),ceremonyHours:num(s.ceremonyHours,0,0,200),dateOrder:s.dateOrder==="MDY"?"MDY":"DMY",commitBase:s.commitBase==="left"?"left":"dayone",
  testStates:typeof s.testStates==="string"?str(s.testStates,1000):D.testStates,doneStates:typeof s.doneStates==="string"?str(s.doneStates,1000):D.doneStates,cancelStates:typeof s.cancelStates==="string"?str(s.cancelStates,1000):D.cancelStates,
  blockedStates:typeof s.blockedStates==="string"?str(s.blockedStates,1000):D.blockedStates,pointLabels:typeof s.pointLabels==="string"?str(s.pointLabels,1000):"",
  holidays:Array.isArray(s.holidays)?cleanHols(s.holidays):D.holidays,calendars:cleanCals(s.calendars),
  features:cleanFeatures(s.features),rules:cleanRules(s.rules),retention:[0,6,12,24].includes(Number(s.retention))?Number(s.retention):0,...keepExtra(s,["retention","palette","focusHours","hoursPerPoint","sprintDays","workWeek","staleDays","ceremonyHours","dateOrder","commitBase","testStates","doneStates","cancelStates","blockedStates","pointLabels","holidays","calendars","testShare","estimation","privacy","features","rules"]),
  estimation:s.estimation==="relative"?"relative":"hours",privacy:{...keepExtra(isObj(s.privacy)?s.privacy:{},["names"]),names:!!(isObj(s.privacy)&&s.privacy.names)}};}
/* small stable hash (djb2) for ids of items in watched files that have none */
/* deleted ids -> when; kept for a year, newest 5000 */
function cleanDeleted(x){if(!isObj(x))return {};const cut=Date.now()-365*864e5;return Object.fromEntries(Object.keys(x).filter(k=>okKey(k)&&typeof x[k]==="string"&&Date.parse(x[k])>cut).sort((a,b)=>x[a]<x[b]?1:-1).slice(0,5000).map(k=>[k,x[k]]));}
/* removes anything whose id was deleted, in any copy: teams, people (and their leave), sprints, blockers, actions, unplanned work, history lines */
function purgeDeleted(d){const D=d.deleted||{},gone=id=>Object.prototype.hasOwnProperty.call(D,id);if(!Object.keys(D).length)return d;
 d.teams=arr(d.teams).filter(t=>!gone(t.id));d.teams.forEach(t=>{t.team=arr(t.team).filter(m=>!gone(m.id));
  t.sprints=arr(t.sprints).filter(x=>!gone(x.id));t.blockers=arr(t.blockers).filter(b=>!gone(b.id));t.actions=arr(t.actions).filter(a=>!gone(a.id));
  t.sprints.forEach(x=>{[x.att,x.attSum,x.pct,x.confirm].forEach(o=>{if(isObj(o))Object.keys(o).filter(gone).forEach(k=>delete o[k]);});x.interrupts=arr(x.interrupts).filter(i=>!gone(i.id));
   x.standups=arr(x.standups).filter(r=>!gone(r.id));x.standups.forEach(r=>{r.entries=arr(r.entries).filter(e=>!gone(e.id)&&!(e.pid&&gone(e.pid)));});
   arr(x.stories).forEach(st=>{if(st.pid&&gone(st.pid))st.pid=null;});});});
 d.log=arr(d.log).filter(l=>!gone(l.id));return d;}
/* data minimisation: after the chosen number of months, a finished sprint keeps only each person's count of days off
   and half days. Capacity, hours off and trends still add up; which day someone was off is gone. */
/* the cut-off last applied: sprints that ended before it hold counts only, so planned leave no longer applies to them */
let RETCUT="";
function applyRetention(d,cutAt){const mo=(d.settings||{}).retention||0;if(!mo){RETCUT="";return d;}
 /* months counted as 30.44 days, so the cut-off never jumps a month at the end of a long month */
 const cut=cutAt||addDays(today(),-Math.round(mo*30.44)),st=d.settings||{},ww=arr(st.workWeek),hol={};arr(st.holidays).forEach(h=>{if(h&&h.date)hol[h.date]=1;});RETCUT=cut;
 const cals={};arr(st.calendars).forEach(c=>{if(isObj(c)&&typeof c.id==="string"){const o={};arr(c.holidays).forEach(h=>{if(isObj(h)&&h.date)o[h.date]=1;});cals[c.id]=o;}});
 /* planned leave by link group, so a person in two teams has one set of leave */
 const grp={};arr(d.teams).forEach(t=>arr(t.team).forEach(m=>{if(!isObj(m))return;const k=m.link||m.id;(grp[k]=grp[k]||[]).push(...arr(m.leave).filter(isObj));}));
 const plan=(m,day)=>{for(const x of grp[m.link||m.id]||[]){if(typeof x.from==="string"&&x.from<=day&&day<=(x.to||x.from))return x.half?"HD":"P";}return "";};
 arr(d.teams).forEach(t=>{const ppl=arr(t.team).filter(isObj),byId={};ppl.forEach(m=>byId[m.id]=m);
  arr(t.sprints).forEach(x=>{if(!x.end||x.end>=cut)return;
   /* an old sprint always loses its day-level marks, even one already pruned (a mark synced in later, or a tampered flag);
      planned leave is counted only the first time, so it's never counted twice */
   const done=!!x.pruned,hasAtt=isObj(x.att)&&Object.keys(x.att).length,hasPlan=!done&&ppl.some(m=>(grp[m.link||m.id]||[]).some(l=>l.from<=x.end&&(l.to||l.from)>=x.start));
   if(!hasAtt&&!hasPlan)return;
   const evOn=day=>sum(arr(x.events).filter(e=>e.date===day),e=>Number(e.hours)||0);x.att=isObj(x.att)?x.att:{};
   x.attSum=isObj(x.attSum)?x.attSum:{};new Set([...Object.keys(x.att),...ppl.map(m=>m.id)]).forEach(pid=>{if(!okKey(pid))return;const m=byId[pid],r=x.att[pid]||{},h=m&&m.cal&&cals[m.cal]||hol,a=x.attSum[pid]=x.attSum[pid]||{P:0,HD:0,ev:0};
    let day=x.start,g=0;while(day<=x.end&&g++<800){if(ww.includes(parseIso(day).getDay())&&!h[day]){const c=r[day]||(m&&!done?plan(m,day):"");if(c==="P"){a.P++;a.ev=(a.ev||0)+evOn(day);}else if(c==="HD"){a.HD++;a.ev=(a.ev||0)+evOn(day)*0.5;}}day=addDays(day,1);}
    if(!a.P&&!a.HD)delete x.attSum[pid];});
   x.att={};x.confirm={};x.pruned=true;});});
 /* the exact dates of old leave go too: only the counts above remain */
 arr(d.teams).forEach(t=>arr(t.team).forEach(m=>{if(isObj(m)&&Array.isArray(m.leave))m.leave=m.leave.filter(l=>!isObj(l)||typeof l.to!=="string"||l.to>=cut);}));
 return d;}
function tomb(...ids){S.deleted=S.deleted||{};const at=new Date().toISOString();ids.filter(okKey).forEach(id=>S.deleted[id]=at);}
function hashId(txt){let h=5381;for(let i=0;i<txt.length;i++)h=((h<<5)+h+txt.charCodeAt(i))|0;return (h>>>0).toString(36);}
/* a watched (read-only) team file: validated, version-checked, with stable ids for items that lack one */
function parseExt(d,key){if(!isObj(d)||!(Array.isArray(d.teams)||Array.isArray(d.team)||Array.isArray(d.sprints)))throw new Error("not a Headroom file");const v=Number(d.version)||1;if(v>DATA_VERSION){const e=new Error("made by a newer Headroom; update this copy to read it");e.need=v;throw e;}
 d=deepClean(d,0);let teams=arr(d.teams);if(!teams.length&&(d.team||d.sprints))teams=[{name:"Team",team:d.team||[],sprints:d.sprints||[]}];
 /* items without an id get one built from the file and their position, so links to them survive re-reads */
 teams=teams.filter(isObj).slice(0,50).map((t,i)=>{if(!t.id||sid(t.id)!==t.id)t.id="x"+hashId((key||"")+"|team|"+i+"|"+(t.name||""));arr(t.blockers).forEach((b,j)=>{if(isObj(b)&&(!b.id||sid(b.id)!==b.id))b.id="x"+hashId(t.id+"|b|"+j);});arr(t.team).forEach((m,j)=>{if(isObj(m)&&(!m.id||sid(m.id)!==m.id))m.id="x"+hashId(t.id+"|m|"+j);});return t;});
 return {teams:teams.map(cleanTeam),settings:cleanSettings(d.settings)};}
/* turns loaded data into the app's state: migrates old shapes, cleans everything, adds the S.team/S.sprints shortcuts */
function wrap(d){d=deepClean(isObj(d)?d:{},0);const dv=Number(d.version)||1;if(dv>DATA_VERSION)NEWER=dv;
 /* migration 1 -> 2: one team at the top level becomes the first of several teams */
 d.teams=d.teams||[];
 if(d.team||d.sprints){const t=newTeam("My team");t.team=d.team||[];t.sprints=d.sprints||[];t.current=d.current||null;t.mapping=d.mapping||null;if(t.team.length||t.sprints.length)d.teams.push(t);delete d.team;delete d.sprints;delete d.current;delete d.mapping;}
 d.teams=arr(d.teams).filter(isObj).map(cleanTeam);d.settings=cleanSettings(d.settings);d.version=Math.max(dv,DATA_VERSION);d.active=typeof d.active==="string"?d.active:null;
 d.log=arr(d.log).filter(isObj).map(l=>({id:sid(l.id),at:typeof l.at==="string"&&!isNaN(Date.parse(l.at))?l.at:new Date(0).toISOString(),who:str(l.who,80),team:str(l.team,80),text:str(l.text,300)})).slice(-1000);
 d.deleted=cleanDeleted(d.deleted);purgeDeleted(d);applyRetention(d);
 Object.keys(d).forEach(k=>{if(!["teams","settings","version","active","log","deleted"].includes(k)&&(!okKey(k)||!/^[A-Za-z][A-Za-z0-9_]{0,40}$/.test(k)||["team","sprints","current","mapping"].includes(k)))delete d[k];});
 if(!d.teams.find(t=>t.id===d.active))d.active=(d.teams[0]||{}).id||null;
 const T=()=>d.teams.find(t=>t.id===d.active)||(typeof extTeams==="function"?extTeams().find(t=>t.id===d.active):null)||{team:[],sprints:[],current:null,mapping:null};
 ["team","sprints","current","mapping"].forEach(k=>Object.defineProperty(d,k,{get:()=>{const t=T();if(k==="current"&&typeof isExt==="function"&&isExt(t)&&t.sprints){const c=VIEWCUR[t.id];if(c&&t.sprints.some(x=>x.id===c))return c;const now=today(),live=t.sprints.find(x=>x.start<=now&&x.end>=now);return (live||t.sprints.slice().sort((a,b)=>a.start<b.start?1:-1)[0]||{}).id||null;}return t[k];},
  set:v=>{const t=d.teams.find(t=>t.id===d.active);if(t)t[k]=v;else if(k==="current")VIEWCUR[d.active]=v;},enumerable:false,configurable:true}));
 return d;}
let EXT=[],VIEWCUR={};
const MAXFILE=25*1024*1024; /* files read into memory (exports, backups, shared files) are capped so a wrong pick can't freeze the page */
/* view-only: the selected team comes from a watched file */
function ownerAsk(){const e=extOf(activeT()),pv=e&&e.settings&&e.settings.privacy;return e&&e.owner&&!(pv&&pv.names===false&&!myId())?"Ask "+e.owner+" (who updates this file)":"Ask the person who manages this file";}
/* true while the selected team comes from a watched file, so nothing may be edited */
function ro(){const T=activeT();return !!T&&isExt(T);}
const RO_SAFE=new Set(["lineUp","toastX","blMore","emailKind","emailCopy","emailCopySubj","summary","sumCopy","sumClose","copyAsk","suMode","suWho","go","sub","print","report","sugAll","openTeam","pickTeam","helpCalc","dismissUpdate","setMe","myName","watchAdd","watchReconnect","watchNow","watchRemove","shareCreate","shareOpen","shareReconnect","shareStop","shareNow","backup","dlBefore","setupLocal","setupCreate","setupJoin","setupWatch","setupDemo","brush","excel"]); /* other teams' files this computer watches: {id, fh, name, teams, settings, at, lastMod, err, need} */
let EXTC=null;
/* teams from watched files, minus any this browser owns; cached until the next render */
function extTeams(){if(EXTC)return EXTC;const own=new Set(S.teams.map(t=>t.id)),seen=new Set();const out=[];EXT.forEach(e=>(e.teams||[]).forEach(t=>{if(!own.has(t.id)&&!seen.has(t.id)){seen.add(t.id);out.push(t);}}));EXTC=out;return out;}
/* "Rao, Ananya" -> "Ananya Rao" */
function niceName(n){n=String(n).trim();if(/^[^,]+,[^,]+$/.test(n)){const [l,f]=n.split(",").map(x=>x.trim());return f+" "+l;}return n;}
/* assignees in an export who don't match anyone on the team */
function newNames(prev){return [...new Set(prev.filter(s=>s.assignee&&!s.pid).map(s=>s.assignee.trim()))].filter(Boolean);}
/* whether a new name from an export is unticked (this paste's choice, else remembered from earlier pastes) */
function ignHash(n){return "#"+hashId("ign|"+norm(niceName(n)));}
function isSkipped(n){const T=activeT(),d=importDraft||{};if(d.skip&&Object.prototype.hasOwnProperty.call(d.skip,n))return d.skip[n];const ig=(T&&T.ignore)||[];return ig.includes(n)||ig.includes(ignHash(n))||ig.some(x=>x[0]!=="#"&&x!==n&&typeof splitId==="function"&&norm(splitId(x).name)===norm(n))||!!(d.rawOf&&d.rawOf[n]&&(ig.includes(d.rawOf[n])||ig.includes(ignHash(d.rawOf[n]))));}
/* own teams followed by watched teams */
function allTeams(){return S.teams.concat(extTeams());}
/* archived teams keep all their history but drop out of Leadership, dependencies and the header */
function liveTeams(){return allTeams().filter(t=>!t.archived);}
/* true for a team that comes from a watched file */
function isExt(t){return !!t&&!S.teams.includes(t);}
/* the watched file a team came from */
function extOf(t){return EXT.find(e=>(e.teams||[]).includes(t))||null;}
/* the selected team, own or watched */
function activeT(){return S.teams.find(t=>t.id===S.active)||extTeams().find(t=>t.id===S.active)||null;}
/* this person's display name, kept in this browser only */
function me(){try{return localStorage.getItem(KEY+".me")||"";}catch(e){return "";}}
/* one line per change, kept with the data so everyone sharing the file sees who did what */
function logChange(text){S.log=S.log||[];text=String(text).slice(0,280);const L=S.log[S.log.length-1],team=ro()?"":(activeT()||{}).name||"";
 /* the same change repeated by the same person within 15 minutes becomes one line with a count */
 if(L&&L.who===me()&&L.team===team&&L.text.replace(/ \(×\d+\)$/,"")===text&&Date.now()-Date.parse(L.at)<9e5){const n=Number((L.text.match(/\(×(\d+)\)$/)||[0,1])[1])+1;L.text=text+" (×"+n+")";L.at=new Date().toISOString();return;}
 S.log.push({id:uid(),at:new Date().toISOString(),who:me(),team,text});if(S.log.length>1000)S.log=S.log.slice(-1000);}
/* runs fn as if team t were selected, using that file's settings but this viewer's colours and the stricter privacy */
function withTeam(t,fn){const was=S.active,ws=S.settings,e=isExt(t)?extOf(t):null;S.active=t.id;if(e&&e.settings)S.settings=Object.assign({},e.settings,{palette:ws.palette,rules:ws.rules,commitBase:ws.commitBase,privacy:{names:ws.privacy.names&&e.settings.privacy.names}});try{return fn();}finally{S.active=was;S.settings=ws;}}
/* state from this browser's storage, or a fresh start */
/* Storage: the browser's database (IndexedDB) is the main store, because it holds far more than localStorage's ~5 MB.
   localStorage keeps a copy while it fits, so the page can draw straight away; each copy carries a save time and the newer one wins. */
let BEFORE=null;
const STORE={ready:true,lsFull:false,idbOk:false,idbErr:"",persist:null,usage:null,quota:null,writing:false,next:null,at:0};
/* tells other open tabs that a newer copy is in the database (needed when localStorage is full and its change events stop) */
const BC=window.BroadcastChannel?new BroadcastChannel("headroom"):null;
function lsAt(){try{return Number(localStorage.getItem(KEY+".at"))||0;}catch(e){return 0;}}
function load(){if(lockOn()){if(window.indexedDB)STORE.ready=false;return wrap(defaults());}try{const raw=localStorage.getItem(KEY);if(raw)return wrap(JSON.parse(raw));}catch(e){console.warn(e);}
 /* nothing usable here: wait for the database before drawing, so an empty screen can't overwrite it */
 if(window.indexedDB)STORE.ready=false;return wrap(defaults());}
/* writes the newest state to IndexedDB; a write already running picks up the latest one when it finishes */
async function idbSave(json,at){STORE.next={json,at};if(STORE.writing||!window.indexedDB)return;STORE.writing=true;
 try{/* after "Start with empty data": move the unread copy aside before the first write replaces it */
  if(localStorage.getItem(KEY+".keepOld")){try{const [box,plain]=await lockRaw("data");if(box!=null||plain!=null){await kvTx("readwrite",st=>{if(box!=null)st.put(box,"data-old.s");if(plain!=null)st.put(plain,"data-old");return null;});STORE.hasOld=true;}}catch(e){console.warn(e);}finally{localStorage.removeItem(KEY+".keepOld");}}
  while(STORE.next){const n=STORE.next;STORE.next=null;await kvSet("data",n);if(BC)BC.postMessage(n.at);}STORE.idbErr="";STORE.idbOk=true;}
 catch(e){STORE.idbErr=e&&e.message?e.message:String(e);if(STORE.lsFull){msg={err:"Couldn't save ("+STORE.idbErr+"). Download a backup from Settings now."};render();}}
 finally{STORE.writing=false;}}
/* writes the state to this browser and queues a sync to the shared file; refuses if the data came from a newer version */
/* keeps a readable copy in localStorage when it fits and the lock is off; returns the error when it doesn't fit */
function lsPut(json,at){if(!lockOn())try{localStorage.setItem(KEY,json);localStorage.setItem(KEY+".at",String(at));STORE.lsFull=false;return null;}catch(e){STORE.lsFull=true;try{localStorage.removeItem(KEY);localStorage.setItem(KEY+".at",String(at));}catch(x){}return e;}
 /* locked: only the save time stays here, the data is sealed in the database */
 STORE.lsFull=true;try{localStorage.removeItem(KEY);localStorage.setItem(KEY+".at",String(at));}catch(x){}return null;}
function save(){MEMO=new WeakMap();if(NEWER){msg={err:"Not saved. This data comes from a newer version of Headroom; get the latest Headroom.html to make changes."};return;}if(!STORE.ready)return;if(locked()){msg={err:"Not saved: Headroom is locked in this tab. Reload and enter the passphrase."};return;}scheduleSync();const json=JSON.stringify(S),at=Date.now();STORE.at=at;
 const e=lsPut(json,at);if(e&&!window.indexedDB)msg={err:"Couldn't save in this browser ("+e.message+"). Download a backup from Settings."};
 idbSave(json,at);}

