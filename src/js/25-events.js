/* ---------- events ---------- */
/* Esc in the drill-down goes up one level, then closes it */
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target&&e.target.id==="lockPass"){e.preventDefault();const u=document.querySelector('[data-act="unlock"]');if(u)u.click();}});
document.addEventListener("keydown",e=>{if(!DRILL||tab!=="lead")return;
 if(e.key==="Escape"){e.preventDefault();const f=DRILL.from,k=DRILL.k;DRILL=DRILL.team?{k,from:f}:null;render();if(DRILL){const t=$("#drillH");if(t)t.focus();}else drillReturn(f);return;}
 if(e.key==="Tab"){const d=document.querySelector(".drawer");if(!d)return;const f=[...d.querySelectorAll("button,[href],[tabindex]:not([tabindex='-1'])")].filter(x=>!x.disabled);if(!f.length)return;
  const first=f[0],last=f[f.length-1];if(!d.contains(document.activeElement)){e.preventDefault();first.focus();}else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
/* after closing the drill-down, focus goes back to whatever opened it */
function drillReturn(f){if(!f)return;const t=f.ask!=null?document.querySelectorAll('.askbtn')[f.ask]:f.team?document.querySelector('.cellbtn[data-k="'+f.k+'"][data-team="'+CSS.escape(f.team)+'"]'):document.querySelector('.metric[data-k="'+f.k+'"]');if(t)t.focus();}
document.addEventListener("click",e=>{const b=e.target.closest("[data-act]");if(!b||b.tagName==="INPUT"||b.tagName==="SELECT")return;const k=fkey(b);onClick(b);
 setTimeout(()=>{const ae=document.activeElement;if(ae&&ae!==document.body&&document.contains(ae))return;const al=document.querySelector("#main [role=alert]");
  if(al){al.tabIndex=-1;al.focus();return;}const n=k&&document.querySelector(k);if(n)n.focus();else $("#main").focus();},0);});
/* every button: one handler, dispatched on data-act. In view-only mode only read actions run */
function onClick(b){const a=b.dataset.act,sp=sprint();
 if(ro()&&!RO_SAFE.has(a)&&!["unlock","lockForget"].includes(a)&&!["settings","help"].includes(tab)){msg={err:"View only. "+ownerAsk()+" to change this."};render();return;}
 switch(a){
 case "go":if(!TABS.some(([k])=>k===b.dataset.tab)&&b.dataset.tab!=="sprint")return;tab=b.dataset.tab;render();$("#main").focus();break;
 case "sub":if(!Object.prototype.hasOwnProperty.call(sub,b.dataset.g))return;sub[b.dataset.g]=b.dataset.k;tab=b.dataset.g;render();{const nb=document.querySelector(`[data-act="sub"][data-g="${CSS.escape(b.dataset.g)}"][data-k="${CSS.escape(b.dataset.k)}"]`);if(nb)nb.focus();}break;
 case "openTeam":{setCombined(false);const tt=["dash","stories","team","trends"].includes(b.dataset.tab)?b.dataset.tab:"dash",ss=b.dataset.sub||"";DRILL=null;
  const go=()=>{tab=tt;if(ss&&sub[tt]!==undefined)sub[tt]=ss;render();$("#main").focus();};
  if(!S.teams.some(x=>x.id===b.dataset.id)){if(!extTeams().some(x=>x.id===b.dataset.id))return;S.active=b.dataset.id;importDraft=null;go();break;}S.active=b.dataset.id;importDraft=null;save();go();break;}
 case "drill":{const k=b.dataset.k;if(!DRILLK[k])break;const from=DRILL?DRILL.from:(b.classList.contains("cellbtn")?{k,team:b.dataset.team}:b.classList.contains("askbtn")?{k,ask:[...document.querySelectorAll(".askbtn")].indexOf(b)}:{k});DRILL=b.dataset.team?{k,team:b.dataset.team,from}:{k,from};render();const hd=$("#drillH");if(hd)hd.focus();break;}
 case "drillClose":{const f=DRILL&&DRILL.from;DRILL=null;render();drillReturn(f);break;}
 case "pickTeam":if(!allTeams().some(x=>x.id===b.dataset.id))return;setCombined(false);S.active=b.dataset.id;if(!sprint())fixCurrent(activeT());importDraft=null;PPLFIND="";IMPORT_ASOF="";save();render();break;
 case "addTeam":{const n=$("#newTeam").value.trim();if(!n){msg={err:"Enter a team name first."};render();$("#newTeam").focus();return;}
   if(S.teams.some(x=>norm(x.name)===norm(n))){msg={err:"There's already a team called "+n+"."};render();return;}
   {const ph=S.teams.length===1&&S.teams[0];if(ph&&!isExt(ph)&&!ph.archived&&ph.name==="My team"&&!(ph.team||[]).length&&!(ph.pods||[]).length&&!(ph.sprints||[]).length){ph.name=n;S.active=ph.id;setCombined(false);logChange("Named the team "+n);save();msg={ok:n+" added. Now add its people."};render();$("#nm")&&$("#nm").focus();break;}}
   setCombined(false);const was=activeT(),T=newTeam(n);S.teams.push(T);S.active=T.id;logChange("Added team "+n);let lead="";
   /* most programs run every team on the same sprint dates */
   {const src=sprintSource(T,was&&was.id),got=copySprints(T,src);if(got.length){logChange("Copied "+got.join(", ")+" from "+src.name);rehome(T);lead=" It has the same sprints as "+src.name+": "+got.join(", ")+"."+lead;}}if(!on("multiTeam")&&S.teams.filter(x=>!x.archived).length>1){S.settings.features=cleanFeatures(S.settings.features);S.settings.features.multiTeam=true;logChange("Turned on several teams");lead+=" Leadership is now on, so you can compare teams.";}save();msg={ok:n+" added. Now add its people."+lead};render();$("#nm")&&$("#nm").focus();break;}
 case "archiveTeam":{const T=activeT();if(!T||isExt(T))return;T.archived=!T.archived;logChange((T.archived?"Archived team ":"Restored team ")+T.name);if(T.archived){const nx=S.teams.find(x=>!x.archived);if(nx)S.active=nx.id;}
   msg={ok:T.archived?T.name+" is archived. Everything is kept; find it under Team and leave → Scrum teams to look back or restore it.":T.name+" is back in the header and on Leadership."};save();render();break;}
 case "shareCreate":shareCreate();break;
 case "watchAdd":watchAdd();break;
 case "watchReconnect":watchReconnect();break;
 case "watchNow":watchPoll(true);break;
 case "watchRemove":{EXT=EXT.filter(e=>e.id!==b.dataset.id);EXTC=null;saveWatch();msg={ok:"Stopped watching that file. Nothing in it was changed."};render();break;}
 case "setupWatch":setSetup();tab="lead";watchAdd();break;
 case "setupLocal":setSetup();wizStart();msg={ok:"Your data will stay in this browser. Three short steps to set it up for your team."};render();break;
 case "setupCreate":if(!me()){msg={err:"Add your name first, so your team can see who made changes."};render();$("[data-act=myName]")&&$("[data-act=myName]").focus();return;}shareCreate();break;
 case "setupJoin":if(!me()){msg={err:"Add your name first, so your team can see who made changes."};render();$("[data-act=myName]")&&$("[data-act=myName]").focus();return;}shareOpen();break;
 case "setupDemo":if(SYNC.fh||SYNC.saved){msg={err:"This computer is linked to a shared team file. Reconnect to it, or stop sharing in Settings before loading sample data."};render();return;}setSetup();demo();break;
 case "shareOpen":shareOpen();break;
 case "shareReconnect":shareReconnect();break;
 case "shareStop":if(confirm("Stop syncing with the shared file on this computer?"))shareStop();break;
 case "shareNow":syncNow();break;
 case "report":downloadReport();break;
 case "ruleReset":S.settings.rules=defRules();logChange("Health rules back to defaults");save();RULESUG=null;msg={ok:"Every health rule is back to its default."};render();break;
 case "ruleSuggest":{const g=suggestRules();if(!g){msg={err:"Needs at least 3 finished sprints with stories across your teams. Keep the defaults until then."};render();break;}
  const R=RL(),D=defRules(),looser=g.sdWarn<D.sdWarn||g.spillWarn>D.spillWarn;RULESUG=g;
  msg={ok:`From the last ${g.n} finished sprints: say/do amber below ${g.sdWarn}% (now ${R.sdWarn}%), red below ${g.sdBad}% (now ${R.sdBad}%); spillover amber above ${g.spillWarn}% (now ${R.spillWarn}%), red above ${g.spillBad}% (now ${R.spillBad}%).${looser?" These are looser than the defaults: your teams' usual results would no longer show as a problem. Use them only if leaders agree that this is normal for you.":""} Click Use these to apply. Load and shortfall rules don't change.`};render();break;}
 case "ruleApply":{const g=RULESUG;if(!g)break;RULESUG=null;S.settings.rules=cleanRules(Object.assign({},RL(),{sdWarn:g.sdWarn,sdBad:g.sdBad,spillWarn:g.spillWarn,spillBad:g.spillBad}));logChange("Health rules suggested from past sprints");save();msg={ok:"Suggested rules applied. Back to defaults resets every rule."};render();break;}
 case "addAction":{const tx=$("#actT").value.trim();if(!tx){msg={err:"Write the action first."};render();$("#actT").focus();return;}
   const T=activeT();T.actions=T.actions||[];T.actions.push({id:uid(),text:tx,owner:$("#actO").value,sprint:sp.id,status:"open",createdAt:today()});logChange("Added retro action: "+tx);save();render();$("#actT")&&$("#actT").focus();break;}
 case "adoptSug":{const x=suggestRetro(sp).find(y=>y.id===b.dataset.k);if(!x)return;const T=activeT();T.actions=T.actions||[];
   T.actions.push({id:uid(),text:x.action,owner:"team",sprint:sp.id,status:"open",createdAt:today(),rule:x.id,metric:x.metric,baseline:sprintStatus(sp)==="finished"&&x.value!=null?x.value:null});logChange("Added retro action from a suggestion: "+x.cat);save();render();break;}
 case "dismissSug":sp.dismissed=sp.dismissed||{};sp.dismissed[b.dataset.k]=true;logChange("Dismissed a suggestion for "+sp.name);save();render();break;
 case "sugAll":SUGALL=!SUGALL;render();break;
 case "undismissSug":sp.dismissed={};save();render();break;
 case "doneAction":case "reopenAction":{const a=activeT().actions.find(x=>x.id===b.dataset.id);if(a){a.status=a.status==="done"?"open":"done";a.doneAt=a.status==="done"?today():null;logChange((a.status==="done"?"Closed retro action: ":"Reopened retro action: ")+a.text);save();render();}break;}
 case "delAction":{if(!confirm("Delete this action? Mark it done instead if it was finished."))return;const T=activeT();tomb(b.dataset.id);T.actions=T.actions.filter(x=>x.id!==b.dataset.id);logChange("Deleted a retro action");save();render();break;}
 case "planLeave":S.current=b.dataset.id;save();tab="team";render();break;
 case "confirmFor":{const m=member(b.dataset.id);if(!m)return;sp.confirm=sp.confirm||{};sp.confirm[m.id]=new Date().toISOString();logChange("Confirmed leave for "+sp.name+" on behalf of a team member");save();render();break;}
 case "confirmMe":case "unconfirm":{const x=S.sprints.find(y=>y.id===b.dataset.s),id=myId();if(!x||!id)return;x.confirm=x.confirm||{};if(a==="confirmMe"){x.confirm[id]=new Date().toISOString();logChange("Confirmed own leave for "+x.name);}else{delete x.confirm[id];logChange("Reopened own leave for "+x.name);}save();render();break;}
 case "myCell":{const x=S.sprints.find(y=>y.id===b.dataset.s),id=myId(),d=b.dataset.d;if(!x||!id)return;x.att[id]=x.att[id]||{};const cur=x.att[id][d]||"",nv=cur===brush?"":brush;if(nv)x.att[id][d]=nv;else delete x.att[id][d];logChange("Updated own leave for "+x.name);save();render();
   const nb=document.querySelector(`[data-act="myCell"][data-s="${CSS.escape(x.id)}"][data-d="${CSS.escape(d)}"]`);if(nb)nb.focus();break;}
 case "acceptDep":case "declineDep":{const RT=allTeams().find(y=>y.id===b.dataset.team),x=RT&&blockersFor(RT).find(y=>y.id===b.dataset.id),A=activeT();if(!x||!A||x.onTeam!==A.id)return;
   /* the request lives in the other team's data: our answer goes in our own team's answers */
   const local=S.teams.includes(RT),tgt=local?x:((A.answers=A.answers||{})[x.id]=A.answers[x.id]||{});
   if(a==="acceptDep"){const pd=($("#prom-"+CSS.escape(x.id))||{}).value||"";if(!pd){msg={err:"Pick the date you can deliver by, then Accept."};render();return;}tgt.accept="accepted";tgt.promised=pd;}
   else{const why=prompt("Why can't your team take this on? The waiting team sees your answer.","");if(why===null)return;if(!why.trim()){msg={err:"Give a reason when declining, so the waiting team knows what to do next."};render();return;}tgt.accept="declined";tgt.reply=why.trim().slice(0,300);}
   tgt.respondedBy=me();logChange((tgt.accept==="accepted"?"Accepted":"Declined")+" a dependency: "+x.text);save();render();break;}
 case "resetDep":{const RT=allTeams().find(y=>y.id===b.dataset.team),x=RT&&blockersFor(RT).find(y=>y.id===b.dataset.id),A=activeT();if(!x||!A||x.onTeam!==A.id)return;
   /* the request lives in the other team's data: our answer goes in our own team's answers */
   const local=S.teams.includes(RT),tgt=local?x:((A.answers=A.answers||{})[x.id]=A.answers[x.id]||{});if(local){x.accept="";x.promised="";x.reply="";x.respondedBy="";}else A.answers[x.id]={accept:"",promised:"",reply:"",respondedBy:me()};logChange("Reopened the answer to a dependency: "+x.text);save();render();break;}
 case "today":{const id=b.dataset.id,t=today(),k=b.dataset.k;sp.att[id]=sp.att[id]||{};if(k)sp.att[id][t]=k;else delete sp.att[id][t];logChange("Updated today's attendance");save();render();break;}
 case "addInterrupt":{const d=$("#ivD").value,hh=parseFloat($("#ivH").value);if(!d||!(hh>0)||d<sp.start||d>sp.end){msg={err:"Enter a date inside the sprint and the hours."};render();return;}
   sp.interrupts=sp.interrupts||[];const it={id:uid(),date:d,hours:hh,type:$("#ivT").value,note:$("#ivN").value.trim(),by:me()};sp.interrupts.push(it);logChange("Logged "+fmt(hh)+" h unplanned work ("+ITYPE[it.type]+")");save();render();break;}
 case "delInterrupt":{if(!confirm("Delete this entry?"))return;tomb(b.dataset.id);sp.interrupts=(sp.interrupts||[]).filter(x=>x.id!==b.dataset.id);logChange("Deleted an unplanned work entry");save();render();break;}
 case "copyPerson":{const from=activeT(),m=from&&from.team.find(x=>x.id===b.dataset.id),sel=document.getElementById("mv-"+b.dataset.id),to=sel&&S.teams.find(x=>x.id===sel.value&&x.id!==from.id&&!x.archived);
   if(!m||m.archived)return;if(!to){msg={err:"Pick the team to add "+m.name+" to first."};render();return;}
   const ex=to.team.find(x=>norm(x.name)===norm(m.name));if(ex&&!ex.archived){msg={ok:m.name+" is already in "+to.name+"."};render();return;}
   const half=Math.floor((m.pct==null?100:m.pct)/2);m.link=m.link||m.id;pinPct(from,m);
   if(ex){pinPct(to,ex);mergeInto(ex,m);ex.pct=half;}else to.team.push({id:uid(),name:m.name,role:m.role||"",company:m.company||"",pct:half,aliases:(m.aliases||[]).slice(),archived:false,link:m.link,cal:m.cal||""});
   m.pct=(m.pct==null?100:m.pct)-half;logChange("Added "+m.name+" to "+to.name+" as well, split "+m.pct+"% / "+half+"%");save();
   msg={ok:m.name+" is now in "+from.name+" ("+m.pct+"%) and "+to.name+" ("+half+"%). Change the split under Usual % on each team if it's different."};render();break;}
 case "movePerson":{const from=activeT(),m=from&&from.team.find(x=>x.id===b.dataset.id),sel=document.getElementById("mv-"+b.dataset.id),to=sel&&S.teams.find(x=>x.id===sel.value&&x.id!==from.id&&!x.archived);
   if(!m||m.archived)return;if(!to){msg={err:"Pick the team to move "+m.name+" to first."};render();return;}
   if(!confirm("Move "+m.name+" to "+to.name+"? They're archived in "+from.name+", so its past sprints keep their stories and leave. Leave already marked in "+from.name+" doesn't move with them."))return;
   const ex=to.team.find(x=>norm(x.name)===norm(m.name));
   if(ex){pinPct(to,ex);mergeInto(ex,m);ex.pct=m.pct==null?100:m.pct;}
   else to.team.push({id:uid(),name:m.name,role:m.role||"",company:m.company||"",pct:m.pct==null?100:m.pct,aliases:(m.aliases||[]).slice(),archived:false,link:m.link||m.id,cal:m.cal||""});
   /* planned leave travels through the link: keep it on the archived copy and point it at the same person */
   if(!m.link)m.link=m.id;
   m.archived=true;PPLFIND="";logChange("Moved "+m.name+" from "+from.name+" to "+to.name);
   /* the new team gets the same sprints if it has none for these dates, and the person's open stories go with them */
   const got=copySprints(to,from);const mv=rehome(to,false,m.link||m.id);save();
   msg={ok:m.name+" moved to "+to.name+"."+(got.length?" "+to.name+" now has "+got.join(", ")+".":"")+(mv?" "+mv+(mv===1?" story":" stories")+" assigned to them moved with them, with their commitment.":"")};render();break;}
 case "trackBlk":{const s0=sp&&liveStories(sp).find(x=>x.id===b.dataset.id);if(!s0)return;const T=activeT();T.blockers=T.blockers||[];
   if(T.blockers.some(x=>x.status==="open"&&x.story===s0.id)){msg={ok:s0.id+" is already tracked as a blocker."};render();return;}
   T.blockers.push({id:uid(),kind:"impediment",text:("Blocked in the Scrum tool: "+s0.title).slice(0,400),story:s0.id,onTeam:"",onText:"",owner:s0.pid||"",raised:today(),due:"",status:"open",resolvedAt:"",by:me()});
   logChange("Tracked "+s0.id+" as a blocker");save();msg={ok:s0.id+" is now a blocker with "+(member(s0.pid)?member(s0.pid).name:"no owner yet")+" as owner. Set a due date under Dashboard → Blockers."};render();break;}
 case "addBlocker":{const tx=$("#bkX").value.trim(),k=$("#bkK").value;if(!tx){msg={err:"Describe what's blocked first."};render();$("#bkX")&&$("#bkX").focus();return;}
   if(k==="team"&&!$("#bkTeam").value){msg={err:"Pick the team you're waiting on."};render();return;}
   const T=activeT();T.blockers=T.blockers||[];T.blockers.push({id:uid(),kind:k,text:tx,story:$("#bkS").value.trim(),onTeam:k==="team"?$("#bkTeam").value:"",onText:k==="outside"?$("#bkOut").value.trim():k==="team"?((allTeams().find(x=>x.id===$("#bkTeam").value)||{}).name||""):"",owner:$("#bkO").value,raised:today(),due:$("#bkD").value||"",status:"open",resolvedAt:"",by:me()});
   logChange("Raised "+BKIND[k].toLowerCase()+": "+tx);save();render();break;}
 case "resolveBlocker":case "reopenBlocker":{const x=blockersFor(activeT()).find(y=>y.id===b.dataset.id);if(x){x.status=x.status==="open"?"resolved":"open";x.resolvedAt=x.status==="resolved"?today():"";logChange((x.status==="resolved"?"Resolved: ":"Reopened: ")+x.text);save();render();}break;}
 case "helpCalc":tab="help";sub.help="calc";render();break;
 case "dismissUpdate":UPDATED=null;render();break;
 case "demoOk":DEMOOK=true;render();break;
 case "dlBefore":{const bu=beforeUpdate();if(bu)downloadJson(bu.data,"headroom-before-"+bu.to+".json");break;}
 case "palPreset":if(!Object.prototype.hasOwnProperty.call(PALETTES,b.dataset.k))return;S.settings.palette=Object.assign({},PALETTES[b.dataset.k]);delete S.settings.palette.name;logChange("Switched colours to "+PALETTES[b.dataset.k].name);save();render();break;
 case "demo":if(SYNC.fh||SYNC.saved){msg={err:"This computer is connected to the team's shared file, so this would change everyone's data. Stop sharing first under Settings → Share with your team."};render();return;}demo();break;
 case "print":window.print();break;
 case "summary":SUMMARY=!SUMMARY;render();if(SUMMARY){const x=$("#sumTxt");if(x)x.focus();}break;
 case "sumClose":{SUMMARY=false;render();const btn=$('[data-act=summary]');if(btn)btn.focus();break;}
 case "sumCopy":{const x=$("#sumTxt");if(!x)return;const done=()=>{msg={ok:"Sprint summary copied."};render();};
  /* the clipboard API needs permission in some browsers; fall back to selecting the text */
  const fallback=()=>{x.select();let ok=false;try{ok=document.execCommand("copy");}catch(e){}if(ok)done();else{msg={err:"Couldn't copy automatically. The text is selected: press Ctrl+C."};render();const y=$("#sumTxt");if(y){y.focus();y.select();}}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x.value).then(done,fallback);else fallback();break;}
 case "addPerson":{if(!activeT()){const T=newTeam("My team");S.teams.push(T);S.active=T.id;}const n=$("#nm").value.trim();if(!n){msg={err:"Enter a name first."};render();$("#nm").focus();return;}
   if(S.team.some(m=>norm(m.name)===norm(n))){msg={err:n+" is already on the team."};render();return;}
   {const nm={id:uid(),name:n.slice(0,120),role:$("#rl").value.trim().slice(0,80),pct:100,aliases:[]};S.team.push(nm);relink();logChange("Added "+n+" to the team");
    const also=twinsOf(activeT(),nm).map(o=>o.T.name);if(also.length)msg={ok:"There's a "+n+" on "+also.join(", ")+" too. If it's the same person, press Same person next to their name below, so their capacity and leave aren't counted twice."};}save();render();$("#nm").focus();break;}
 case "unlinkSame":{const T=activeT(),m=T&&T.team.find(x=>x.id===b.dataset.id);if(!m||isExt(T)||!m.link)return;unlinkPerson(T,m);logChange("Unlinked "+m.name+" on "+T.name+" from the same name on other teams");save();msg={ok:m.name+" on "+T.name+" now counts as a different person from the others with that name."};render();break;}
 case "linkSame":{const T=activeT(),m=T&&T.team.find(x=>x.id===b.dataset.id);if(!m||isExt(T))return;const also=linkTwins(T,m);if(also.length){logChange("Linked "+m.name+" with the same name on "+also.join(", "));save();msg={ok:m.name+" on "+T.name+" and "+also.join(", ")+" is now one person. Set their % on each team so their capacity isn't counted twice."};}render();break;}
 case "wizNext":wizRead();if(WIZ.step===1&&!WIZ.a.team&&!S.teams.length){msg={err:"Give the team a name first."};render();$("#wz-team")&&$("#wz-team").focus();return;}
   if(WIZ.step===1&&WIZ.a.team&&S.teams.some(x=>x!==activeT()&&norm(x.name)===norm(WIZ.a.team))){msg={err:"There's already a team called "+WIZ.a.team+"."};render();return;}if(WIZ.step===2)wizApply();WIZ.step++;render();$("#main").focus();break;
 case "wizBack":wizRead();WIZ.step=Math.max(1,WIZ.step-1);render();break;
 case "wizSkip":if(!S.teams.length){wizRead();if(!WIZ.a.team)WIZ.a.team="My team";WIZ.a.features=cleanFeatures({});wizApply();}else setSetup();WIZ=null;tab="team";msg={ok:"You can run the setup guide again from Settings → Features."};render();break;
 case "wizDone":WIZ=null;tab="dash";render();break;
 case "wizAgain":wizStart();render();break;
 case "copyAsk":{const ta=$("#askMsg");if(!ta)return;const txt=ta.value;const done=()=>{msg={ok:"Copied. Paste it into chat or email to your Scrum Master."};render();};
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(txt).then(done,()=>{ta.select();document.execCommand("copy");done();});else{ta.select();document.execCommand("copy");done();}break;}
 case "poApprCancel":{const id=(PENDAPPR||"").split("|").slice(1).join("|");PENDAPPR=null;render();const btn=[...document.querySelectorAll('[data-act=poAppr][data-k=approved]')].find(x=>x.dataset.id===id);if(btn)btn.focus();break;}
 case "poApprGo":{if(!sp)return;const id=b.dataset.id,s0=liveStories(sp).find(s=>s.id===id),sel=$("#tradeSel");if(!s0||!sel)return;
  if(!sel.value){msg={err:"Pick what makes room for "+id+", or choose Nothing moves out."};render();const t=$("#tradeSel");if(t)t.focus();break;}
  const prevA=sp.approvals&&sp.approvals[id]?Object.assign({},sp.approvals[id]):null;
  const v=sel.value,out=v!=="risk"&&swapCandidates(sp,s0).some(x=>x.id===v)?v:"";
  sp.approvals=sp.approvals||{};sp.approvals[id]={status:"approved",note:(sp.approvals[id]||{}).note||"",by:me(),at:new Date().toISOString(),trade:out?{kind:"swap",out}:{kind:"risk",out:""}};
  PENDAPPR=null;PODONE={sp:sp.id,id,prev:prevA,after:J(sp.approvals[id])};logChange(id+" approved by the Product Owner view, "+tradeTxt(sp,sp.approvals[id]));save();render();{const u=$("#poUndo");if(u)u.focus();}break;}
 case "poUndo":{if(!sp||!PODONE||PODONE.sp!==sp.id||J((sp.approvals||{})[PODONE.id])!==PODONE.after){PODONE=null;render();return;}const d=PODONE;sp.approvals=sp.approvals||{};if(d.prev)sp.approvals[d.id]=d.prev;else delete sp.approvals[d.id];PODONE=null;logChange("Undid the decision on "+d.id);save();msg={ok:"Decision on "+d.id+" undone."};render();{const btn=[...document.querySelectorAll('[data-act=poAppr][data-k=approved]')].find(x=>x.dataset.id===d.id);if(btn)btn.focus();}break;}
 case "poAppr":{if(!sp)return;const id=b.dataset.id,k=b.dataset.k;if(!["approved","rejected"].includes(k)||!liveStories(sp).some(s=>s.id===id))return;
  if(k==="approved"){PENDAPPR=sp.id+"|"+id;render();const t=$("#tradeSel");if(t)t.focus();break;}sp.approvals=sp.approvals||{};const prevR=sp.approvals[id]?Object.assign({},sp.approvals[id]):null;sp.approvals[id]={status:k,note:(sp.approvals[id]||{}).note||"",by:me(),at:new Date().toISOString()};PODONE={sp:sp.id,id,prev:prevR,after:J(sp.approvals[id])};logChange(id+" marked "+APPR[k].toLowerCase()+" by the Product Owner view");save();render();{const u=$("#poUndo");if(u)u.focus();}break;}
 case "suMode":SU.mode=b.dataset.k==="story"?"story":"person";render();break;
 case "suWho":SU.who=b.dataset.id;SU.personStart=suRunning(sp)?Date.now():0;render();break;
 case "suStart":{if(!sp)return;sp.standups=sp.standups||[];if(suRunning(sp)){render();break;}const r={id:suNewId(sp),date:today(),start:new Date().toISOString(),end:"",mode:SU.mode,entries:[]};sp.standups.push(r);SU.who=(suPresent(sp)[0]||{}).id||null;SU.personStart=Date.now();logChange("Started the stand-up");save();render();break;}
 case "suNext":{const pr=suPresent(sp),i=pr.findIndex(m=>m.id===SU.who),dn=new Set(((todaysStandup(sp)||{}).entries||[]).map(e=>e.pid));const nx=pr.slice(i+1).concat(pr.slice(0,i+1)).find(m=>!dn.has(m.id)&&m.id!==SU.who)||pr[(i+1)%Math.max(1,pr.length)];if(nx){SU.who=nx.id;SU.personStart=Date.now();}render();break;}
 case "suEnd":{const r=suRunning(sp);if(!r)return;const now=new Date().toISOString();standupsOf(sp).forEach(x=>{if(x.date===r.date&&!x.end)x.end=now;});SU.personStart=0;logChange("Finished the stand-up in "+mmss(Date.parse(r.end)-Date.parse(r.start)));save();render();break;}
 case "suQuick":{const pid=b.dataset.p||"",story=b.dataset.s||"",k=suKey(pid,story),q=b.dataset.k,note=(($("#"+k+"-did")||{}).value||"").trim().slice(0,300),last=suLast(sp,story,pid,today());
   if(!Object.prototype.hasOwnProperty.call(SU_TAG,q)||(!pid&&!story))return;
   const vals={tag:q,did:note,next:"",blk:"",blocker:"",status:"ok",same:false};
   if(q==="same"){if(!last)return;Object.assign(vals,{did:note||last.e.did,next:last.e.next,status:last.e.status,blk:last.e.blk,blocker:last.e.status==="blocker"?last.e.blocker||"":"",same:true});}
   if(q==="test")vals.next="Moving to test";
   if(q==="done"){vals.did=note||"Done";vals.next="–";}
   if(q==="help")vals.status="help";
   if(q==="blocked"){const blk=note||(last&&last.e.status==="blocker"?last.e.blk:"");if(!blk){msg={err:"Type what's in the way in the note, then tap Blocked."};render();const f=$("#"+k+"-did");if(f)f.focus();return;}
    Object.assign(vals,{status:"blocker",blk,did:"",blocker:last&&last.e.status==="blocker"&&last.e.blk===blk?last.e.blocker||"":""});}
   suSave(sp,pid,story,vals);render();const nb=$("#"+k);if(nb)nb.scrollIntoView({block:"nearest"});break;}
 case "suDel":{const r=todaysStandup(sp);if(!r)return;tomb(b.dataset.id);r.entries=r.entries.filter(e=>e.id!==b.dataset.id);save();render();break;}
 case "delPerson":deletePerson(b.dataset.id);break;
 case "delTeam":deleteTeam();break;
 case "delBlocker":{const T=activeT(),x=blockersFor(T).find(y=>y.id===b.dataset.id);if(!x||!confirm("Delete this "+(x.kind==="team"?"dependency":"blocker")+"? Resolve it instead to keep it in the retro numbers."))return;tomb(x.id);T.blockers=T.blockers.filter(y=>y!==x);logChange("Deleted a blocker");save();render();break;}
 case "clearLog":if(!confirm("Clear the whole change history for every team in this data? This can't be undone."))return;tomb(...(S.log||[]).map(l=>l.id));S.log=[{id:uid(),at:new Date().toISOString(),who:me(),team:"",text:"Cleared the change history"}];save();render();break;
 case "unlock":{const f=$("#lockPass"),p=f?f.value:"";if(!p||LOCK.busy){if(f)f.focus();return;}LOCK.busy=true;LOCK.err="";b.disabled=true;const st=$("#lockStatus");if(st)st.textContent="Opening your data…";
   (async()=>{let ok=false;try{ok=await lockUnlock(p);}catch(e){console.warn(e);}
    if(!ok){LOCK.busy=false;LOCK.err="That passphrase doesn't match. Check Caps Lock and try again.";render();const g=$("#lockPass");if(g)g.focus();return;}
    try{await bootStore();}finally{LOCK.busy=false;}const m=$("#main h2,#main h1");if(m){m.tabIndex=-1;m.focus();}})();break;}
 case "lockOn":{const a=$("#lockNew").value,c=$("#lockNew2").value;
   if(a.length<12){msg={err:"Use a passphrase of at least 12 characters."};render();$("#lockNew").focus();return;}
   if(a!==c){msg={err:"The two passphrases don't match."};render();$("#lockNew").focus();return;}
   if(!confirm("Turn on the passphrase lock? If you forget the passphrase, the data in this browser can't be recovered. Download a backup first if you haven't."))return;
   if(LOCK.busy)return;const pr=lockEnable(a);render();pr.then(()=>{logChange("Turned on the passphrase lock");save();msg={ok:"The passphrase lock is on. Other open Headroom tabs will ask for it."};render();}).catch(e=>{console.warn(e);
    msg={err:lockOn()?"The lock is on, but not every saved copy was sealed yet ("+e.message+"). Headroom finishes this the next time it opens with the passphrase.":"Couldn't turn on the lock ("+e.message+"). Your data is unchanged."};render();});break;}
 case "lockOff":{const p=$("#lockOffPass").value;if(!p){msg={err:"Enter the passphrase to turn off the lock."};render();$("#lockOffPass").focus();return;}
   if(LOCK.busy||!confirm("Turn off the passphrase lock? Your data in this browser will be readable again by other pages opened from files."))return;
   b.disabled=true;lockDisable(p).then(ok=>{if(!ok){msg={err:"That passphrase doesn't match, so the lock stays on."};render();return;}logChange("Turned off the passphrase lock");save();msg={ok:"The passphrase lock is off."};render();}).catch(e=>{console.warn(e);msg={err:"Couldn't turn off the lock ("+e.message+"). It stays on."};render();});break;}
 case "lockNow":location.reload();break;
 case "lockForget":if(!confirm("Erase everything Headroom keeps in this browser? This can't be undone. Backups you downloaded and shared files are not touched."))return;
   (async()=>{try{await metaDel();}catch(e){}
    for(const k of ["fh","watch","data","base","before","data-old"])try{await kvDel(k);}catch(e){}
    try{Object.keys(localStorage).filter(k=>k===KEY||k.startsWith(KEY+".")).forEach(k=>localStorage.removeItem(k));}catch(e){}LOCK.key=null;location.reload();})();break;
 case "storeFresh":if(!confirm("Start with empty data? The saved copy is set aside, and you can download it later from Settings → Your data if the database works again."))return;try{localStorage.setItem(KEY+".keepOld","1");localStorage.removeItem(KEY+".at");}catch(e){}location.reload();break;
 case "dlOld":kvGet("data-old").then(o=>{if(o&&typeof o.json==="string")downloadJson(JSON.parse(o.json),"headroom-earlier-data.json");}).catch(e=>{msg={err:"Couldn't read the earlier copy: "+e.message};render();});break;
 case "delOld":if(!confirm("Delete the earlier copy that was set aside?"))return;kvDel("data-old").then(()=>{STORE.hasOld=false;msg={ok:"Earlier copy deleted."};render();}).catch(e=>{msg={err:e.message};render();});break;
 case "delBefore":if(!confirm("Delete the copy of your data from before the last update?"))return;dropBeforeUpdate();msg={ok:"Pre-update copy deleted."};render();break;
 case "archive":{const m=member(b.dataset.id);if(!m)return;m.archived=!m.archived;logChange((m.archived?"Archived ":"Restored ")+m.name);save();render();break;}
 case "brush":brush=b.dataset.k;render();break;
 case "cell":{const id=b.dataset.id,d=b.dataset.d;sp.att[id]=sp.att[id]||{};const cur=sp.att[id][d]||"";const nv=cur===brush?"":brush;if(nv)sp.att[id][d]=nv;else delete sp.att[id][d];
   /* someone else changed this person's planned leave: they should check it again */
   if(sp.confirm&&sp.confirm[id]&&(["P","HD"].includes(cur)||["P","HD"].includes(nv)))delete sp.confirm[id];logChange("Updated the team calendar for "+sp.name);save();render();
   const nb=document.querySelector(`[data-act="cell"][data-id="${CSS.escape(id)}"][data-d="${CSS.escape(d)}"]`);if(nb)nb.focus();break;}
 case "offToday":{const id=b.dataset.id,t=today();sp.att[id]=sp.att[id]||{};
   /* back to available: clear the mark, and if planned leave still says off, mark the day available to override it */
   if(code(sp,id,t)==="P"){if(sp.att[id][t]==="P")delete sp.att[id][t];if(code(sp,id,t)==="P")sp.att[id][t]="O";}else sp.att[id][t]="P";logChange("Updated today's attendance");save();render();break;}
 case "addEvent":{const d=$("#evd").value,l=$("#evl").value.trim(),hh=parseFloat($("#evh").value);if(!d||!l||!(hh>0)){msg={err:"Enter a date inside the sprint, a name and the hours."};render();return;}
   if(d<sp.start||d>sp.end){msg={err:"That date is outside "+sp.name+"."};render();return;}sp.events=sp.events||[];sp.events.push({date:d,label:l,hours:hh});logChange("Added team event "+l+" on "+niceDate(d));save();render();break;}
 case "delEvent":sp.events.splice(+b.dataset.i,1);logChange("Removed a team event");save();render();break;
 case "createSprint":{let msgAll="";if(!activeT()){const T=newTeam("My team");S.teams.push(T);S.active=T.id;}const n=$("#sn").value.trim(),s=$("#ss").value,l=parseInt($("#sl").value,10);if(!n||!s||!(l>0)){msg={err:"Enter a name, a start date and a length."};render();return;}
   const ns={id:uid(),name:n,start:s,end:endFromLength(s,l),goal:$("#sg").value.trim(),att:{},events:[],stories:[],pct:{},committed:null};
   const prev=S.sprints.filter(x=>x.start<s).sort((a,b)=>a.start<b.start?1:-1)[0];if(prev&&prev.pct)ns.pct=Object.assign({},prev.pct);
   S.sprints.push(ns);const run=S.sprints.find(x=>x!==ns&&sprintStatus(x)==="active");logChange("Created "+n);
   {const all=$("#sAll");if(all&&all.checked){const to=sprintToAll(ns,activeT());if(to.length){logChange("Also created "+n+" in "+to.join(", "));msgAll=" Also created in "+to.join(", ")+".";}}}
   if(run&&ns.start>today()){S.current=run.id;save();msg={ok:n+" created. "+run.name+" is still running, so it stays selected. Leave you mark under Planned leave counts in "+n+" too."+msgAll};if(!(tab==="dash"&&sub.dash==="plan"))tab="team";render();break;}
   S.current=ns.id;save();msg={ok:n+" created. Mark any known leave, then paste the stories export."+msgAll};tab="team";render();break;}
 case "copySprintsTo":{const T=S.teams.find(x=>x.id===b.dataset.to),src=S.teams.find(x=>x.id===b.dataset.from);if(!T||!src)return;const got=copySprints(T,src);if(got.length){withTeam(T,()=>logChange("Copied "+got.join(", ")+" from "+src.name));rehome(T);save();}else msg={err:T.name+" already has sprints on those dates."};render();break;}
 case "addPod":{const T=activeT();if(!T||isExt(T))return;const n=($("#newPod").value||"").trim().slice(0,60);if(!n){msg={err:"Enter a POD name first."};render();return;}
   T.pods=T.pods||[];if(T.pods.some(p=>norm(p.name)===norm(n))){msg={err:T.name+" already has a POD called "+n+"."};render();return;}if(T.pods.length>=30){msg={err:"A team can have up to 30 PODs."};render();return;}if(norm(n)==="no pod"){msg={err:"Pick another name: No POD is what Headroom calls people outside a POD."};render();return;}
   T.pods.push({id:uid(),name:n});logChange("Added POD "+n+" to "+T.name);save();msg={ok:n+" added. Pick who's in it in the people table."};render();break;}
 case "delPod":{const T=activeT();if(!T||isExt(T))return;const p=podById(T,b.dataset.id);if(!p)return;{const k=T.team.filter(m=>!m.archived&&podsOf(m,T).includes(p)).length;if(k&&!confirm("Remove the POD "+p.name+"? Its "+k+(k===1?" person stays":" people stay")+" in "+T.name+" with no POD."))return;}T.team.forEach(m=>{const ids=(m.pods&&m.pods.length?m.pods:m.pod?[m.pod]:[]);if(ids.includes(p.id))setPods(m,ids.filter(x=>x!==p.id));});T.pods=T.pods.filter(x=>x!==p);
   logChange("Removed POD "+p.name+" from "+T.name);save();msg={ok:p.name+" removed. Its people are still in "+T.name+", with no POD."};render();break;}
 case "lineUp":{const d=lineUpAll();if(d.length)save();msg=d.length?{ok:"Same sprints added to "+d.join(", ")+". Each team keeps its own stories and leave."}:{err:"Nothing to line up."};render();break;}
 case "repairInh":{const sp=sprint(),T=activeT();if(!sp||!T||isExt(T))return;const n=repairInherited(sp,T),r=fixMovedRemovals(sp,T);if(n)logChange("Corrected "+n+" stories' commitment from the team they came from");if(r)logChange("Took "+r+" stories that moved team off the taken-out log");if(n||r)save();
   msg={ok:n||r?[n?n+(n===1?" story now counts":" stories now count")+" as committed or added the way it did in the team it came from.":"",r?r+(r===1?" story that moved team is":" stories that moved team are")+" no longer counted as taken out.":""].filter(Boolean).join(" "):"Nothing to correct."};render();break;}
 case "rehome":{const T=activeT();if(!T||isExt(T))return;const mv=rehome(T);if(mv){logChange("Brought "+mv+" stories over with people who moved here");save();}msg={ok:mv?mv+(mv===1?" story":" stories")+" moved to "+T.name+" with their commitment.":"Nothing to move."};render();break;}
 case "copySprints":{const T=activeT(),src=S.teams.find(x=>x.id===b.dataset.from);if(!T||isExt(T)||!src)return;const got=copySprints(T,src);
   if(!got.length){msg={err:T.name+" already has those sprints."};render();return;}logChange("Copied "+got.join(", ")+" from "+src.name);const mv=rehome(T);save();msg={ok:"Added "+got.join(", ")+" to "+T.name+", with the same dates as "+src.name+"."+(mv?" "+mv+(mv===1?" story":" stories")+" moved here with people who left "+src.name+".":"")};render();break;}
 case "saveSprint":{const n=$("#en").value.trim(),e2=$("#ee").value;if(!n||!e2||e2<sp.start){msg={err:"Name and an end date after the start are needed."};render();return;}sp.name=n;sp.goal=$("#eg").value.trim();sp.end=e2;logChange("Edited "+sp.name);save();msg={ok:"Saved."};render();break;}
 case "relock":sp.committed=liveStories(sp).map(s=>s.id);logChange("Reset the commitment of "+sp.name);save();msg={ok:"Commitment reset to the "+sp.committed.length+" stories now in the sprint."};render();break;
 case "delSprint":if(!confirm("Delete "+sp.name+" and its stories and leave records?"))return;tomb(sp.id);S.sprints=S.sprints.filter(x=>x!==sp);S.current=null;fixCurrent(activeT());logChange("Deleted "+sp.name);save();tab="dash";render();break;
 case "readPaste":{const txt=$("#paste").value;if(!txt.trim()){msg={err:"Paste the export or choose a file first."};render();return;}startDraft(txt);break;}
 case "doImport":{const T=activeT();if(!T||!importDraft)return;T.ignore=T.ignore||[];const un=newNames(buildStories(importDraft));let added=0;
   un.forEach(n=>{if(isSkipped(n)){if(!T.ignore.includes(n))T.ignore.push(n);return;}T.ignore=T.ignore.filter(x=>x!==n);const nm=niceName(n);
    const ex=S.team.find(m=>norm(m.name)===norm(nm));if(ex){if(!ex.aliases.includes(n)&&n!==ex.name)ex.aliases.push(n);return;}
    S.team.push({id:uid(),name:nm,role:"",pct:100,aliases:nm!==n?[n]:[]});added++;});
   if(added){logChange("Added "+added+(added===1?" person":" people")+" from the stories export");relink();}
   doImport();if(added)msg={ok:"Imported, and added "+added+(added===1?" person":" people")+" to the team."+((msg&&msg.extra)||"")+" Next: open Team and leave to fill in roles and % on the team, and add anyone the export didn't name."};render();break;}
 case "apprReopen":{if(!sp)return;const id=b.dataset.id,a=sp.approvals&&sp.approvals[id];if(!a)return;PODONE=null;sp.approvals[id]={status:"",note:a.note||"",by:me(),at:new Date().toISOString()};logChange("Reopened the decision on "+id);save();sub.dash="po";render();{const btn=[...document.querySelectorAll('[data-act=poAppr][data-k=approved]')].find(x=>x.dataset.id===id);if(btn)btn.focus();}break;}
 case "editSprint":tab="sprint";render();{const e=$("#en");if(e){e.scrollIntoView({block:"center"});e.focus();}}break;
 case "blockClose":{const T=activeT(),id=b.dataset.id;if(!T||!id||!okKey(id))return;T.blockClose=T.blockClose||{};T.blockClose[id]={status:b.dataset.k==="dropped"?"dropped":"resolved",at:new Date().toISOString(),by:me()};logChange((b.dataset.k==="dropped"?"Dropped ":"Marked resolved: ")+id+" from the blocked list");save();msg={ok:id+(b.dataset.k==="dropped"?" is off the blocked list.":" is marked resolved.")};render();{const n=document.querySelector("[data-act=blockClose]")||[...document.querySelectorAll("#main h2")].find(h=>h.textContent.startsWith("Blocked stories"));if(n){if(n.tagName==="H2")n.tabIndex=-1;n.focus();}}break;}
 case "blkMore":BLKSHOW=1e4;render();break;
 case "blockReopen":{const T=activeT(),id=b.dataset.id;if(!T||!T.blockClose||!T.blockClose[id])return;delete T.blockClose[id];logChange("Put "+id+" back on the blocked list");save();render();{const n=[...document.querySelectorAll("[data-act=blockClose]")].find(x=>x.dataset.id===id);if(n)n.focus();}break;}
 case "emailKind":if(!sp)return;EMAILK[sp.id]=b.dataset.k==="end"?"end":"start";render();{const x=document.querySelector('[data-act=emailKind][aria-pressed=true]');if(x)x.focus();}break;
 case "emailCopy":{const card=$("#emCard"),txt=$("#emText");if(!card)return;const done=()=>{msg={ok:"Copied. Paste it into your email; the subject is above the card."};render();};
  const viaSelect=()=>{const r=document.createRange();r.selectNodeContents(card);const s=getSelection();s.removeAllRanges();s.addRange(r);let ok=false;try{ok=document.execCommand("copy");}catch(e){}s.removeAllRanges();if(ok)done();else{msg={err:"Your browser blocked copying. Select the card and press Ctrl+C, or take a screenshot."};render();}};
  try{if(navigator.clipboard&&window.ClipboardItem){navigator.clipboard.write([new ClipboardItem({"text/html":new Blob([card.innerHTML],{type:"text/html"}),"text/plain":new Blob([txt?txt.value:card.innerText],{type:"text/plain"})})]).then(done,viaSelect);}else viaSelect();}catch(e){viaSelect();}break;}
 case "emailCopySubj":{const s=$("#emSubj");if(!s)return;const t=s.textContent,done=()=>{msg={ok:"Subject copied."};render();},viaSelect=()=>{const r=document.createRange();r.selectNodeContents(s);const g=getSelection();g.removeAllRanges();g.addRange(r);let ok=false;try{ok=document.execCommand("copy");}catch(e){}g.removeAllRanges();if(ok)done();else{msg={err:"Your browser blocked copying. Select the subject and press Ctrl+C."};render();}};
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done,viaSelect);else viaSelect();break;}
 case "blRead":{const T=activeT(),ta=$("#blPaste");if(!T||!ta)return;const r=blRead(ta.value);if(r.err){BLDRAFT=ta.value.slice(0,2e6);msg={err:r.err};render();break;}BLDRAFT=null;BLSHOW=40;
  T.backlog={at:new Date().toISOString(),items:r.items,cols:r.cols,more:r.more};MEMO=new WeakMap();const C=blCheck(T);T.backlogLog=(T.backlogLog||[]).concat([{at:T.backlog.at,n:C.live.length,ready:C.ready.length,pts:sum(C.ready,x=>x.it.points)}]).slice(-24);
  logChange("Backlog readiness checked: "+C.ready.length+" of "+C.live.length+" ready");save();msg={ok:`Checked ${C.live.length} backlog item${C.live.length===1?"":"s"}: ${C.ready.length} ready to plan.`};sub.dash="backlog";render();break;}
 case "blClear":{const T=activeT();if(!T||!T.backlog)return;T.backlog=null;logChange("Cleared the backlog snapshot");save();msg={ok:"Backlog snapshot cleared. Readiness over time is kept."};render();break;}
 case "blMore":BLSHOW=1e4;render();break;
 case "toastX":{const e=b.closest(".toast");if(e)e.remove();break;}
 case "doSplit":doSplit();render();break;
 case "cancelImport":importDraft=null;render();break;
 case "importSwitch":{const x=S.sprints.find(y=>y.id===b.dataset.id);if(!x)return;S.current=x.id;save();msg={ok:"Switched to "+x.name+". Check the preview, then import."};render();break;}
 case "addPlanned":{const m=member($("#plWho").value),from=$("#plFrom").value,to=$("#plTo").value||from,half=$("#plHalf").checked;
   if(!m||!from){msg={err:"Pick a person and a start date."};render();return;}
   if(to<from){msg={err:"The end date is before the start date."};render();return;}
   if((parseIso(to)-parseIso(from))/864e5>180){msg={err:"Planned leave can cover up to 180 days at a time. Add longer leave in parts."};render();return;}
   if(half&&from!==to){msg={err:"A half day is one date: set From and To to the same day."};render();return;}
   m.leave=Array.isArray(m.leave)?m.leave:[];if(linked(m).some(p=>(p.leave||[]).some(x=>x.from<=to&&x.to>=from))){msg={err:m.name+" already has leave on some of those days. Remove it first to change it."};render();return;}
   if(!workDaysIn(m,{from,to})){msg={err:"Those dates are all weekends or holidays for "+m.name+"."};render();return;}
   m.leave.push({id:uid(),from,to,half:!!half});m.leave.sort((a,b)=>a.from<b.from?-1:1);unconfirm(m,from,to);logChange("Planned leave for "+m.name);save();msg={ok:"Leave added for "+m.name+"."};render();break;}
 case "delPlanned":{const m=personIdx().get(b.dataset.id);if(!m||!Array.isArray(m.leave)||!S.teams.some(t=>t.team.includes(m)))return;const x0=m.leave.find(x=>x.id===b.dataset.lv);if(x0)unconfirm(m,x0.from,x0.to);m.leave=m.leave.filter(x=>x.id!==b.dataset.lv);logChange("Removed planned leave for "+m.name);save();msg={ok:"Leave removed."};render();break;}
 case "addCal":{const name=$("#calNew").value.trim().slice(0,60);if(!name){msg={err:"Give the calendar a name, for example the office or state."};render();$("#calNew").focus();return;}
   S.settings.calendars=S.settings.calendars||[];if(S.settings.calendars.length>=20){msg={err:"Up to 20 calendars."};render();return;}
   if(S.settings.calendars.some(c=>c.name.toLowerCase()===name.toLowerCase())){msg={err:"There's already a calendar called "+name+"."};render();return;}
   S.settings.calendars.push({id:"cal"+uid(),name,holidays:$("#calCopy").checked?S.settings.holidays.map(h=>({date:h.date,name:h.name})):[]});
   logChange("Added the holiday calendar "+name);save();msg={ok:name+" added. Edit its holidays below, then pick it for people under Team and leave."};render();break;}
 case "saveCal":{const c=(S.settings.calendars||[]).find(x=>x.id===b.dataset.id);if(!c)return;const r=parseHol($("#ch-"+CSS.escape(c.id)).value);
   if(r.bad.length){msg={err:"Couldn't read: "+r.bad.slice(0,3).join(" | ")+". Use YYYY-MM-DD Name."};render();return;}
   const nm=$("#cn-"+CSS.escape(c.id)).value.trim().slice(0,60);if(nm)c.name=nm;c.holidays=r.out;logChange("Saved the holiday calendar "+c.name);save();msg={ok:c.name+": "+r.out.length+" holidays saved."};render();break;}
 case "delCal":{const c=(S.settings.calendars||[]).find(x=>x.id===b.dataset.id);if(!c)return;const n=allTeams().reduce((k,t)=>k+(t.team||[]).filter(m=>m.cal===c.id).length,0);
   if(!confirm("Delete the calendar "+c.name+"?"+(n?" "+n+(n===1?" person moves":" people move")+" to the default calendar.":"")))return;
   S.teams.forEach(t=>t.team.forEach(m=>{if(m.cal===c.id)m.cal="";}));S.settings.calendars=S.settings.calendars.filter(x=>x!==c);logChange("Deleted the holiday calendar "+c.name);save();msg={ok:c.name+" deleted."};render();break;}
 case "excel":try{downloadExcel();msg={ok:"Excel file downloaded. It's a snapshot: changes in it don't come back into Headroom."+(withTeam(activeT(),()=>S.settings.privacy.names)?"":" Names are hidden in it, as in Headroom.")};}catch(e){console.warn(e);msg={err:"Couldn't build the Excel file ("+e.message+")."};}render();break;
 case "saveHol":{const lines=$("#hol").value.split(/\n/).map(x=>x.trim()).filter(Boolean);const out=[],bad=[];
   lines.forEach(l=>{const m=l.match(/^(\d{4}-\d{2}-\d{2})\s*(.*)$/);if(m&&isoOr(m[1],null))out.push({date:m[1],name:(m[2]||"Holiday").slice(0,100)});else bad.push(l);});
   if(bad.length){msg={err:"Couldn't read: "+bad.slice(0,3).join(" | ")+". Use YYYY-MM-DD Name."};render();return;}S.settings.holidays=out;logChange("Saved "+out.length+" holidays");save();msg={ok:out.length+" holidays saved."};render();break;}
 case "indiaHol":{const have=new Set(S.settings.holidays.map(h=>h.date));INDIA.forEach(([d,n])=>{if(!have.has(d))S.settings.holidays.push({date:d,name:n});});logChange("Added the India 2027 holiday list");save();msg={ok:"India 2027 list added."};render();break;}
 case "backup":downloadJson(S,"headroom-backup-"+today()+".json");break;
 case "reset":if(SYNC.fh||SYNC.saved){msg={err:"This computer is connected to the team's shared file, so this would change everyone's data. Stop sharing first under Settings → Share with your team."};render();return;}if(!confirm("Erase all teams, sprints, settings, the change history, the pre-update copy and the list of watched files in this browser? This can't be undone. Download a backup first if you might need it."))return;eraseAll();break;}
}
/* removes every Headroom key in this browser's storage and the saved file links, then starts fresh */
async function eraseAll(){let linked=null;try{linked=await kvGet("fh");}catch(e){}
 if(linked){msg={err:"This browser is linked to a shared team file (maybe in another tab). Stop sharing first under Settings → Share with your team, so erasing can't empty everyone's file."};render();return;}
 try{await metaDel();}catch(e){}
 try{Object.keys(localStorage).filter(k=>k===KEY||k.startsWith(KEY+".")).forEach(k=>localStorage.removeItem(k));}catch(e){}
 try{await kvDel("fh");await kvDel("watch");await kvDel("data");await kvDel("base");await kvDel("before");await kvDel("data-old");}catch(e){}LOCK.key=null;BEFORE=null;STORE.hasOld=false;EXT=[];EXTC=null;VIEWCUR={};importDraft=null;UPDATED=null;
 S=wrap(defaults());save();tab="dash";msg={ok:"Everything Headroom kept in this browser is erased. Backups you downloaded and any shared file are not touched."};render();}
/* permanent deletes: the person or team is removed everywhere in this browser's data, including their name in the change history */
/* a name as a whole word, any spacing, any case: "Ed" matches "Ed" but not "Edited" */
function nameRe(name){const parts=norm(name).split(" ").filter(Boolean).map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));return parts.length?new RegExp("(^|[^\\p{L}\\p{N}])("+parts.join("\\s+")+")(?=$|[^\\p{L}\\p{N}])","giu"):null;}
function scrubText(t,re){return re?String(t).replace(re,"$1(removed person)"):t;}
function scrubLog(name,team){const n=norm(name),re=nameRe(name);S.log=(S.log||[]).filter(l=>!(team&&l.team===team)).map(l=>{if(n&&norm(l.who)===n)l.who="(removed)";l.text=scrubText(l.text,re);return l;});}
function dropBeforeUpdate(){BEFORE=null;try{localStorage.removeItem(KEY+".before-update");}catch(e){}kvDel("before").catch(e=>console.warn(e));}
function deletePerson(id){const m=member(id);if(!m)return;const typed=prompt("This deletes "+m.name+" permanently: their leave, % on team and confirmations in every sprint, and their name in the change history. Their stories stay, unassigned. The pre-update copy in this browser is deleted too.\n\nArchive keeps history instead. To delete, type the name:","");
 if(typed===null)return;if(norm(typed)!==norm(m.name)){msg={err:"The name didn't match, so nothing was deleted."};render();return;}
 const T=activeT();tomb(id);S.team=S.team.filter(x=>x.id!==id);
 S.sprints.forEach(x=>{delete x.att[id];if(x.attSum)delete x.attSum[id];if(x.pct)delete x.pct[id];if(x.confirm)delete x.confirm[id];(x.stories||[]).forEach(st=>{if(st.pid===id)st.pid=null;});(x.changes||[]).forEach(c=>{if(c.owner===id)c.owner=null;});});
 (T.blockers||[]).forEach(bk=>{if(bk.owner===id)bk.owner="";});(T.actions||[]).forEach(ac=>{if(ac.owner===id)ac.owner="team";});
 /* their name as it appears in exports, approvals, answers, notes and logged work */
 const names=[m.name,...(m.aliases||[])],is=v=>{const n=norm(v);return !!n&&names.some(x=>norm(x)===n||norm(niceName(v))===norm(x));},res=names.map(nameRe);
 const scrub=t=>res.reduce((a,re)=>scrubText(a,re),t);
 S.teams.forEach(TT=>{TT.sprints.forEach(x=>{(x.stories||[]).forEach(st=>{if(is(st.assignee))st.assignee="";if(is(st.openedBy))st.openedBy="";});
   Object.values(x.approvals||{}).forEach(a=>{if(is(a.by))a.by="";});
   (x.standups||[]).forEach(r=>{r.entries=r.entries.filter(e=>e.pid!==id);r.entries.forEach(e=>{if(is(e.by))e.by="";e.did=scrub(e.did);e.next=scrub(e.next);e.blk=scrub(e.blk);});});(x.interrupts||[]).forEach(i=>{if(is(i.by))i.by="";i.note=scrub(i.note);});(x.changes||[]).forEach(c=>{if(is(c.by))c.by="";});});
  (TT.blockers||[]).forEach(bk=>{["by","respondedBy"].forEach(k=>{if(is(bk[k]))bk[k]="";});bk.notes=scrub(bk.notes);bk.text=scrub(bk.text);bk.reply=scrub(bk.reply);});
  Object.values(TT.answers||{}).forEach(a=>{if(is(a.respondedBy))a.respondedBy="";a.reply=scrub(a.reply);});
  if(TT.idNames)Object.keys(TT.idNames).forEach(k=>{if(is(TT.idNames[k])||is(k))delete TT.idNames[k];});(TT.actions||[]).forEach(a=>{a.text=scrub(a.text);});});
 /* names that came from the export stay unticked on later pastes */
 /* the name stays unticked on later pastes, remembered only as a one-way hash */
 T.ignore=(T.ignore||[]).filter(n=>!is(n));names.forEach(n=>{const h=ignHash(n);if(!T.ignore.includes(h))T.ignore.push(h);});
 try{if(localStorage.getItem(KEY+".who."+T.id)===id)localStorage.removeItem(KEY+".who."+T.id);}catch(e){}
 scrubLog(m.name);(m.aliases||[]).forEach(a=>scrubLog(a));dropBeforeUpdate();S.log.push({id:uid(),at:new Date().toISOString(),who:me(),team:T.name,text:"Deleted a person permanently"});
 save();msg={ok:"Deleted. Any backups you downloaded earlier still contain them."};render();}
function deleteTeam(){const T=activeT();if(!T||isExt(T))return;const typed=prompt("This deletes "+T.name+" permanently, with all its people, sprints, leave, retro actions and blockers, and its lines in the change history. The pre-update copy in this browser is deleted too.\n\nArchive keeps history instead. To delete, type the team name:","");
 if(typed===null)return;if(norm(typed)!==norm(T.name)){msg={err:"The name didn't match, so nothing was deleted."};render();return;}
 tomb(T.id);S.teams=S.teams.filter(x=>x!==T);
 /* answers other teams gave to this team's requests go too */
 S.teams.forEach(x=>{if(isObj(x.answers))(T.blockers||[]).forEach(bk=>delete x.answers[bk.id]);});
 S.teams.forEach(x=>blockersFor(x).forEach(bk=>{if(bk.kind==="team"&&bk.onTeam===T.id){bk.kind="outside";bk.onTeam="";bk.onText=T.name+" (deleted team)";}}));
 T.team.forEach(m=>scrubLog(m.name));scrubLog("",T.name);dropBeforeUpdate();try{localStorage.removeItem(KEY+".who."+T.id);}catch(e){}
 S.active=(S.teams.find(x=>!x.archived)||S.teams[0]||{}).id||null;S.log.push({id:uid(),at:new Date().toISOString(),who:me(),team:"",text:"Deleted a team permanently"});
 save();msg={ok:"Deleted. Any backups you downloaded earlier still contain it."};render();}
/* parses a paste or file and opens the column-mapping step */
function startDraft(txt){const t=parseTable(txt);if(!t){msg={err:"Couldn't find a header row and at least one data row."};render();return;}
 const preset=$("#preset")?$("#preset").value:"";let map=guessMap(t.headers,preset);
 if(S.mapping&&S.mapping.map&&!preset){const hm=S.mapping.headers;if(hm&&hm.join("|")===t.headers.join("|"))map=S.mapping.map;}
 importDraft={table:t,map,preset,sprintVal:"",moduleVal:"",from:S.active,split:canSplit()&&(combinedOn()||(()=>{try{return localStorage.getItem(KEY+".split")==="1";}catch(e){return false;}})())};
 if(map.module>=0){const T=activeT(),vals=[...new Set(t.rows.map(r=>(r[map.module]||"").trim()))].filter(Boolean);
  const hit=vals.find(v=>T&&T.moduleVal&&v===T.moduleVal)||(T&&T.moduleVal==="*"?"*":"")||vals.find(v=>T&&norm(v)===norm(T.name));if(hit)importDraft.moduleVal=hit;}
 /* an Export date column, added by hand when the report is pulled, sets the "taken on" day */
 importDraft.fileDate=fileDateOf(importDraft);
 if(map.sprint>=0){const sp=sprint(),vals=[...new Set(t.rows.map(r=>(r[map.sprint]||"").trim()))].filter(Boolean);if(vals.length>1&&!importDraft.split){const hit=vals.find(v=>sprintMatch(v,sp.name));if(hit)importDraft.sprintVal=hit;}}
 render();}
document.addEventListener("change",e=>{const el=e.target,a=el.dataset.act;
 if(ro()&&!["teamSel","sprintSel"].includes(el.id)&&!["setMe","myName","outlook","allTeamF","allStateF"].includes(a)&&!(tab==="lead"&&S.teams.some(t=>t.id===el.dataset.team))&&!["settings","help"].includes(tab)&&el.id!=="helpQ"){msg={err:"View only. "+ownerAsk()+" to change this."};render();return;}
 if(a==="retention"){const v=Number(el.value);if(![0,6,12,24].includes(v))return;if(v&&!confirm("Remove day-by-day availability from finished sprints older than "+v+" months? Only each person's totals are kept. This can't be undone."))return rerender();S.settings.retention=v;applyRetention(S);logChange("Set availability detail to be kept for "+(v?v+" months":"as long as the sprint exists"));save();rerender();return;}
 if(a==="bkPromise"){const T=activeT(),x=blockersFor(T).find(y=>y.id===el.dataset.id&&y.kind==="outside");if(!x)return;x.promised=isoOr(el.value,"");logChange("Promised date set for: "+x.text);save();rerender();return;}
 if(a==="allTeamF"||a==="allStateF"){try{localStorage.setItem(KEY+"."+a,el.value);}catch(e){}render();return;}
 if(a==="outlook"){const v=Number(el.value);if([1,2,3].includes(v)){try{localStorage.setItem(KEY+".outlook",String(v));}catch(e){}}render();return;}
 if(a==="splitMode"&&importDraft){importDraft.split=el.value==="split"&&canSplit();if(importDraft.split)importDraft.sprintVal="";try{localStorage.setItem(KEY+".split",importDraft.split?"1":"0");}catch(e){}render();return;}
 if(a==="splitTeam"&&importDraft){importDraft.off=importDraft.off||Object.create(null);importDraft.off[el.dataset.id]=!el.checked;render();return;}
 if(a==="splitRoute"&&importDraft){importDraft.route=importDraft.route||Object.create(null);importDraft.route[el.dataset.n]=splitTeams().some(T=>T.id===el.value)?el.value:"";render();return;}
 if(a==="splitUnTo"&&importDraft){importDraft.unTo=splitTeams().some(T=>T.id===el.value)?el.value:"";render();return;}
 if(a==="pickNew"&&importDraft){importDraft.skip=importDraft.skip||Object.create(null);importDraft.skip[el.dataset.n]=!el.checked;render();return;}
 if(el.id==="teamSel"&&el.value==="__all"){setCombined(true);importDraft=null;render();return;}
 if(el.id==="teamSel"){setCombined(false);S.active=el.value;if(!sprint())fixCurrent(activeT());importDraft=null;PPLFIND="";IMPORT_ASOF="";if(!ro())save();render();return;}
 if(a==="setMe"){const T=activeT();try{localStorage.setItem(KEY+".who."+T.id,el.value);}catch(e){}rerender();return;}
 if(a==="depNote"){const T=S.teams.find(x=>x.id===el.dataset.team),x=T&&blockersFor(T).find(y=>y.id===el.dataset.id);if(x){x.notes=el.value.trim().slice(0,500);logChange("Notes on a dependency: "+x.text);save();rerender();}return;}
 if(a==="myName"){try{localStorage.setItem(KEY+".me",el.value.trim().slice(0,80));}catch(e){}rerender();return;}
 if(a==="feature"){const k=el.dataset.k;if(!FEATURES.some(([f])=>f===k))return;S.settings.features=cleanFeatures(S.settings.features);S.settings.features[k]=el.checked;logChange((el.checked?"Turned on ":"Turned off ")+FEATURES.find(([f])=>f===k)[1].toLowerCase());if(!el.checked&&tab==="lead"&&k==="multiTeam")tab="dash";save();rerender();return;}
 if(a==="privacy"){if(el.dataset.k!=="names")return;S.settings.privacy[el.dataset.k]=el.checked;logChange("Changed leadership privacy: "+el.dataset.k+" "+(el.checked?"on":"off"));save();rerender();return;}
 if(a==="estimation"){S.settings.estimation=el.value==="relative"?"relative":"hours";logChange("Sizing set to "+(el.value==="relative"?"relative points":"points tied to hours"));save();rerender();return;}
 if(a==="noCap"){const T=activeT();if(!T||isExt(T))return;T.noCap=el.value==="off";MEMO=new WeakMap();logChange("Turned capacity planning "+(T.noCap?"off":"on")+" for "+T.name);save();rerender();return;}
 if(a==="reserve"){const T=activeT(),v=Math.round(num(el.value,-1,0,90));if(v<0){msg={err:"Enter a percentage from 0 to 90."};render();return;}T.reserve=v;logChange("Set the unplanned work reserve to "+v+"%");save();rerender();return;}
 if(a==="goalStatus"||a==="goalNote"){const sp=sprint();if(sp){if(a==="goalStatus"){sp.goalStatus=Object.prototype.hasOwnProperty.call(GOAL,el.value)?el.value:"";logChange(sp.name+" goal: "+GOAL[sp.goalStatus].toLowerCase());}else sp.goalNote=el.value.trim();save();rerender();}return;}
 if(a==="tname"){const T=activeT(),v=el.value.trim();if(T&&v){logChange("Renamed team "+T.name+" to "+v);T.name=v;save();rerender();}return;}
 if(a==="pal"||a==="palHex"){if(!PSLOTS.some(([k])=>k===el.dataset.k))return;let v=el.value.trim();if(!v.startsWith("#"))v="#"+v;if(!/^#[0-9a-fA-F]{6}$/.test(v)){msg={err:"Use a 6-digit hex colour, like #6367FF."};render();return;}S.settings.palette[el.dataset.k]=v.toUpperCase();logChange("Changed the "+el.dataset.k+" colour");save();rerender();return;}
 if(el.id==="asof"){IMPORT_ASOF=ISO.test(el.value)?el.value:"";if(importDraft){render();const a=$("#asof");if(a)a.focus();}return;}
 if(el.id==="sprintSel"){S.current=el.value;importDraft=null;IMPORT_ASOF="";save();render();return;}
 if((el.id==="file"||el.id==="restore")&&el.files[0]&&el.files[0].size>MAXFILE){el.value="";msg={err:"That file is over "+(MAXFILE>>20)+" MB, which is far bigger than a Headroom backup or a stories export. Check you picked the right file."};render();return;}
 if(el.id==="file"&&el.files[0]){const r=new FileReader();r.onload=()=>{$("#paste").value=r.result;startDraft(r.result);};r.readAsText(el.files[0]);return;}
 if(el.id==="restore"&&el.files[0]){if(SYNC.fh||SYNC.saved){el.value="";msg={err:"This computer is connected to the team's shared file, so restoring would replace everyone's data. Stop sharing first under Settings → Share with your team."};render();return;}const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||!(Array.isArray(d.teams)||Array.isArray(d.team)))throw new Error("not a Headroom backup");
   if(!confirm("Replace everything in this browser with the backup?"))return;NEWER=0;S=wrap(d);if(!NEWER&&!setupDone()){setSetup();WIZ=null;tab="dash";}if(!NEWER)save();msg=NEWER?{err:"That backup comes from a newer version of Headroom. It's open read-only; update Headroom to keep working with it."}:{ok:"Backup restored."};}catch(err){msg={err:"Couldn't restore: "+err.message+"."};}render();};r.readAsText(el.files[0]);return;}
 if(!a)return;const sp=sprint();
 if(a==="podMember"){const T=activeT(),p=T&&podById(T,el.dataset.pod),m=T&&T.team.find(x=>x.id===el.dataset.id);if(!p||!m||isExt(T))return;const cur=podsOf(m,T).map(x=>x.id);
  if(el.checked&&cur.length>=10){msg={err:m.name+" is already in 10 PODs, the most one person can be in."};render();return;}
  setPods(m,el.checked?cur.concat(cur.includes(p.id)?[]:[p.id]):cur.filter(x=>x!==p.id));MEMO=new WeakMap();logChange((el.checked?"Added ":"Took ")+m.name+(el.checked?" to POD ":" out of POD ")+p.name);save();{const d=el.closest("details");PODOPEN=d&&d.dataset.k||"";}rerender();return;}
 if(a==="podName"){const T=activeT(),p=T&&podById(T,el.dataset.id),v=el.value.trim().slice(0,60);if(!p)return;if(!v||norm(v)==="no pod"||T.pods.some(x=>x!==p&&norm(x.name)===norm(v))){msg={err:!v?"A POD needs a name.":norm(v)==="no pod"?"Pick another name: No POD is what Headroom calls people outside a POD.":"Another POD already has that name."};render();return;}const was=p.name;p.name=v;logChange("Renamed POD "+was+" to "+v);save();rerender();return;}
 if(a==="pf"){const m=member(el.dataset.id),f=el.dataset.f;if(!m)return;if(f==="pct"){const v=Math.max(0,Math.min(100,parseFloat(el.value)));m.pct=isNaN(v)?100:v;}
   else if(f==="aliases")m.aliases=el.value.split(";").map(x=>x.trim()).filter(Boolean);
   else if(f==="name"){const v=el.value.trim().slice(0,120);if(v)m.name=v;}else if(f==="company")m.company=el.value.trim().slice(0,80);else if(f==="role")m.role=el.value.trim().slice(0,80);else if(f==="cal"){const v=el.value;m.cal=(S.settings.calendars||[]).some(c=>c.id===v)?v:"";}else if(f==="pod"){const v=el.value;setPods(m,podById(activeT(),v)?[v]:[]);}else return;
   relink();logChange("Updated "+m.name+"'s "+(f==="pct"?"% on team":f==="cal"?"holiday calendar":f==="pod"?"POD":f));save();rerender();}
 if(a==="spct"){sp.pct=sp.pct||{};const v=parseFloat(el.value);if(el.value===""||isNaN(v))delete sp.pct[el.dataset.id];else sp.pct[el.dataset.id]=Math.max(0,Math.min(100,v));logChange(((member(el.dataset.id)||{}).name||"Someone")+"'s % for "+sp.name+" set to "+(el.value===""?"usual":el.value+"%"));save();rerender();}
 if(a==="rule"){const k=el.dataset.k;if(!RULEDEF.some(([x])=>x===k))return;const v=parseFloat(el.value);if(!(v>=0&&v<=300)){msg={err:"Enter a number from 0 to 300."};render();return;}
   const nx=Object.assign({},RL(),{[k]:Math.round(v)}),bad=RULEPAIRS.find(([a,b])=>nx[a]>nx[b]);
   if(bad){const lab=x=>RULEDEF.find(r=>r[0]===x)[1];msg={err:`That would put "${lab(bad[0])}" above "${lab(bad[1])}". Change the other one first.`};render();return;}
   S.settings.rules=cleanRules(nx);logChange("Changed a health rule");save();rerender();return;}
 if(a==="set"){const k=el.dataset.k;if(["doneStates","cancelStates","testStates","blockedStates","pointLabels"].includes(k))S.settings[k]=el.value.slice(0,1000);else if(k==="dateOrder")S.settings[k]=el.value==="MDY"?"MDY":"DMY";else if(k==="commitBase"){S.settings[k]=el.value==="left"?"left":"dayone";MEMO=new WeakMap();}else if(!["focusHours","hoursPerPoint","sprintDays","staleDays","ceremonyHours","testShare"].includes(k))return;else{const v=parseFloat(el.value);if(!(v>=0)){msg={err:"Enter a number."};render();return;}
   if(k==="testShare"&&v>100){msg={err:"Enter a share from 0 to 100."};render();return;}
   if((k==="focusHours"||k==="hoursPerPoint"||k==="sprintDays"||k==="staleDays")&&v<=0){msg={err:"That value must be above zero."};render();return;}S.settings[k]=v;}logChange("Changed setting: "+k);save();rerender();}
 if(a==="ww"){const i=+el.dataset.i;const w=new Set(S.settings.workWeek);el.checked?w.add(i):w.delete(i);if(!w.size){msg={err:"Keep at least one working day."};render();return;}S.settings.workWeek=[...w].sort();logChange("Changed the working week");save();rerender();}
 if(a==="apprTrade"){const id=el.dataset.id,cur=(sp.approvals||{})[id];if(!cur||cur.status!=="approved")return;const v=el.value,s0=liveStories(sp).find(x=>x.id===id);if(v&&v!=="risk"&&!(s0&&swapCandidates(sp,s0).some(x=>x.id===v))&&!(cur.trade&&cur.trade.out===v))return;cur.trade=v==="risk"?{kind:"risk",out:""}:v?{kind:"swap",out:v}:null;logChange("Trade-off for "+id+": "+(cur.trade?tradeTxt(sp,cur):"cleared"));save();rerender();return;}
 if(a==="remWhy"||a==="remPo"||a==="remNote"){const id=el.dataset.id;if(!id||!okKey(id)||!(sp.changes||[]).some(c=>c.type==="removed"&&remKey(c)===id))return;sp.remWhy=sp.remWhy||{};const w=Object.assign({why:"",note:"",po:false},sp.remWhy[id]);
  if(a==="remWhy")w.why=Object.prototype.hasOwnProperty.call(REMWHY,el.value)?el.value:"";else if(a==="remPo")w.po=el.checked;else w.note=el.value.trim().slice(0,300);
  w.by=me();w.at=new Date().toISOString();sp.remWhy[id]=w;logChange((a==="remWhy"?"Reason recorded for taking out ":a==="remPo"?"PO told about taking out ":"Note on taking out ")+id.split("|")[0]);save();rerender();return;}
 if(a==="appr"||a==="apprNote"){sp.approvals=sp.approvals||{};const cur=sp.approvals[el.dataset.id]||{status:"",note:""};if(a==="appr"){cur.status=["approved","rejected"].includes(el.value)?el.value:"";if(cur.status!=="approved")cur.trade=null;cur.by=me();cur.at=new Date().toISOString();logChange(el.dataset.id+" marked "+APPR[cur.status].toLowerCase());}else{cur.note=el.value.trim();logChange("Approval note on "+el.dataset.id);}sp.approvals[el.dataset.id]=cur;save();rerender();}
 if(a==="map"){importDraft.map[el.dataset.k]=+el.value;if(el.dataset.k==="exportDate")importDraft.fileDate=fileDateOf(importDraft);if(el.dataset.k==="module")importDraft.moduleVal="";render();}
 if(a==="sprintVal"){importDraft.sprintVal=el.value;render();}
 if(a==="moduleVal"&&importDraft){importDraft.moduleVal=el.value.slice(0,120);render();}});
/* re-render after a field change without losing where keyboard focus moved to */
function fkey(el){if(!el||!el.dataset)return null;const d=el.dataset;return el.id?"#"+el.id:(d.act?`[data-act="${d.act}"]`+["id","f","d","k","i","p","s"].filter(x=>d[x]!=null).map(x=>`[data-${x}="${CSS.escape(d[x])}"]`).join(""):null);}
/* re-renders after a change and puts keyboard focus back where it was */
function rerender(){setTimeout(()=>{const k=fkey(document.activeElement);render();if(k){const n=document.querySelector(k);if(n)n.focus();}},0);}
document.addEventListener("input",e=>{if(e.target.id==="ss"||e.target.id==="sl")updEnd();
 if(e.target.id==="helpQ"){const q=norm(e.target.value);let n=0;document.querySelectorAll(".gl-item").forEach(x=>{const hit=!q||norm(x.textContent).includes(q);x.hidden=!hit;if(hit)n++;});const c=$("#helpN");if(c)c.textContent=n+" term"+(n===1?"":"s");}});
/* another tab saved: take its data so this tab doesn't later save an older copy over it */
function applyOther(next,at){if(!STORE.ready)return;const keep=S.active;
  /* another tab erased its data: while sharing, don't take an empty state that would then be written to everyone's file */
  if(SYNC.fh&&!next.teams.length&&S.teams.length){msg={err:"Another tab erased Headroom's data. This tab is sharing, so it kept the team's data; close the other tab."};render();return;}
  S=next;if(at)STORE.at=at;EXTC=null;if(allTeams().some(t=>t.id===keep))S.active=keep;render();}
/* another tab turned the lock on or off: start again so this tab follows it */
window.addEventListener("storage",e=>{if(e.key===KEY+".lock"&&e.oldValue!==e.newValue)location.reload();});
window.addEventListener("storage",e=>{if(e.key!==KEY||e.newValue==null)return;let next;try{next=wrap(JSON.parse(e.newValue));}catch(x){return;}applyOther(next,lsAt());});
if(BC)BC.onmessage=async e=>{const at=Number(e.data)||0;if(at<=STORE.at)return;try{const d=await kvGet("data");if(d&&typeof d.json==="string"&&(Number(d.at)||0)>STORE.at)applyOther(wrap(JSON.parse(d.json)),Number(d.at)||0);}catch(x){console.warn(x);}};
/* when the data only fits in the database, warn before closing while a save is still being written */
window.addEventListener("beforeunload",e=>{if(STORE.lsFull&&(STORE.writing||STORE.next)){e.preventDefault();e.returnValue="";}});

/* in Settings: where the data is and how safe it is from automatic clearing */
function storeTxt(){const mb=n=>n>=1073741824?Math.round(n/1073741824)+" GB":n>=1048576?(n/1048576).toFixed(1)+" MB":Math.max(1,Math.round(n/1024))+" KB";
 if(!window.indexedDB||!STORE.idbOk)return "Your data is kept in this browser's local storage, which holds about 5 MB."+(STORE.idbErr?" The browser's database isn't available here ("+esc(STORE.idbErr)+").":"");
 const parts=["Your data is kept in this browser's database"+(STORE.usage!=null?" ("+mb(STORE.usage)+" used"+(STORE.quota?" of "+mb(STORE.quota)+" available":"")+")":"")+"."];
 if(STORE.persist===true)parts.push("The browser has agreed not to clear it on its own.");else if(STORE.persist===false)parts.push("The browser may clear it if the disk gets full; keeping a file copy protects you.");
 if(STORE.idbErr)parts.push(`<span style="color:var(--bad)">The last save to the database failed (${esc(STORE.idbErr)}).</span>`);
 return parts.join(" ");}
/* start-up: take the newer of the two stored copies, move old localStorage extras into the database, then connect files */
async function bootStore(){if(!window.indexedDB){STORE.ready=true;upgradeCheck();render();initShare();initWatch();return;}
 await lockRestoreMeta();
 /* locked: drop any readable copy an older version left behind, and wait for the passphrase */
 if(locked()){try{localStorage.removeItem(KEY);}catch(e){}S=wrap(defaults());STORE.ready=false;render();const f=$("#lockPass");if(f)f.focus();return;}
 if(lockOn()){try{localStorage.removeItem(KEY);}catch(e){}try{await lockSweep();}catch(e){console.warn(e);}}
 const at0=lsAt();STORE.at=at0;
 try{const d=await kvGet("data");STORE.idbOk=true;
  /* localStorage says the data was saved but holds no copy, and the database has none either: stop rather than show an empty app */
  if(!STORE.ready&&at0&&!(d&&typeof d.json==="string"))throw new Error("your saved data wasn't found in the browser's database");
  if(d&&typeof d.json==="string"&&(!STORE.ready||(Number(d.at)||0)>Math.max(at0,STORE.at))){S=wrap(JSON.parse(d.json));STORE.at=Number(d.at)||0;S.teams.forEach(fixCurrent);if(S.teams.length>1&&on("multiTeam"))tab="lead";}
  else if(STORE.ready&&(S.teams.length||S.sprints.length)&&!(d&&(Number(d.at)||0)>=at0)){await kvSet("data",{json:JSON.stringify(S),at:at0||Date.now()});}
  for(const [ls,k] of [[KEY+".before-update","before"],[KEY+".base","base"]]){let v=null;try{v=localStorage.getItem(ls);}catch(e){}
   if(v!=null){await kvSet(k,k==="before"?JSON.parse(v):v);try{localStorage.removeItem(ls);}catch(e){}}}
  /* side copies never block opening the app: a damaged one is only reported when downloaded */
  try{BEFORE=(await kvGet("before"))||null;}catch(e){console.warn(e);BEFORE=null;}{const [ob,op]=await lockRaw("data-old");STORE.hasOld=!!(ob||op);}}
 catch(e){console.warn(e);STORE.idbErr=e&&e.message?e.message:String(e);STORE.idbOk=false;
  /* the data lives only in the database and couldn't be read: never fall through to an empty app that could save over it */
  if(!STORE.ready&&at0){$("#main").innerHTML=`<div class="card"><h2>Couldn't open your saved data</h2><p>${esc(STORE.idbErr)}. Nothing has been changed. Reload the page to try again. If it keeps happening, restore a backup or open your shared file instead.</p><div class="row"><button data-act="storeFresh" class="danger">Start with empty data instead</button></div></div>`;return;}}
 STORE.ready=true;upgradeCheck();render();initShare();
 initWatch().then(()=>{if(!S.teams.length&&EXT.length){const x=extTeams();if(x.length===1){S.active=x[0].id;tab="dash";}else tab="lead";render();}});
 try{if(navigator.storage){if(navigator.storage.persisted){STORE.persist=await navigator.storage.persisted();if(!STORE.persist&&S.teams.length&&navigator.storage.persist)STORE.persist=await navigator.storage.persist();}
  if(navigator.storage.estimate){const e=await navigator.storage.estimate();STORE.usage=e.usage;STORE.quota=e.quota;}if(tab==="settings")rerender();}}catch(e){console.warn(e);}}
S=load();S.teams.forEach(fixCurrent);if(S.teams.length>1&&on("multiTeam"))tab="lead";render();bootStore();
