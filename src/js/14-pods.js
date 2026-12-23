/* ---------- People across teams: who belongs where, and who gives time to other teams (PODs inside a team: 34-team-pods.js) ---------- */
/* A person is the same person in every team they appear in: linked copies (Also add) share a link, and otherwise
   the same name or alias counts. Their home team is the team where most of their time goes. Help shows two ways:
   planned (they're a member of another team with a % there) and actual (another team's stories carry their name). */
function podModel(){return memo("pods","m",()=>{
 const teams=liveTeams(),order=new Map(teams.map((T,i)=>[T.id,i])),seats=[];
 teams.forEach(T=>withTeam(T,()=>{(S.team||[]).forEach(m=>seats.push({T,m,pct:m.pct==null?100:m.pct,arch:!!m.archived}));}));
 /* one person = seats joined by link, or by the same name (an unlinked copy joins the linked group with that name) */
 const par=seats.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},join=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[b]=a;};
 const byLink=new Map(),byNm=new Map();
 seats.forEach((st,i)=>{const l=st.m.link;if(l){if(byLink.has(l))join(byLink.get(l),i);else byLink.set(l,i);}
  const n=norm(st.m.name);if(n){if(byNm.has(n))join(byNm.get(n),i);else byNm.set(n,i);}});
 const groups=new Map();seats.forEach((st,i)=>{const r=find(i);if(!groups.has(r))groups.set(r,[]);groups.get(r).push(st);});
 const people=[],seatKey=new Map();
 groups.forEach((g,r)=>{const act=g.filter(x=>!x.arch);g.forEach(x=>seatKey.set(x.T.id+"|"+x.m.id,"p"+r));if(!act.length)return;
  act.sort((a,b)=>b.pct-a.pct||((b.m.link===b.m.id)-(a.m.link===a.m.id))||(order.get(a.T.id)-order.get(b.T.id)));
  const h=act[0];people.push({key:"p"+r,name:h.m.name,role:h.m.role||"",company:h.m.company||"",seats:act,all:g,home:h.T});});
 const byKey=new Map(people.map(p=>[p.key,p]));
 /* names and aliases that point at one person only; ambiguous ones are skipped rather than guessed */
 const nameIx=new Map();seats.forEach(st=>{const k=seatKey.get(st.T.id+"|"+st.m.id);[st.m.name,...(st.m.aliases||[])].forEach(n=>{const x=norm(n);if(!x)return;const cur=nameIx.get(x);nameIx.set(x,cur===undefined||cur===k?k:null);});});
 const lookup=a=>{const x=nameIx.get(norm(a));if(x)return x;const y=nameIx.get(norm(niceName(a)));return y||null;};
 const help=[];teams.forEach(T=>withTeam(T,()=>{const cur=liveSprint();if(!cur)return;const sps=[cur,...history(cur,3)];
  sps.forEach(sp=>{const isCur=sp===cur;liveStories(sp).forEach(s=>{let k=null;
    if(s.pid){const m=(S.team||[]).find(x=>x.id===s.pid);if(m){if(m.archived)return;k=seatKey.get(T.id+"|"+m.id);}}
    if(!k&&!s.pid&&s.assignee)k=lookup(s.assignee);if(!k)return;const p=byKey.get(k);
    if(!p||p.home===T||p.all.some(x=>x.T===T&&x.arch))return; /* own team, or a former member of this team */
    help.push({p,to:T,sp,isCur,pts:s.points||0,done:doneBy(s,sp),planned:p.seats.some(x=>x.T===T)});});});}));
 return {teams,people,help};});}

/* per person and POD pair: planned share and hours this sprint, and work done for that POD */
function podLinks(){const M=podModel(),links=new Map();
 const get=(p,to)=>{const k=p.key+"|"+to.id;if(!links.has(k))links.set(k,{p,from:p.home,to,pct:0,hours:0,planned:false,doneNow:0,openNow:0,done3:0,open3:0,n:0});return links.get(k);};
 M.people.forEach(p=>p.seats.forEach(st=>{if(st.T===p.home)return;const L=get(p,st.T);L.planned=true;L.pct=st.pct;L.hours=withTeam(st.T,()=>{const sp=liveSprint();return sp&&sprintStatus(sp)==="active"?capHours(sp,st.m):0;});}));
 M.help.forEach(h=>{const L=get(h.p,h.to);L.n++;if(h.isCur){if(h.done)L.doneNow+=h.pts;else L.openNow+=h.pts;}else if(h.done)L.done3+=h.pts;else L.open3+=h.pts;});
 return [...links.values()];}
/* a name may show only if the viewer and every team involved allow names */
function podNamesOk(x){return S.settings.privacy.names&&x.p.seats.every(st=>withTeam(st.T,()=>S.settings.privacy.names))&&withTeam(x.to,()=>S.settings.privacy.names);}
/* the POD map: each POD a box with its people (names only where allowed, otherwise roles with counts),
   arrows for time given to another team: solid when planned (a % on that team), dashed when nobody planned it */
function podMap(M,L){const teams=M.teams,n=teams.length;if(n<2)return "";
 const W=960,bw=n<=4?200:170,cut=(x,k)=>x.length>k?x.slice(0,k-1)+"…":x,
  /* a name shows only when the viewer and every team the person sits in allow names */
  nmOk=p=>S.settings.privacy.names&&p.seats.every(st=>withTeam(st.T,()=>S.settings.privacy.names)),
  lines=T=>{const home=M.people.filter(p=>p.home===T),nm=home.length>0&&home.every(nmOk);
   /* a team split into PODs: one heading per POD with its people (names where allowed, else counts) */
   if(teamPods(T).length&&home.length){const G=podGroups(T,home),out=[];
    if(nm){G.forEach(g=>{if(out.length>=10)return;out.push(g.name+" ("+g.ppl.length+")");g.ppl.slice(0,3).forEach(p=>out.push("  "+cut(p.name,18)+(p.seats.length>1?" ↗":"")));if(g.ppl.length>3)out.push("  +"+(g.ppl.length-3)+" more");});
     return out.slice(0,11);}
    return podCountLines(G,home.length).slice(0,6);}
   if(nm){const out=home.slice(0,7).map(p=>cut(p.name,20)+(p.seats.length>1?" ↗":""));if(home.length>7)out.push("+"+(home.length-7)+" more");return out;}
   const r={};home.forEach(p=>{const k=p.role||"Team member";r[k]=(r[k]||0)+1;});const big=Object.entries(r).filter(([,c])=>c>=MINCO),small=sum(Object.entries(r).filter(([,c])=>c<MINCO),([,c])=>c);
   return (small&&small<MINCO&&big.length?[home.length+" people"]:big.map(([k,c])=>c+" "+cut(plural(c,k),18)).concat(small?[small+" in other roles"]:[])).slice(0,6);};
 const nodes=teams.map((T,i)=>{const ls=lines(T),bh=46+ls.length*17;return {T,ls,bh};});
 const bhMax=Math.max(...nodes.map(x=>x.bh));
 /* two to four PODs sit in a row; more go round a circle */
 let H;const row=n<=4,lift=d=>40+0.22*d;
 if(row){const gap=(W-n*bw)/(n+1);nodes.forEach((x,i)=>{x.cx=gap+bw/2+i*(bw+gap);});const arc=lift(nodes[n-1].cx-nodes[0].cx)+24;H=bhMax+2*arc;nodes.forEach(x=>x.cy=H/2);}
 else{const R=Math.min(330,110+n*30);H=2*R+bhMax+60;const rx=W/2-bw/2-12;nodes.forEach((x,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;x.cx=W/2+rx*Math.cos(a);x.cy=H/2+R*Math.sin(a);});}
 const at=new Map(nodes.map(x=>[x.T.id,x]));
 const pairs=new Map();L.forEach(x=>{const k=x.from.id+">"+x.to.id+(x.planned?"":"~");const a=pairs.get(k)||{from:x.from,to:x.to,ppl:new Set(),h:0,d:0,planned:x.planned};a.ppl.add(x.p.key);a.h+=x.hours;a.d+=x.doneNow+x.done3;pairs.set(k,a);});
 const maxW=Math.max(1,...[...pairs.values()].map(a=>a.h+a.d*4));
 /* where a line from the box centre towards (tx,ty) leaves the box */
 const edge=(x,tx,ty)=>{const dx=tx-x.cx,dy=ty-x.cy,sx=dx?(bw/2+6)/Math.abs(dx):Infinity,sy=dy?(x.bh/2+6)/Math.abs(dy):Infinity,s=Math.min(sx,sy);return [x.cx+dx*s,x.cy+dy*s];};
 let arrows="",labels="";const used={},spots=[];
 [...pairs.values()].forEach(a=>{const f=at.get(a.from.id),t=at.get(a.to.id);if(!f||!t)return;const both=pairs.has(a.to.id+">"+a.from.id)||pairs.has(a.to.id+">"+a.from.id+"~");const slot=(side,id)=>{const k=id+side;used[k]=(used[k]||0)+1;return used[k]-1;};
  let x1,y1,x2,y2,qx,qy;
  if(row){/* in a row: left to right arcs over the top, right to left under the bottom, so they never cross a box */
   const up=t.cx>f.cx,dist=Math.abs(t.cx-f.cx),k=up?-1:1,yf=f.cy+k*f.bh/2,yt=t.cy+k*t.bh/2;
   const sf=slot(up?"t":"b",f.T.id),st=slot(up?"t":"b",t.T.id),dir=up?1:-1;
   x1=f.cx+dir*(bw*0.12+sf*18);y1=yf;x2=t.cx-dir*(bw*0.12+st*18);y2=yt+k*4;qx=(x1+x2)/2;qy=(up?Math.min(yf,yt):Math.max(yf,yt))+k*2*(lift(dist)+sf*14);}
  else{/* round a circle: a curve bent to one side, so two-way help shows as two arrows */
   const mx=(f.cx+t.cx)/2,my=(f.cy+t.cy)/2,dx=t.cx-f.cx,dy=t.cy-f.cy,len=Math.hypot(dx,dy)||1,bend=both?70:40;qx=mx-dy/len*bend;qy=my+dx/len*bend;[x1,y1]=edge(f,qx,qy);[x2,y2]=edge(t,qx,qy);}
  const w=1.5+3.5*Math.min(1,(a.h+a.d*4)/maxW);
  const lab=a.ppl.size+" "+(a.ppl.size===1?"person":"people")+(a.h?" · "+fmt(Math.round(a.h))+" h":"")+(a.d?" · "+fmt(a.d)+" pts":"");
  arrows+=`<path d="M${x1.toFixed(1)},${y1.toFixed(1)} Q${qx.toFixed(1)},${qy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}" fill="none" stroke="${a.planned?"var(--accent)":"var(--muted)"}" stroke-width="${w.toFixed(1)}"${a.planned?"":` stroke-dasharray="6 5"`} marker-end="url(#pm-${a.planned?"p":"u"})"><title>${esc(a.from.name+" gives time to "+a.to.name+": "+lab+(a.planned?"":" (not planned)"))}</title></path>`;
  let lx=(x1+2*qx+x2)/4,ly=(y1+2*qy+y2)/4;const tw=lab.length*6.3+14;
  /* move a label clear of labels already placed and of the boxes */
  for(let g=0;g<12;g++){const hit=spots.some(o=>Math.abs(o[0]-lx)<(o[2]+tw)/2+4&&Math.abs(o[1]-ly)<24)||nodes.some(b=>Math.abs(b.cx-lx)<bw/2+tw/2&&Math.abs(b.cy-ly)<b.bh/2+12);if(!hit)break;ly+=(ly<H/2?-1:1)*14;}
  ly=Math.max(14,Math.min(H-14,ly));spots.push([lx,ly,tw]);
  labels+=`<g><rect x="${(lx-tw/2).toFixed(1)}" y="${(ly-11).toFixed(1)}" width="${tw.toFixed(1)}" height="22" rx="11" fill="var(--card)" stroke="var(--line)"/><text x="${lx.toFixed(1)}" y="${(ly+4).toFixed(1)}" text-anchor="middle" font-size="12" style="fill:var(--ink)">${esc(lab)}</text></g>`;});
 const boxes=nodes.map(x=>{const helps=L.some(l=>l.from===x.T),gets=L.some(l=>l.to===x.T),home=M.people.filter(p=>p.home===x.T).length;
  return `<g><rect x="${(x.cx-bw/2).toFixed(1)}" y="${(x.cy-x.bh/2).toFixed(1)}" width="${bw}" height="${x.bh}" rx="10" fill="var(--card)" stroke="${helps||gets?"var(--accent)":"var(--line)"}" stroke-width="1.5"/>
   <text x="${(x.cx-bw/2+14).toFixed(1)}" y="${(x.cy-x.bh/2+24).toFixed(1)}" font-size="14" font-weight="650" style="fill:var(--ink)">${esc(cut(x.T.name,20))}</text>
   <text x="${(x.cx+bw/2-14).toFixed(1)}" y="${(x.cy-x.bh/2+24).toFixed(1)}" font-size="12" text-anchor="end" style="fill:var(--muted)">${home}</text>
   ${x.ls.map((l,i)=>{const ind=l.startsWith("  "),hd=!ind&&teamPods(x.T).length&&x.ls.some(y=>y.startsWith("  "));return `<text x="${(x.cx-bw/2+(ind?26:14)).toFixed(1)}" y="${(x.cy-x.bh/2+46+i*17).toFixed(1)}" font-size="12"${hd?' font-weight="600"':""} style="fill:var(${hd?"--ink":"--muted"})">${esc(cut(l.trim(),bw>180?24:20))}</text>`;}).join("")}</g>`;}).join("");
 const flows=[...pairs.values()],sumTxt=n+" teams; "+(flows.length?flows.map(a=>a.from.name+" to "+a.to.name+": "+a.ppl.size+(a.ppl.size===1?" person":" people")+(a.planned?"":" (not planned)")).join("; "):"no team gives time to another");
 return `<div class="card"><h2>Team map</h2><p class="muted small-t" style="margin-top:0">Each box is a team, with its people${S.settings.privacy.names?" (↗ also works in another team)":" by role"}, grouped by POD where the team has PODs. Arrows show time given to another team: solid when it's planned as a % on that team, dashed when stories show help nobody planned. Thicker arrows carry more hours and points.</p>
  <div class="scroll"><svg class="podmap" viewBox="0 0 ${W} ${Math.round(H)}" role="img" aria-label="${esc(sumTxt)}" style="width:100%;min-width:640px;max-width:1100px;max-height:none;height:auto;display:block;margin:0 auto">
  <defs><marker id="pm-p" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--accent)"/></marker><marker id="pm-u" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)"/></marker></defs>
  ${arrows}${boxes}${labels}</svg></div>
  <div class="row small-t muted" style="gap:16px;margin-top:6px"><span><svg width="34" height="10" aria-hidden="true"><line x1="0" y1="5" x2="34" y2="5" stroke="var(--accent)" stroke-width="3"/></svg> planned</span><span><svg width="34" height="10" aria-hidden="true"><line x1="0" y1="5" x2="34" y2="5" stroke="var(--muted)" stroke-width="2" stroke-dasharray="6 5"/></svg> not planned</span></div></div>`;}
/* a person's POD in their home team */
function homePods(p){const st=p.seats.find(x=>x.T===p.home);return st?podsOf(st.m,p.home):[];}
/* home people grouped by POD (someone in two PODs shows in both), PODs in their set order, "No POD" last */
function podGroups(T,home){const G=teamPods(T).map(pd=>({name:pd.name,ppl:home.filter(p=>homePods(p).includes(pd))}));const none=home.filter(p=>!homePods(p).length);if(none.length)G.push({name:"No POD",ppl:none});return G.filter(g=>g.ppl.length);}
/* names hidden: a POD with fewer than MINCO people folds into "in smaller PODs", so one person can't be picked out */
function podCountLines(G,total){const big=G.filter(g=>g.ppl.length>=MINCO),small=sum(G.filter(g=>g.ppl.length<MINCO),g=>g.ppl.length);
 if(small&&small<MINCO&&big.length<1)return [total+" people"];if(small&&small<MINCO)return [total+" people in "+G.length+" PODs"];
 return big.map(g=>g.name+": "+g.ppl.length+" people").concat(small?[small+(G.some(g=>g.name==="No POD"&&g.ppl.length<MINCO)?(G.filter(g=>g.ppl.length<MINCO).length>1?" in small PODs or none":" in no POD"):" in smaller PODs")]:[]);}
function plural(n,w){return n===1?w:/s$/i.test(w)?w:w+"s";}

function viewPods(){const M=podModel(),L=podLinks(),teams=M.teams,ppl=M.people;
 if(teams.length<2)return `<div class="card"><h2>People across teams</h2><p class="muted" style="margin:0">Add a second team to see how people are spread across teams.</p></div>`;
 const helpers=new Set(L.map(x=>x.p.key)),unpl=L.filter(x=>!x.planned&&(x.doneNow||x.done3)),hrs=sum(L,x=>x.hours);
 const tile=(l,v,s)=>`<div class="metric"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
 let h=`<p class="muted small-t" style="margin-top:0">A person belongs to the team where most of their time goes (their home team). Time they give to other teams shows here, planned (their % on another team) and actual (another team's stories with their name). To change who's in a team, use Move or Also add on Team and leave. PODs inside a team are set up there too.</p>
 <div class="grid metrics">${tile("Teams",teams.length,"in this view")}${tile("People",ppl.length,(ppl.length-helpers.size)+" work in one team only")}${tile("Help other teams",helpers.size,helpers.size===1?"person this sprint or recently":"people this sprint or recently")}${tile("Hours given",fmt(Math.round(hrs)),"planned for other teams this sprint")}${tile("Help nobody planned",unpl.length,unpl.length?"done for another team without a split":"none found")}</div>`;
 h+=podMap(M,L);
 /* POD cards */
 h+=`<h2 style="margin:18px 0 8px">How the teams are made up</h2><div class="grid teams">${teams.map(T=>{const home=ppl.filter(p=>p.home===T),roles={};home.forEach(p=>{const r=p.role||"Team member";roles[r]=(roles[r]||0)+1;});
  /* names hidden: a role with fewer than MINCO people folds into "other roles" */
  if(!S.settings.privacy.names){let o=0;Object.keys(roles).forEach(k=>{if(roles[k]<MINCO){o+=roles[k];delete roles[k];}});if(o&&o<MINCO&&Object.keys(roles).length){Object.keys(roles).forEach(k=>delete roles[k]);roles["Team member"]=home.length;}else if(o)roles["in other role"]=o;}
  const out=L.filter(x=>x.from===T),inn=L.filter(x=>x.to===T),agg=(arr,side)=>{const g=new Map();arr.forEach(x=>{const o=side==="to"?x.to:x.from;const a=g.get(o.id)||{T:o,n:new Set(),h:0,d:0};a.n.add(x.p.key);a.h+=x.hours;a.d+=x.doneNow+x.done3;g.set(o.id,a);});return [...g.values()];};
  const line=(a,verb)=>`<li><b>${esc(a.T.name)}</b>: ${a.n.size} ${a.n.size===1?"person":"people"}${a.h?", "+fmt(Math.round(a.h))+" h planned":""}${a.d?", "+fmt(a.d)+" pts done":""}</li>`;
  return `<div class="card pod"><h3>${esc(T.name)}</h3><p class="small-t muted" style="margin:0 0 6px">${home.length} ${home.length===1?"person":"people"} at home${T.noCap?" · capacity planning off":withTeam(T,()=>{const sp=liveSprint();return sp?" · "+fmt(Math.round(sum(activeTeam(),m=>capHours(sp,m))))+" focus hours this sprint":"";})}</p>
   <div class="row" style="gap:4px;margin-bottom:6px">${Object.entries(roles).map(([r,n])=>`<span class="chip" style="margin:0">${n} ${esc(plural(n,r))}</span>`).join("")}</div>
   ${teamPods(T).length&&home.length?`<p class="small-t" style="margin:4px 0"><b>PODs:</b> ${esc((S.settings.privacy.names?podGroups(T,home).map(g=>g.name+" "+g.ppl.length):podCountLines(podGroups(T,home),home.length)).join(" · "))}</p>`:""}
   ${out.length?`<p class="small-t" style="margin:6px 0 2px"><b>Gives time to</b></p><ul class="podl">${agg(out,"to").map(a=>line(a)).join("")}</ul>`:""}
   ${inn.length?`<p class="small-t" style="margin:6px 0 2px"><b>Gets help from</b></p><ul class="podl">${agg(inn,"from").map(a=>line(a)).join("")}</ul>`:""}
   ${!out.length&&!inn.length?`<p class="muted small-t" style="margin:6px 0 0">Works on its own.</p>`:""}</div>`;}).join("")}</div>`;
 /* who gives to whom */
 if(L.length){const from=[...new Set(L.map(x=>x.from))],to=[...new Set(L.map(x=>x.to))];
  h+=`<div class="card"><h2>Who gives time to whom</h2><div class="scroll"><table class="matrix"><thead><tr><th>Home team ↓ · helps →</th>${to.map(t=>`<th>${esc(t.name)}</th>`).join("")}</tr></thead><tbody>${from.map(f=>`<tr><th>${esc(f.name)}</th>${to.map(t=>{const c=L.filter(x=>x.from===f&&x.to===t);if(!c.length)return `<td><span class="muted">–</span></td>`;const n=new Set(c.map(x=>x.p.key)).size,hh=sum(c,x=>x.hours),d=sum(c,x=>x.doneNow+x.done3);return `<td><span class="chip c-acc" style="margin:0">${n} ${n===1?"person":"people"}</span><div class="small-t">${c.some(x=>x.planned)?fmt(Math.round(hh))+" h planned":"not planned"}${d?" · "+fmt(d)+" pts done":""}</div></td>`;}).join("")}</tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">Planned hours are this sprint's capacity on the other team. Points done cover the current sprint and the 3 before it.</p></div>`;}
 /* recognition: names only where everyone involved allows them; otherwise counts per POD pair, with roles only for groups of MINCO or more */
 if(L.length){const rows=L.slice().sort((a,b)=>(b.doneNow+b.done3+b.hours)-(a.doneNow+a.done3+a.hours)),named=rows.filter(podNamesOk),anon=rows.filter(x=>!podNamesOk(x));
  h+=`<div class="card"><h2>Helping other teams</h2>`;
  if(named.length)h+=`<div class="scroll"><table><thead><tr><th>Person</th><th>Home team</th><th>Helps</th><th>Planned this sprint</th><th>Done for them</th><th></th></tr></thead><tbody>${named.map(x=>`<tr><td><b>${esc(x.p.name)}</b>${x.p.role?`<div class="muted small-t">${esc(x.p.role)}</div>`:""}</td><td>${esc(x.from.name)}</td><td>${esc(x.to.name)}</td><td>${x.planned?x.pct+"% · "+fmt(Math.round(x.hours))+" h":`<span class="muted">not planned</span>`}</td><td>${x.doneNow?fmt(x.doneNow)+" pts this sprint":""}${x.doneNow&&x.done3?"<br>":""}${x.done3?fmt(x.done3)+" pts in the 3 before":""}${!x.doneNow&&!x.done3?(x.openNow||x.open3?fmt(x.openNow+x.open3)+" pts in progress":`<span class="muted">nothing yet</span>`):""}</td><td>${!x.planned&&(x.doneNow||x.done3)?'<span class="chip c-acc" style="margin:0">Unplanned help</span>':""}</td></tr>`).join("")}</tbody></table></div>`;
  if(anon.length){const g=new Map();anon.forEach(x=>{const k=x.from.id+"|"+x.to.id;const a=g.get(k)||{from:x.from,to:x.to,ppl:new Set(),roles:{},h:0,d:0,u:0};a.ppl.add(x.p.key);const r=x.p.role||"Team member";a.roles[r]=(a.roles[r]||new Set()).add(x.p.key);a.h+=x.hours;a.d+=x.doneNow+x.done3;if(!x.planned&&(x.doneNow||x.done3))a.u++;g.set(k,a);});
   h+=`<ul class="podl">${[...g.values()].map(a=>{const n=a.ppl.size,rs=Object.entries(a.roles),byRole=n>=MINCO&&rs.every(([,v])=>v.size>=MINCO);
    const who=byRole?rs.map(([r,v])=>v.size+" "+esc(plural(v.size,r.toLowerCase()))).join(" and "):n+" "+plural(n,"person").replace("persons","people");
    return `<li>${who} from <b>${esc(a.from.name)}</b> ${a.h?"gave "+fmt(Math.round(a.h))+" h to":"helped"} <b>${esc(a.to.name)}</b>${a.d?", "+fmt(a.d)+" pts done":""}${a.u&&n>=MINCO?" ("+a.u+" without a planned split)":""}.</li>`;}).join("")}</ul>
   <p class="muted small-t" style="margin-bottom:0">${named.length?"Some teams keep names to themselves, so their help shows as counts.":"Names are hidden, so this shows counts, and roles only for groups of "+MINCO+" or more. Turn names on in Settings → What leadership sees to thank people by name."}</p>`;}
  const gap=L.filter(x=>x.planned&&!x.n);
  h+=`${unpl.length?`<p class="small-t" style="margin:10px 0 0"><b>Help nobody planned:</b> ${unpl.length} ${unpl.length===1?"case":"cases"} where another team's finished stories carry someone's name but they have no % there. Worth thanking, and worth adding to the plan if it continues.</p>`:""}${gap.length?`<p class="small-t muted" style="margin:6px 0 0">${gap.length} planned ${gap.length===1?"split shows":"splits show"} no stories yet in the other team.</p>`:""}</div>`;}
 else h+=`<div class="card"><h2>Helping other teams</h2><p class="muted" style="margin:0">Nobody gives time to another team yet. Use Also add on Team and leave to put someone in a second team with a % split.</p></div>`;
 return h;}
