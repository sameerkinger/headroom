/* ---------- Capacity outlook: the next one to three months ---------- */
/* Planned leave sits on the person, not the sprint, so it already counts in any sprint that covers it. The outlook
   shows the sprints that exist and sketches the ones that don't yet (same length, back to back), plus each calendar
   month, so leave entered today shows its effect weeks ahead. Sprints created later pick up the same leave and
   holidays by themselves. Nothing extra is stored apart from the chosen horizon, in this browser. */
function outlookMonths(){try{const v=Number(localStorage.getItem(KEY+".outlook"));return [1,2,3].includes(v)?v:2;}catch(e){return 2;}}
function nextWorkDay(d){const hol=holidayMap(),ww=S.settings.workWeek;let x=addDays(d,1),g=0;while((!ww.includes(parseIso(x).getDay())||hol[x])&&g++<60)x=addDays(x,1);return x;}
/* the existing sprints that overlap the window, then sketched ones after the last of them */
function outlookSprints(from,to){const all=sortedSprints(),out=all.filter(x=>x.end>=from&&x.start<=to).map(x=>({sp:x,real:true}));
 const last=all[all.length-1],len=Math.max(1,Math.round(S.settings.sprintDays||10)),pct=last&&last.pct?Object.assign({},last.pct):{};
 let start=last?nextWorkDay(last.end):from,n=0;if(start<from)start=nextWorkDay(addDays(from,-1));
 while(start<=to&&n<30){const end=endFromLength(start,len);n++;out.push({sp:{id:"ol"+n,name:"Next sprint "+n,start,end,att:{},events:[],stories:[],pct},real:false});start=nextWorkDay(end);}
 return out;}
/* capacity of the days a..b of one sprint (real or sketched), using that sprint's own leave marks, events and %.
   Taken as capacity from a minus capacity from the day after b, so Scrum event hours are shared out the same way
   the sprint shares them. */
function sliceCap(sp,a,b){if(a<sp.start)a=sp.start;if(b>sp.end)b=sp.end;const team=activeTeam(),z={pts:0,hrs:0,off:0,wd:0,per:team.map(m=>({m,pts:0,off:0}))};if(a>b)return z;
 const nb=addDays(b,1),hp=pointsPerHour(),offOf=m=>sum(personDays(sp,m).filter(d=>d>=a&&d<=b),d=>{const c=code(sp,m.id,d);return c==="P"?1:c==="HD"?0.5:0;});
 z.per=team.map(m=>{const h=Math.max(0,capHours(sp,m,a)-(b<sp.end?capHours(sp,m,nb):0));return {m,hrs:h,pts:h*hp,off:offOf(m)};});
 z.hrs=sum(z.per,x=>x.hrs);z.pts=sum(z.per,x=>x.pts);z.off=sum(z.per,x=>x.off);z.wd=workingDays(sp).filter(d=>d>=a&&d<=b).length;return z;}
function addCap(A,B){return {pts:A.pts+B.pts,hrs:A.hrs+B.hrs,off:A.off+B.off,wd:A.wd+B.wd,per:A.per.map((x,i)=>({m:x.m,pts:x.pts+B.per[i].pts,off:x.off+B.per[i].off}))};}
function viewOutlook(){const T=activeT();if(!T||noCap()||!activeTeam().length)return "";
 const N=outlookMonths(),from=today(),f0=parseIso(from),last=new Date(f0.getFullYear(),f0.getMonth()+N+1,0).getDate(),to=iso(new Date(f0.getFullYear(),f0.getMonth()+N,Math.min(f0.getDate(),last))),v=velocity();
 /* a running sprint counts from today */
 const rows=outlookSprints(from,to).map(x=>({...x,rest:x.sp.start<from,c:sliceCap(x.sp,x.sp.start<from?from:x.sp.start,x.sp.end)}));
 /* calendar months, from today to the end of the window */
 const months=[];{let d=from,g=0;while(d<=to&&g++<6){const p=parseIso(d),end=iso(new Date(p.getFullYear(),p.getMonth()+1,0));months.push({name:p.toLocaleDateString([],{month:"long",year:"numeric"}),part:end>to?"to "+niceDate(to):"",a:d,b:end>to?to:end});d=addDays(end,1);}}
 /* each month adds up the slices of the sprints that cover it */
 months.forEach(M=>{M.c=rows.reduce((acc,r)=>addCap(acc,sliceCap(r.sp,M.a,M.b)),sliceCap({start:"9",end:"0"},"9","0"));});
 const days=n=>fmt(n)+(n===1?" day":" days");
 let h=`<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Capacity outlook</h2>
  <label>Look ahead <select data-act="outlook">${[1,2,3].map(n=>`<option value="${n}" ${n===N?"selected":""}>${n} month${n>1?"s":""}</option>`).join("")}</select></label></div>
  <p class="muted small-t">From planned leave, holidays and each person's % on the team. Leave you add under Planned leave shows here straight away, and counts in each sprint once it's created. A running sprint counts from today. Months add up the sprints that cover them, with each sprint's own leave marks. Sprints marked <i>not created yet</i> are sketched at ${fmt(S.settings.sprintDays)} working days, back to back.</p>
  <div class="scroll"><table><thead><tr><th>Sprint</th><th>Dates</th><th>Working days</th><th>Days off</th><th>Focus hours</th><th>Capacity</th>${v?"<th>Against velocity</th>":""}</tr></thead><tbody>
  ${rows.map(r=>`<tr><td>${esc(r.sp.name)}${r.real?"":' <span class="chip" style="margin:0">not created yet</span>'}${r.rest?' <span class="muted small-t">rest of sprint</span>':""}</td><td>${niceDate(r.sp.start)} – ${niceDate(r.sp.end)}</td><td>${r.c.wd}</td><td>${days(r.c.off)}</td><td>${fmt(Math.round(r.c.hrs))} h</td><td><b>${fmt(r.c.pts)} pts</b></td>${v?(()=>{const all=r.rest?Math.max(1,workingDays(r.sp).length):0,va=r.rest?v.avg*Math.min(1,r.c.wd/all):v.avg,d=Math.round(r.c.pts-va);return `<td>${r.c.pts+0.5<va?`<span style="color:var(--warn)">${fmt(d)} pts</span>`:`+${fmt(d)} pts`}</td>`;})():""}</tr>`).join("")}
  </tbody></table></div>
  <h3>By month</h3><div class="scroll"><table><thead><tr><th>Month</th><th>Working days</th><th>Days off</th><th>Focus hours</th><th>Capacity</th></tr></thead><tbody>
  ${months.map(M=>`<tr><td>${esc(M.name)}${M.a>from?"":' <span class="muted small-t">from today</span>'}${M.part?` <span class="muted small-t">${esc(M.part)}</span>`:""}</td><td>${M.c.wd}</td><td>${days(M.c.off)}</td><td>${fmt(Math.round(M.c.hrs))} h</td><td><b>${fmt(M.c.pts)} pts</b></td></tr>`).join("")}</tbody></table></div>
  <h3>By person</h3><div class="scroll"><table><thead><tr><th>Person</th>${rows.map(r=>`<th>${esc(r.sp.name)}</th>`).join("")}</tr></thead><tbody>
  ${activeTeam().map((m,i)=>`<tr><td>${esc(m.name)}</td>${rows.map(r=>{const p=r.c.per[i];return `<td>${fmt(p.pts)} pts${p.off?`<div class="small-t" style="color:var(--warn)">${days(p.off)} off</div>`:""}</td>`;}).join("")}</tr>`).join("")}</tbody></table></div>
  ${v?`<p class="muted small-t" style="margin-bottom:0">Against velocity compares each sprint's capacity with the team's average of ${fmt(Math.round(v.avg))} pts done per sprint. For the sprint that is running, it compares the days left with the same share of that average. A shortfall is a sprint to plan lighter.</p>`:""}</div>`;
 return h;}
