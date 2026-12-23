/* ---------- Stakeholder email: sprint start and sprint end ---------- */
/* A short card to screenshot or paste into an email. Counts only: no person names and no story titles, whatever the privacy setting.
   Built from tables with inline styles, so the bars and tiles survive a paste into Outlook or Gmail. */
let EMAILK={};
function emailKind(sp){const k=EMAILK[sp.id];if(k)return k;return sprintStatus(sp)==="finished"||(sprintStatus(sp)==="active"&&workingDays(sp).filter(d=>d>today()).length===0)?"end":"start";}
/* names never go out in this email, even when leaders may see them */
function noNames(t){t=String(t==null?"":t);nameScrub().forEach(re=>{if(re)t=t.replace(new RegExp(re.source,re.flags.includes("i")?re.flags:re.flags+"i"),"$1[name]");});return t;}
/* stories this sprint brought in from the sprint before, still open there when it ended */
function carriedIn(sp){const prev=history(sp,1)[0];if(!prev)return {prev:null,stories:[],pts:0};const open=new Set(liveStories(prev).filter(s=>!doneBy(s,prev)).map(s=>s.id));
 const st=liveStories(sp).filter(s=>open.has(s.id));return {prev,stories:st,pts:sum(st,s=>s.points)};}
const EMC={ink:"#1c1c1a",muted:"#5f5e5a",faint:"#8a8984",line:"#e2e0d8",rule:"#ecebe6",track:"#f0efea",band:"#f3f3fb",pri:"#6367FF",priDark:"#3f43c9",priLight:"#a9abff",bad:"#810B38",badBg:"#fbe9ec",warn:"#b54708",warnBg:"#fdf1e3",ok:"#3b6d11",okBg:"#eaf3e1",grey:"#d9d7d0"};
const nStories=n=>n+(n===1?" story":" stories");
function emailData(sp,kind){const T=activeT(),team=activeTeam(),wd=workingDays(sp),live=liveStories(sp),has=live.length>0;
 const capT=sum(team,m=>capPts(sp,m)),committed=sp.committed?committedPts(sp):sum(live,s=>s.points),nCom=sp.committed?(()=>{const c=new Set(sp.committed);return live.filter(s=>c.has(s.id)).length+(dayOneBase()?takenOut(sp).length:0);})():live.length;
 const hist=history(sp,3).map(sayDo).filter(v=>v!=null),ratio=hist.length?sum(hist)/hist.length:null,safe=ratio==null?null:capT*Math.min(1,ratio);
 const ci=carriedIn(sp),name=noNames(T.name)+" · "+noNames(sp.name),goal=noNames(sp.goal||""),pasted=sp.importedAt&&!isNaN(Date.parse(sp.importedAt))?iso(new Date(sp.importedAt)):"";
 const D={kind,name,title:name,goal,has,dates:niceDate(sp.start)+" to "+niceDate(sp.end)+" · "+wd.length+" working day"+(wd.length===1?"":"s"),
  footer:has?"From Headroom · stories export of "+niceDate(pasted||today()):"From Headroom · no stories export pasted for this sprint yet",tiles:[],notes:[],bar:null};
 if(kind==="start"){
  const over=team.filter(m=>sum(personStories(sp,m.id),s=>s.points)-capPts(sp,m)>0.5).length,leave=sum(team,m=>sum(personDays(sp,m),d=>{const c=code(sp,m.id,d);return c==="P"?1:c==="HD"?0.5:0;}));
  const diff=committed-capT,blk=sprintStatus(sp)==="finished"?0:blockedOpen(T).filter(e=>e.since.end<sp.start).length,people=n=>n+(n===1?" person":" people");
  D.subject=`${name} started (${niceDate(sp.start)} to ${niceDate(sp.end)}): ${fmt(committed)} pts committed`;D.eyebrow="Sprint start";D.notesLabel="Watch";
  D.pill=!has?["No stories yet",""]:diff>0.5?["Over capacity","bad"]:safe!=null&&committed>safe+0.5?["Above safe commit","warn"]:["Within capacity","ok"];
  if(noCap()){const v=velocity();D.pill=has?["Committed",""]:D.pill;
   D.tiles=[["Committed",fmt(committed)+" pts",nStories(nCom),""],["Velocity",v?fmt(Math.round(v.avg))+" pts":"–",v?"last "+v.n+" sprint"+(v.n===1?"":"s"):"no history yet",""],
    ["Spillover in",fmt(ci.pts)+" pts",ci.prev?nStories(ci.stories.length)+(committed?" · "+Math.round(ci.pts/committed*100)+"%":""):"first sprint",ci.pts&&committed&&ci.pts/committed>=0.2?"warn":""]];
   if(has&&v&&committed>v.avg+v.sd+0.5)D.notes.push([`${fmt(committed-v.avg)} pts above average velocity.`,"warn"]);
   if(blk)D.notes.push([`${nStories(blk)} still blocked from earlier sprints.`,"warn"]);
   if(has&&!D.notes.length)D.notes.push(["Nothing to flag at the start.","ok"]);return D;}
  if(has){const inC=Math.min(ci.pts,committed),within=Math.min(committed,capT);
   D.bar={label:"Commitment against capacity",scale:Math.max(committed,capT,1),
    segs:[{pts:Math.min(inC,within),c:EMC.priDark},{pts:Math.max(0,within-Math.min(inC,within)),c:EMC.priLight},{pts:Math.max(0,diff),c:EMC.bad},{pts:Math.max(0,-diff),c:EMC.track}].filter(s=>s.pts>0.05),
    legend:[[EMC.priDark,`Carried in from ${ci.prev?noNames(ci.prev.name):"last sprint"}: ${fmt(inC)} pts`],[EMC.priLight,`New work: ${fmt(Math.max(0,committed-inC))} pts`]].concat(diff>0.5?[[EMC.bad,`Over capacity: ${fmt(diff)} pts`]]:diff<-0.5?[[EMC.grey,`Spare: ${fmt(-diff)} pts`]]:[]),
    note:`Capacity ${fmt(capT)} pts${safe!=null?` · safe commit ${fmt(safe)} pts, from the last ${hist.length} sprint${hist.length===1?"":"s"}`:""}`};}
  D.tiles=[["Committed",fmt(committed)+" pts",nStories(nCom),""],["Capacity",fmt(capT)+" pts",safe!=null?"safe commit "+fmt(safe):"no history yet",""],
   ["Spillover in",fmt(ci.pts)+" pts",ci.prev?nStories(ci.stories.length)+(committed?" · "+Math.round(ci.pts/committed*100)+"%":""):"first sprint",ci.pts&&committed&&ci.pts/committed>=0.2?"warn":""],["Leave",fmt(leave)+(leave===1?" day":" days"),"in capacity",""]];
  if(has&&diff>0.5)D.notes.push([`${fmt(diff)} pts over capacity${over?`, and ${people(over)} start over-allocated`:""}.`,"bad"]);
  else if(has&&over)D.notes.push([`${people(over)} start over-allocated, though the team total fits.`,"warn"]);
  if(has&&safe!=null&&committed>safe+0.5&&diff<=0.5)D.notes.push([`${fmt(committed-safe)} pts above the safe commit from recent sprints.`,"warn"]);
  if(blk)D.notes.push([`${nStories(blk)} still blocked from earlier sprints.`,"warn"]);
  if(has&&!D.notes.length)D.notes.push(["Nothing to flag at the start.","ok"]);}
 else{const sd=sayDo(sp),done=donePts(sp),fin=sprintStatus(sp)==="finished",open=fin?spill(sp):(()=>{const o=live.filter(s=>!doneBy(s,sp));return {n:o.length,pts:sum(o,s=>s.points)};})();
  const sc=sp.committed?scope(sp):null,nb=live.filter(s=>isBlocked(s)).length,next=sortedSprints().find(x=>x.start>sp.start),pct=committed?(sd==null?Math.min(done,committed)/committed:sd):null,ru=remUnexplained(sp).length;
  D.subject=`${name} ended (${niceDate(sp.start)} to ${niceDate(sp.end)}): ${pct==null?fmt(done)+" pts done":fmt(Math.round(Math.min(committed,committed*pct)*10)/10)+" of "+fmt(committed)+" committed pts done"}`;D.eyebrow="Sprint end";D.notesLabel="Next";
  D.pill=!has?["No stories yet",""]:sp.goalStatus?["Goal "+GOAL[sp.goalStatus].toLowerCase(),sp.goalStatus==="met"?"ok":sp.goalStatus==="missed"?"bad":"warn"]:["Goal not recorded","warn"];
  if(has&&committed){const dc=Math.min(committed,committed*pct);
   D.bar={label:"What we committed, and what got done",scale:committed,segs:[{pts:dc,c:EMC.ok},{pts:Math.max(0,committed-dc),c:EMC.grey}].filter(s=>s.pts>0.05),
    legend:[[EMC.ok,`Done: ${fmt(dc)} pts (${Math.round(pct*100)}%)`],[EMC.grey,`Committed but not finished: ${fmt(Math.max(0,committed-dc))} pts`]],note:`Committed ${fmt(committed)} pts`};}
  D.tiles=[["Delivered",pct==null?"–":Math.round(pct*100)+"%",fmt(done)+" pts done",pct==null?"":pct>=0.85?"ok":pct>=0.7?"warn":"bad"],["Spillover out",fmt(open.pts)+" pts",nStories(open.n),open.n?"warn":""],
   ["Added",sc?fmt(sc.aPts)+" pts":"–",sc?(sc.un.length?sc.un.length+" unapproved":nStories(sc.a.length)):"",sc&&sc.un.length?"warn":""],["Blocked",String(nb),"at the end",nb?"warn":""]];
  if(has&&open.n)D.notes.push([`${nStories(open.n)} (${fmt(open.pts)} pts) ${next?"move into "+noNames(next.name):"weren't finished"}.`,""]);
  if(sc&&sc.rem.length){const n=new Set(sc.rem.map(c=>c.id)).size;D.notes.push([`${nStories(n)} (${fmt(sc.remPts)} pts) taken out or cancelled mid-sprint${ru?`, ${ru} with no reason recorded`:""}.`,ru?"warn":""]);}
  else if(has)D.notes.push(["Nothing was taken out mid-sprint.",""]);
  if(ci.prev&&ci.stories.length)D.notes.push([`${nStories(ci.stories.length)} (${fmt(ci.pts)} pts) had come in from ${noNames(ci.prev.name)}.`,""]);}
 return D;}
/* inline-styled tables, so a pasted copy looks like the screen */
function emailHtml(D){const C=EMC,tone=t=>t==="bad"?C.bad:t==="warn"?C.warn:t==="ok"?C.ok:C.ink,pillBg=t=>t==="bad"?C.badBg:t==="warn"?C.warnBg:t==="ok"?C.okBg:C.track;
 const cap=`font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${C.muted};`,B=D.bar;
 const bar=B?`<div style="${cap}margin:18px 0 8px">${esc(B.label)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;width:100%;table-layout:fixed"><tr>${B.segs.map((s,i)=>`<td width="${(s.pts/B.scale*100).toFixed(1)}%" style="height:22px;padding:0;border:0;background:${s.c};${i===0?"border-top-left-radius:6px;border-bottom-left-radius:6px;":""}${i===B.segs.length-1?"border-top-right-radius:6px;border-bottom-right-radius:6px;":""}font-size:1px;line-height:1px">&nbsp;</td>`).join("")}</tr></table>
  <div style="margin-top:8px;font-size:12px;color:${C.muted};line-height:1.8">${B.legend.map(([c,t])=>`<span style="white-space:nowrap;margin-right:14px"><span style="color:${c};font-size:14px;margin-right:4px">&#9632;</span>${esc(t)}</span>`).join(" ")}<br><span style="color:${C.ink}">${esc(B.note)}</span></div>`
  :D.has?"":`<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;width:100%;margin-top:18px"><tr><td bgcolor="${C.warnBg}" style="background:${C.warnBg};padding:10px 12px;border:0;border-radius:8px;font-size:13px;color:${C.ink}">No stories pasted for this sprint yet, so there are no numbers to share.</td></tr></table>`;
 const tiles=`<table role="presentation" cellpadding="0" cellspacing="8" width="100%" style="border-collapse:separate;width:100%;table-layout:fixed;margin-top:8px"><tr>${D.tiles.map(([l,v,s,t])=>`<td style="border:1px solid ${C.line};border-radius:8px;padding:10px 12px;vertical-align:top"><div style="font-size:12px;color:${C.muted}">${esc(l)}</div><div style="font-size:20px;font-weight:600;margin-top:2px;color:${tone(t)}">${esc(v)}</div><div style="font-size:12px;color:${C.muted}">${esc(s)}</div></td>`).join("")}</tr></table>`;
 const notes=D.notes.length?`<div style="${cap}margin:12px 0 6px">${esc(D.notesLabel)}</div>${D.notes.map(([t,k])=>`<div style="font-size:14px;line-height:1.5;margin:4px 0"><span style="color:${k?tone(k):C.muted};font-weight:700;margin-right:8px">•</span>${esc(t)}</div>`).join("")}`:"";
 return `<div style="font-family:Inter,Segoe UI,Arial,sans-serif;max-width:620px;background:#ffffff;border:1px solid ${C.line};border-radius:12px;color:${C.ink}">
 <div style="padding:20px 24px 18px">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;width:100%"><tr><td style="vertical-align:top;padding:0;border:0">
   <div style="${cap}color:${C.pri}">${esc(D.eyebrow)}</div><div style="font-size:21px;font-weight:600;margin:4px 0 2px">${esc(D.title)}</div><div style="font-size:13px;color:${C.muted}">${esc(D.dates)}</div></td>
   <td style="vertical-align:top;text-align:right;padding:0;border:0;white-space:nowrap"><span style="display:inline-block;background:${pillBg(D.pill[1])};color:${tone(D.pill[1])};font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px">${esc(D.pill[0])}</span></td></tr></table>
  ${D.goal?`<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;width:100%;margin-top:14px"><tr><td bgcolor="${C.band}" style="background:${C.band};padding:11px 14px;border:0;border-radius:8px;font-size:14px"><span style="color:${C.muted}">Goal:</span> <b style="font-weight:600">${esc(D.goal)}</b></td></tr></table>`:""}
  ${bar}${tiles}${notes}
 </div>
 <div style="padding:10px 24px;border-top:1px solid ${C.rule};font-size:12px;color:${C.faint}">${esc(D.footer)}</div></div>`;}
function emailText(D){return D.eyebrow+": "+D.title+" ("+D.pill[0]+")\n"+D.dates+(D.goal?"\nGoal: "+D.goal:"")+"\n\n"+D.tiles.map(([l,v,s])=>l+": "+v+(s?" ("+s+")":"")).join("\n")+(D.bar?"\n"+D.bar.note:"")+(D.notes.length?"\n\n"+D.notesLabel+":\n"+D.notes.map(([t])=>"- "+t).join("\n"):"")+"\n\n"+D.footer;}
function viewEmail(sp){if(!sp)return `<div class="card"><p>Create a sprint first.</p></div>`;const k=emailKind(sp),D=emailData(sp,k);
 return `<div class="card emailview"><h2 class="noprint">Stakeholder email</h2><p class="muted small-t noprint">A short card for the start and the end of the sprint. Take a screenshot, or copy it and paste it into an email: it keeps its layout. It leaves out story titles and replaces team members' names with [name]. A name that is also an ordinary word, like Mark or Will, is left as written, so read the goal before you send.</p>
  <div class="row noprint" role="group" aria-label="Which email"><button class="small" data-act="emailKind" data-k="start" aria-pressed="${k==="start"}">Sprint start</button><button class="small" data-act="emailKind" data-k="end" aria-pressed="${k==="end"}">Sprint end</button></div>
  <p class="noprint" style="margin:12px 0 6px"><b>Subject:</b> <span id="emSubj">${esc(D.subject)}</span></p>
  <div id="emCard">${emailHtml(D)}</div>
  <div class="row noprint" style="margin-top:12px"><button class="primary" data-act="emailCopy">Copy for email</button><button data-act="emailCopySubj">Copy subject</button><button data-act="print">Print</button></div>
  <textarea id="emText" class="noprint" aria-hidden="true" tabindex="-1" readonly style="position:absolute;left:-9999px;width:1px;height:1px">${esc(D.subject+"\n\n"+emailText(D))}</textarea></div>`;}
