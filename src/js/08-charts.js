/* ---------- charts ---------- */
/* a round top for an axis, so the ticks read 0, 40, 80 rather than 0, 38.5, 77 */
function niceMax(m){if(!(m>0))return 1;const p=Math.pow(10,Math.floor(Math.log10(m))),f=m/p;return ([1,1.2,1.6,2,3,4,5,6,8,10].find(x=>f<=x+1e-9)||10)*p;}
function lineChart(series,labels,opts){const W=560,H=220,L=36,R=12,T=12,B=28;const maxY=niceMax(Math.max(opts.max||1,...series.flatMap(s=>s.pts.filter(v=>v!=null))));
 const n=labels.length,x=i=>L+(n<=1?0:i*(W-L-R)/(n-1)),y=v=>T+(H-T-B)*(1-v/maxY);
 let g=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(opts.label)}">`;
 [0,.5,1].forEach(f=>{const v=maxY*f;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`;});
 const step=Math.ceil(n/8);labels.forEach((l,i)=>{if((i%step===0&&(n-1-i>=step||i===n-1))||i===n-1)g+=`<text x="${x(i)}" y="${H-8}" text-anchor="${i===n-1&&n>1?"end":i===0?"start":"middle"}">${esc(l)}</text>`;});
 if(opts.todayIdx!=null&&opts.todayIdx>=0)g+=`<line x1="${x(opts.todayIdx)}" x2="${x(opts.todayIdx)}" y1="${T}" y2="${H-B}" stroke="var(--muted)" stroke-dasharray="2 3"/>`;
 series.forEach(s=>{let d="";s.pts.forEach((v,i)=>{if(v==null)return;d+=(d?"L":"M")+x(i)+","+y(v);});
  g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.dash?1.5:2.5}" ${s.dash?'stroke-dasharray="5 4"':""}/>`;
  const li=s.pts.map((v,i)=>v==null?-1:i).filter(i=>i>=0).pop();if(li!=null&&!s.dash)g+=`<circle cx="${x(li)}" cy="${y(s.pts[li])}" r="3.5" fill="${s.color}"/>`;});
 g+="</svg>";g+=`<div class="legend">${series.map(s=>`<span style="--c:${s.color}">${esc(s.name)}</span>`).join("")}</div>`;return g;}
/* grouped bar chart as inline SVG; labels and names are escaped */
function barChart(groups,labels,opts){const W=560,H=220,L=36,R=12,T=12,B=28;const maxY=niceMax(Math.max(opts.max||1,...groups.flatMap(g=>g.vals)));const n=labels.length,bw=(W-L-R)/Math.max(n,1),k=groups.length;
 const y=v=>T+(H-T-B)*(1-v/maxY);let g=`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(opts.label)}">`;
 [0,.5,1].forEach(f=>{const v=maxY*f;g+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L-6}" y="${y(v)+4}" text-anchor="end">${fmt(v)}</text>`;});
 labels.forEach((l,i)=>{groups.forEach((gr,j)=>{const w=bw*0.7/k,x0=L+i*bw+bw*0.15+j*w,v=gr.vals[i]||0;g+=`<rect x="${x0}" y="${y(v)}" width="${w-2}" height="${H-B-y(v)}" fill="${gr.color}" rx="2"><title>${esc(gr.name+": "+fmt(v))}</title></rect>`;});
  g+=`<text x="${L+i*bw+bw/2}" y="${H-8}" text-anchor="middle">${esc(l)}</text>`;});
 g+="</svg>";g+=`<div class="legend">${groups.map(s=>`<span style="--c:${s.color}">${esc(s.name)}</span>`).join("")}</div>`;return g;}
/* burndown and burn-up series by working day, from when stories joined and were done */
function sprintSeries(sp){const days=workingDays(sp);if(!days.length)return null;const live=liveStories(sp),t=today(),c=committedPts(sp),gone=dayOneBase()?takenOut(sp):[];
 const lastIdx=days.filter(d=>d<=t).length-1;
 const scope=[],remaining=[],done=[],ideal=[];
 days.forEach((d,i)=>{ideal.push(days.length>1?c*(1-i/(days.length-1)):0);if(i>lastIdx){scope.push(null);remaining.push(null);done.push(null);return;}
  const sc=sum(live.filter(s=>addedFrom(sp,s)<=d),s=>s.points)+sum(gone.filter(x=>!x.date||d<x.date),x=>x.points);const dn=sum(live.filter(s=>stState(s)==="done"&&(doneDate(s)||"9")<=d),s=>s.points);
  scope.push(sc);done.push(dn);remaining.push(Math.max(0,sc-dn));});
 return {days,labels:days.map(d=>niceDate(d)),scope,remaining,done,ideal,todayIdx:lastIdx<days.length-1?lastIdx:null};}

