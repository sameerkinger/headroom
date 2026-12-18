/* ---------- Stories by state: draft, ready, in progress, in test, awaiting release, done ---------- */
/* The export's own State values, counted as they are (stories and points), in workflow order. Nothing is stored. */
function stateRank(label){const n=norm(label),has=k=>listSet(S.settings[k]||"").has(n);
 /* checked in this order: the most specific wording first */
 const R=[[/closed incomplete|closed skipped|cancel|abandon|reject|won.t (do|fix)|duplicate|withdrawn/,7],[/not done|reopen/,2],
  [/released|deployed|in prod|\blive\b/,6],[/(dev|development|build|code) (complete|done)/,3],[/(test|testing|qa|uat) (complete|done|passed)/,5],
  [/done|complete|closed|resolved|accepted|deliver/,6],[/release|deploy|for prod|staged/,5]];
 for(const [rx,r] of R)if(rx.test(n))return r;
 if(has("testStates"))return 4;if(has("blockedStates"))return 2.5;
 const R2=[[/\btest|\bqa\b|verif|\buat\b/,4],[/review|\bpr\b/,3],[/block|hold|impeded|awaiting|waiting/,2.5],[/^ready|groom|refined|approved|\bplanned|scheduled/,1],
  [/progress|\bwip\b|doing|develop|\bactive\b|\bwork/,2],[/draft|\bnew\b|backlog|\bopen\b|not started|to ?do|pending|evaluat|triage/,0]];
 for(const [rx,r] of R2)if(rx.test(n))return r;return 3.5;}
function stateKey(st){return norm(String(st||"").trim()||"(no state)");}
/* rows: one per State value. Run inside the team's own context, so done and cancelled follow that team's settings */
function stateRows(stories){const M=new Map();(stories||[]).forEach(s=>{const lab=String(s.state||"").trim()||"(no state)",k=stateKey(lab),cat=stState(s);
  const o=M.get(k)||{label:lab,n:0,pts:0,cat,rank:cat==="done"?6:cat==="cancel"?7:stateRank(lab)};o.n++;o.pts+=s.points||0;M.set(k,o);});
 return [...M.values()].sort((a,b)=>a.rank-b.rank||b.pts-a.pts);}
/* rows from several teams merged by State value; a state the teams treat differently is shown as open */
function mergeStateRows(lists){const M=new Map();lists.forEach(rows=>rows.forEach(x=>{const k=stateKey(x.label);const o=M.get(k);
  if(!o)M.set(k,Object.assign({},x));else{o.n+=x.n;o.pts+=x.pts;if(o.cat!==x.cat){o.cat="open";o.rank=stateRank(o.label);}}}));
 return [...M.values()].sort((a,b)=>a.rank-b.rank||b.pts-a.pts);}
function stateFill(r){if(r.cat==="done")return "var(--ok-fill)";if(r.cat==="cancel")return "var(--muted)";const k=r.rank;
 return k<1?"var(--muted)":k<2?"var(--sec)":k<2.5?"var(--pri)":k<3?"var(--bad-fill)":k<5?"var(--warn)":"var(--ok)";}
/* a stacked bar of points by state; cancelled stories are left out, as in the share column. Text is in the table next to it */
function stateBar(rows){const live=rows.filter(r=>r.cat!=="cancel"&&r.pts>0),tot=sum(live,r=>r.pts)||1;
 return `<div role="img" aria-label="Points by state: ${esc(live.map(r=>r.label+" "+fmt(r.pts)).join(", "))}" style="display:flex;height:14px;border-radius:4px;overflow:hidden;background:var(--hol);margin:4px 0 10px">${live.map(r=>`<span title="${esc(r.label)}: ${fmt(r.pts)} pts" style="width:${(r.pts/tot*100).toFixed(2)}%;background:${stateFill(r)};border-right:1px solid var(--card,#fff)"></span>`).join("")}</div>`;}
/* the By state card on a team's Dashboard */
function viewStateCard(sp){const all=(sp&&sp.stories)||[];if(!all.length)return "";const rows=stateRows(all),tot=sum(rows.filter(r=>r.cat!=="cancel"),r=>r.pts)||1;
 return `<div class="card"><h2>By state</h2>${stateBar(rows)}<div class="scroll"><table><thead><tr><th scope="col">State</th><th scope="col">Stories</th><th scope="col">Points</th><th scope="col">Share of points</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><td><span aria-hidden="true" style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${stateFill(r)};margin-right:6px"></span>${esc(r.label)}${r.cat==="done"?' <span class="muted small-t">counts as done</span>':r.cat==="cancel"?' <span class="muted small-t">left out</span>':""}</td><td>${r.n}</td><td>${fmt(r.pts)}</td><td>${r.cat==="cancel"?"–":Math.round(r.pts/tot*100)+"%"}</td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">States as they come in the export, in workflow order. Which ones count as done or cancelled is set under Settings → States.</p></div>`;}
/* All teams: one row per state, a column per team */
function viewStatesCombined(W){const per=W.map(r=>({T:r.T,rows:withTeam(r.T,()=>stateRows(r.sp.stories||[]))}));
 const rows=mergeStateRows(per.map(p=>p.rows));if(!rows.length)return "";const by=(p,r)=>p.rows.find(x=>stateKey(x.label)===stateKey(r.label));
 return `<div class="card"><h2>By state, all teams</h2>${stateBar(rows)}<div class="scroll"><table><thead><tr><th scope="col">State</th>${per.map(p=>`<th scope="col">${esc(p.T.name)}</th>`).join("")}<th scope="col">All teams</th></tr></thead><tbody>
  ${rows.map(r=>`<tr><th scope="row" style="text-align:left;font-weight:400"><span aria-hidden="true" style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${stateFill(r)};margin-right:6px"></span>${esc(r.label)}</th>${per.map(p=>{const x=by(p,r);return `<td>${x?`${x.n} <span class="muted small-t">· ${fmt(x.pts)} pts</span>`:"–"}</td>`;}).join("")}<td><b>${r.n}</b> <span class="muted small-t">· ${fmt(r.pts)} pts</span></td></tr>`).join("")}</tbody></table></div>
  <p class="muted small-t" style="margin-bottom:0">Stories · points in each team's current sprint, by the State value in the export.</p></div>`;}
