/* ---------- import parsing ---------- */
function parseTable(text){text=text.replace(/^﻿/,"");const first=text.split(/\r?\n/)[0]||"";
 const delim=first.includes("\t")?"\t":(first.split(";").length>first.split(",").length?";":",");
 const rows=[];let row=[],f="",q=false;
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++;}else q=false;}else f+=c;}
  else if(c==='"'&&f==="")q=true;else if(c===delim){row.push(f);f="";}
  else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);f="";if(row.some(x=>x.trim()!==""))rows.push(row);row=[];}
  else f+=c;}
 row.push(f);if(row.some(x=>x.trim()!==""))rows.push(row);
 if(rows.length<2)return null;return {headers:rows[0].map(h=>h.trim()),rows:rows.slice(1)};}
/* matches export headers to Headroom's fields using the known ServiceNow, Jira and Azure DevOps column names */
function guessMap(headers,preset){const H=headers.map(norm),m={};const order=preset&&PRESETS[preset]?[PRESETS[preset]]:[PRESETS.servicenow,PRESETS.jira,PRESETS.ado];
 FIELDS.forEach(([k])=>{for(const p of order){const i=H.findIndex(h=>p[k].includes(h));if(i>=0){m[k]=i;return;}}m[k]=-1;});return m;}
const MON={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
/* a valid YYYY-MM-DD from parts, or '' (rejects 31 February and years outside 2000–2100) */
function mkDate(y,mo,d){if(y<2000||y>2100)return "";const t=new Date(y,mo-1,d);return t.getFullYear()===y&&t.getMonth()===mo-1&&t.getDate()===d?iso(t):"";}
/* reads the date formats exports use (ISO, 12-Jan-2027, Jan 12 2027, 12/01/2027 by the date-order setting) */
function parseDate(v){v=String(v||"").trim();if(!v)return "";let m;
 if((m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)))return mkDate(+m[1],+m[2],+m[3]);
 if((m=v.match(/^(\d{1,2})[\/\-\s]([A-Za-z]{3})[A-Za-z]*[\/\-\s](\d{2,4})/))){const y=+m[3]<100?2000+ +m[3]:+m[3];const mo=MON[m[2].toLowerCase()];if(mo)return mkDate(y,mo,+m[1]);}
 if((m=v.match(/^([A-Za-z]{3})[A-Za-z]*\s+(\d{1,2}),?\s+(\d{4})/))){const mo=MON[m[1].toLowerCase()];if(mo)return mkDate(+m[3],mo,+m[2]);}
 if((m=v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/))){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;let d,mo;
   if(a>12){d=a;mo=b;}else if(b>12){mo=a;d=b;}else if(S.settings.dateOrder==="MDY"){mo=a;d=b;}else{d=a;mo=b;}
   return mkDate(y,mo,d);}
 if(!/\b(19|20)\d{2}\b/.test(v))return "";const t=Date.parse(v);if(isNaN(t))return "";const dt=new Date(t);return mkDate(dt.getFullYear(),dt.getMonth()+1,dt.getDate());}
/* give unassigned stories in every sprint of this team an owner, after people or their other names change */
function relink(){S.sprints.forEach(x=>(x.stories||[]).forEach(st=>{if(!st.pid&&st.assignee)st.pid=matchPerson(st.assignee);}));}
/* the person an export's assignee refers to: full name, 'Last, First', another name, or a unique first name */
function matchPerson(name){const raw=matchRaw(name);if(raw)return raw;const x=splitId(name);return x.id?matchRaw(x.name):null;}
function matchRaw(name){const n=norm(name);if(!n)return null;
 let m=S.team.find(p=>norm(p.name)===n);if(m)return m.id;
 if(n.includes(",")){const [l,f]=n.split(",").map(x=>x.trim());m=S.team.find(p=>norm(p.name)===f+" "+l);if(m)return m.id;}
 m=S.team.find(p=>(p.aliases||[]).map(norm).includes(n));if(m)return m.id;
 const firsts=S.team.filter(p=>norm(p.name).split(" ")[0]===n.split(" ")[0]&&norm(p.name).split(" ").length===1);if(firsts.length===1)return firsts[0].id;
 return null;}
/* "Ananya Rao (ar1042)" -> name and user ID. A bracketed word only counts as an ID when it looks like one (a digit, a dot,
   underscore or @), or when it also turns up in the Opened by column, so "Ananya Rao (Contractor)" keeps its brackets */
const IDRX=/^(.*\S)\s*[(\[]\s*([\w.@-]{2,40})\s*[)\]]\s*$/;
function splitId(v,known){const t=String(v||"").trim(),m=t.match(IDRX);if(!m)return {name:t,id:""};
 const id=m[2];if(/^(jr|sr|l\d|v\d+|ii|iii|iv)\.?$/i.test(id))return {name:t,id:""};
 return (id.length>=3&&/[\d_@]/.test(id))||(known&&known.has(norm(id)))?{name:m[1].trim(),id}:{name:t,id:""};}
/* user ID -> name, from this paste's "Name (ID)" cells, IDs remembered on any team, and IDs saved as someone's other name */
function idBook(d){const m=d&&d.map,book=new Map(),known=new Set();
 if(m&&m.openedBy>=0)d.table.rows.forEach(r=>{const v=norm(r[m.openedBy]);if(v)known.add(v);});
 S.teams.forEach(T=>{Object.entries(T.idNames||{}).forEach(([k,v])=>book.set(k,v));
  (T.team||[]).forEach(p=>(p.aliases||[]).forEach(a=>{const x=splitId(a,known);if(!x.id&&a&&!/\s/.test(a)&&/[\d._@]/.test(a))book.set(norm(a),p.name);}));});
 const bad=new Set(),fresh=new Map();
 if(m)["assignee","openedBy"].forEach(k=>{if(m[k]>=0)d.table.rows.forEach(r=>{const x=splitId(r[m[k]],known);if(!x.id||!x.name)return;const id=norm(x.id),nm=niceName(x.name),was=fresh.get(id);
  /* the same ID next to two different names isn't an ID: ignore it */
  if(was&&norm(was)!==norm(nm))bad.add(id);else fresh.set(id,nm);});});
 fresh.forEach((nm,id)=>{if(!bad.has(id))book.set(id,nm);});bad.forEach(id=>book.delete(id));
 return {book,known,bad};}
/* after an import: a "Name (ID)" for someone on this team adds the ID to their other names; anyone else's ID is kept on the
   team (ID and name only, at most 500) so Opened by can show their name. Stories already stored with that ID as Opened by,
   in any sprint of any team, get the name too. */
function learnIds(d){const T=activeT();if(!T||isExt(T))return 0;const m=d.map,B=idBook(d),seen=new Map(),g=k=>m[k]>=0;
 /* only the rows that went into this team's sprint */
 const rows=d.table.rows.filter(r=>(!g("sprint")||!d.sprintVal||(r[m.sprint]||"").trim()===d.sprintVal)&&(!g("module")||!d.moduleVal||d.moduleVal==="*"||(r[m.module]||"").trim()===d.moduleVal));
 ["assignee","openedBy"].forEach(k=>{if(g(k))rows.forEach(r=>{const x=splitId(r[m[k]],B.known);if(x.id&&x.name&&!B.bad.has(norm(x.id)))seen.set(norm(x.id),{id:x.id,name:niceName(x.name)});});});
 T.idNames=T.idNames||{};let al=0;
 seen.forEach((x,k)=>{const pid=matchPerson(x.name),p=pid&&S.team.find(y=>y.id===pid);
  if(p){if(!(p.aliases||[]).some(a=>norm(a)===k)){p.aliases=p.aliases||[];p.aliases.push(x.id);al++;}delete T.idNames[k];}
  else if(okKey(k)){delete T.idNames[k];T.idNames[k]=x.name;}});
 if(al)logChange("Saved "+al+" user ID"+(al===1?"":"s")+" from the export as other names");
 {const ks=Object.keys(T.idNames);if(ks.length>500)ks.slice(0,ks.length-500).forEach(k=>delete T.idNames[k]);}
 let n=0;const fix=v=>{const nm=v&&B.book.get(norm(v));return nm&&nm!==v?nm:null;};
 S.teams.forEach(TT=>(TT.sprints||[]).forEach(x=>{(x.stories||[]).forEach(st=>{const f=fix(st.openedBy);if(f){st.openedBy=f;n++;}});(x.changes||[]).forEach(c=>{const f=fix(c.by);if(f)c.by=f;});}));
 return n;}
/* what to show for an Opened by cell: the name behind a user ID when Headroom knows it */
function whoOpened(v,B){const x=splitId(v,B.known);if(x.id)return niceName(x.name);const n=B.book.get(norm(v));return n||String(v||"").trim();}
/* stories from the mapped export rows (only the chosen sprint's rows, if there's a Sprint column) */
/* points from an export cell: a number ("5"), a label with a number ("Med (4)", "High - 8"), or a label set in Settings → States ("Large=13") */
function readPoints(v){const t=String(v||"").trim();if(!t)return NaN;const n=parseFloat(t.replace(",","."));if(!isNaN(n)&&/^[\d.,\s]+$/.test(t))return n;
 const lab=norm(t);for(const pair of String(S.settings.pointLabels||"").split(/[;\n]/)){const i=pair.indexOf("=");if(i<1)continue;if(norm(pair.slice(0,i))===lab){const x=parseFloat(pair.slice(i+1).replace(",","."));if(!isNaN(x))return x;}}
 /* only "Label (4)" or "Label - 4" forms: an ID, a date or a range must not be read as points */
 const m=t.match(/^[^()]*\(\s*(\d+(?:[.,]\d+)?)\s*\)\s*$/)||t.match(/^\s*[A-Za-z][A-Za-z .]*?(?:\s+|\s*[-:\u2013]\s*)(\d+(?:[.,]\d+)?)\s*$/);const x=m?parseFloat(m[1].replace(",",".")):NaN;return x>100?NaN:x;}
/* a story the Scrum tool marks as blocked: a Blocked/Flagged column that's set, or a state listed under Settings → States → Blocked */
function truthy(v){return /^(true|yes|y|1|x|blocked|impediment|flagged)$/i.test(String(v||"").trim());}
function isBlocked(s){return stState(s)==="open"&&(!!s.blocked||listSet(S.settings.blockedStates).has(norm(s.state)));}
function buildStories(d){const m=d.map,g=k=>m[k]>=0,B=idBook(d);const rows=d.table.rows.filter(r=>(!g("sprint")||!d.sprintVal||(r[m.sprint]||"").trim()===d.sprintVal)&&(!g("module")||!d.moduleVal||d.moduleVal==="*"||(r[m.module]||"").trim()===d.moduleVal));
 return rows.map(r=>{const v=k=>g(k)?(r[m[k]]||"").trim():"";const raw=v("points"),pts=readPoints(raw);
  const who=splitId(v("assignee"),B.known).name;if(who!==v("assignee")){d.rawOf=d.rawOf||Object.create(null);d.rawOf[who]=v("assignee");}
  return {id:storyId(v("id")),title:v("title"),assignee:who,pid:matchPerson(who),points:isNaN(pts)?0:Math.min(1000,Math.max(0,pts)),unpointed:isNaN(pts)||pts===0,rawPoints:isNaN(pts)&&raw?raw.slice(0,40):"",blocked:truthy(v("blocked")),
   state:v("state"),openedBy:whoOpened(v("openedBy"),B),epic:v("epic"),closed:parseDate(v("closed")),updated:parseDate(v("updated")),created:parseDate(v("created")),released:parseDate(v("released")),module:v("module").slice(0,80)};})
  /* rows without an ID are skipped; a repeated ID keeps its first row */
  .filter((seen=>s=>s.id&&!seen.has(s.id)&&seen.add(s.id))(new Set()));}
/* replaces the sprint's stories with the new paste, keeping first-seen and done-seen days, logging removals and re-estimates, fixing the commitment on the first paste and recording today's numbers */
function doImport(){const sp=sprint();if(!sp)return;MEMO=new WeakMap();const ch0=new Set((sp.changes||[]).filter(c=>c.type==="removed").map(remKey));const blk0=new Set(blockedOpen().map(e=>e.id));const d=importDraft;let fresh=buildStories(d);const oldM=new Map((sp.stories||[]).map(s=>[s.id,s])),old=id=>oldM.get(id);
 /* the day the export was taken: today, or an earlier day the person picked (an export from the sprint's first day counts as day one) */
 const now=today(),pick=IMPORT_ASOF||d.fileDate||"",t=ISO.test(pick)&&pick<=now?pick:now;
 /* an export older than the last one only fills in that day's history: the newer stories stay as they are */
 const lastDay=sp.importedAt?iso(new Date(sp.importedAt)):null;
 /* stories that moved between teams with their people stay where they went; an older export loaded as history leaves the record alone */
 fresh=dropMovedOut(sp,fresh,d,!!(lastDay&&t<lastDay&&(sp.stories||[]).length));
 if(lastDay&&t<lastDay&&(sp.stories||[]).length){const tmp=Object.assign({},sp,{stories:fresh});sp.snaps=sp.snaps||{};let snap=false;
  if(t>=sp.start&&t<=sp.end&&workingDays(sp).includes(t)){sp.snaps[t]=snapNow(tmp);snap=true;}
  const day=t<sp.start?sp.start:t;fresh.forEach(f=>{const o=old(f.id);if(o&&(!o.firstSeen||day<o.firstSeen))o.firstSeen=day;});
  IMPORT_ASOF="";logChange("Loaded the "+niceDate(t)+" export of "+sp.name+" as history");save();
  msg={ok:"Loaded the "+niceDate(t)+" export as history"+(snap?": it fills in that day on the burndown":"")+". The sprint's current stories, from the newer export, stay as they are."};importDraft=null;tab="dash";return;}
 keepMovedIn(sp,fresh,oldM);
 const seenDay=t<sp.start?sp.start:t>sp.end?sp.end:t;
 /* a story a split sends here from another team's same-start sprint keeps its first-seen day and its commitment there */
 const me=activeT(),INH=d.goesTo?inheritMap(sp,me,"import"):new Map(),fromX=id=>!old(id)&&d.goesTo&&d.goesTo.get(id)===me?INH.get(id):null;
 fresh.forEach(s=>{const o=old(s.id),h=fromX(s.id);s.firstSeen=o?o.firstSeen:h&&h.firstSeen?(h.firstSeen<sp.start?sp.start:h.firstSeen):seenDay;const isDone=stState(s)==="done";s.doneSeen=isDone?(o&&o.doneSeen?o.doneSeen:seenDay):null;
  /* when the story's state last changed, as seen by this sprint's exports: kept while the state stays the same.
     First seen: the export's Updated date if it falls in the sprint (the state can't be older than the last edit), else the sprint start */
  if(o&&norm(o.state)===norm(s.state))s.stateSince=stateStart(o,sp);
  else if(o)s.stateSince=seenDay;
  else{const u=s.updated&&s.updated>sp.start?s.updated:sp.start;s.stateSince=u<seenDay?u:seenDay;}});
 /* scope-change log: compare with the previous import of this sprint */
 const overlap=fresh.some(s=>oldM.has(s.id));sp.changes=overlap?(sp.changes||[]):[];
 if(overlap){const ids=new Set(fresh.map(s=>s.id)),log=(c)=>{const ex=sp.changes.find(x=>x.type===c.type&&x.id===c.id&&x.date===c.date);if(!ex)sp.changes.push(c);else if(c.type==="reestimated")ex.to=c.to;};
  const byId=new Map(fresh.map(x=>[x.id,x]));
  [...oldM.values()].forEach(o=>{if(stState(o)==="done"||stState(o)==="cancel")return;const f=byId.get(o.id);
   /* gone to another team's sprint with the same start: a move, not a removal */
   {const to=!f&&d.goesTo&&d.goesTo.get(o.id),X=to&&to!==me?to:null;
    if(X){sp.movedOut=sp.movedOut||{};sp.movedOut[o.id]=Object.assign({t:X.id,c:!!(sp.committed&&sp.committed.includes(o.id))},o.firstSeen?{f:o.firstSeen}:{});return;}}
   /* dropped before the sprint started: planning wasn't final, so it leaves the commitment and isn't a removal */
   if(t<sp.start&&(!f||stState(f)==="cancel")){if(sp.committed)sp.committed=sp.committed.filter(id=>id!==o.id);return;}
   if(!f||stState(f)==="cancel")log({type:"removed",id:o.id,title:o.title,points:o.points,owner:o.pid,by:o.openedBy||"",date:seenDay});});
  fresh.forEach(f=>{const o=old(f.id);if(o&&!o.unpointed&&o.points!==f.points)log({type:"reestimated",id:f.id,title:f.title,from:o.points,to:f.points,owner:f.pid,date:seenDay});});}
 if(!overlap)sp.approvals={};
 fresh.forEach(f=>{delete f.rawPoints;});sp.stories=fresh;learnIds(d);{const T=activeT();if(T&&d.map.module>=0&&!d.splitPart)T.moduleVal=d.moduleVal||"";}
 /* first import fixes the commitment: everything, unless the sprint already started and Created dates show later additions */
 if(sp.committed&&!fresh.some(s=>sp.committed.includes(s.id)))sp.committed=null; /* a completely different export: start the commitment again */
 if(!sp.committed){const late=t>sp.start&&d.map.created>=0;sp.committed=fresh.filter(s=>stState(s)!=="cancel"&&(!late||!s.created||s.created<=sp.start)).map(s=>s.id);}
 /* a story that came with its person counts as committed here if it was committed where it came from */
 Object.entries(sp.movedIn||{}).forEach(([id,v])=>{if(v.c&&sp.committed&&!sp.committed.includes(id)&&fresh.some(f=>f.id===id))sp.committed.push(id);});
 /* stories that came from another team keep their status there: committed, or added mid-sprint */
 if(sp.committed){const com=new Set(sp.committed);fresh.forEach(s=>{const h=fromX(s.id);if(!h)return;if(h.c)com.add(s.id);else com.delete(s.id);});sp.committed=[...com];}
 MEMO=new WeakMap();repairInherited(sp);
 logChange("Pasted "+fresh.length+" stories into "+sp.name+(t!==now?", as of "+niceDate(t):""));
 sp.snaps=sp.snaps||{};if(t>=sp.start&&t<=sp.end&&workingDays(sp).includes(t))sp.snaps[t]=snapNow(sp);
 {const at=t===now?new Date().toISOString():t+"T12:00:00";/* loading an older export after a newer one doesn't make the data look older */if(!sp.importedAt||Date.parse(at)>Date.parse(sp.importedAt)||t===now)sp.importedAt=at;}IMPORT_ASOF="";if(!d.splitPart||d.from===(activeT()||{}).id)S.mapping={map:d.map,preset:d.preset,headers:d.table.headers};save();
 const un=fresh.filter(s=>s.assignee&&!s.pid).length,outNow=(sp.changes||[]).filter(c=>c.type==="removed"&&!ch0.has(remKey(c))).length;
 MEMO=new WeakMap();const back=blk0.size?blk0.size-blockedOpen().filter(e=>blk0.has(e.id)).length:0;
 msg={ok:"Imported "+fresh.length+" stories into "+sp.name+(t!==now?" as of "+niceDate(t):"")+"."+(un?" "+un+" have an assignee that isn't on your team yet.":"")+(outNow?" "+outNow+(outNow===1?" story was":" stories were")+" taken out: record why under Dashboard → Product Owner and scope.":"")+(back>0?" "+back+(back===1?" story":" stories")+" from the blocked list came back unblocked.":""),extra:back>0?" "+back+(back===1?" story":" stories")+" from the blocked list came back unblocked.":""};importDraft=null;tab="dash";}


/* an export's Sprint value names this sprint: "Proj\\Team\\Sprint 24" and "PAY Sprint 24" both match "Sprint 24" */
function sprintMatch(v,name){const a=norm(String(v||"").split(/[\\/]/).pop()),b=norm(name);if(!a||!b)return false;if(a===b)return true;const ends=(x,y)=>y.length>=4&&x.length>y.length&&x.endsWith(y)&&/[\s_\-:]/.test(x[x.length-y.length-1]);return ends(a,b)||ends(b,a);}
/* signs that an export is going into the wrong sprint or team: the Sprint column, the export date, and how many names match the team */
function importChecks(d,prev,sp){const W=[];if(!sp)return W;
 if(d.map.sprint>=0){const vals=d.sprintVal?[d.sprintVal]:[...new Set(d.table.rows.map(r=>(r[d.map.sprint]||"").trim()).filter(Boolean))];
  if(vals.length&&!vals.some(v=>sprintMatch(v,sp.name))){const other=vals.length===1?S.sprints.find(x=>x!==sp&&sprintMatch(vals[0],x.name)):null;
   W.push({t:`The Sprint column says ${vals.slice(0,3).join(", ")}${vals.length>3?" and more":""}, but you're importing into ${sp.name}.`,id:other?other.id:"",name:other?other.name:""});}}
 const pick=IMPORT_ASOF||d.fileDate||"",t=ISO.test(pick)&&pick<=today()?pick:today();
 if(t<sp.start)W.push({t:`The export is from ${niceDate(t)}, before ${sp.name} started on ${niceDate(sp.start)}. It counts as the sprint's first day.`});
 if(t>sp.end)W.push({t:`The export is from ${niceDate(t)}, after ${sp.name} ended on ${niceDate(sp.end)}.`});
 else if(workDaysBetween(t,sp.start)>5&&t<sp.start)W.push({t:`The export is from ${niceDate(t)}, more than a week before ${sp.name} starts on ${niceDate(sp.start)}.`});
 const names=[...new Set(prev.map(s=>s.assignee).filter(Boolean))];
 if(S.team.length>=2&&names.length>=2){const hit=names.filter(n=>matchPerson(n)).length;if(hit<names.length/2)W.push({t:`Only ${hit} of ${names.length} names in this export are on ${(activeT()||{}).name||"this team"}. Check you've picked the right team.`});}
 return W;}
