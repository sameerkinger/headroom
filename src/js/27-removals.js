/* ---------- Stories taken out mid-sprint ---------- */
/* The export can't say who took a story out, so Headroom records the decision instead: why, and whether the Product Owner was told.
   What happened next is read from later pastes: back in this sprint, moved to a later sprint, or not seen since. */
function remKey(c){return c.id+"|"+c.date;}
function remWhy(sp,c){return (sp.remWhy||{})[remKey(c)]||{why:"",note:"",po:false};}
/* where a removed story is now */
function remCancelled(sp,c){return (sp.stories||[]).some(s=>s.id===c.id&&stState(s)==="cancel");}
function remFate(sp,c){if(remCancelled(sp,c))return {k:"cancel",txt:"cancelled, still in the export"};if((sp.changes||[]).some(x=>x!==c&&x.type==="removed"&&x.id===c.id&&x.date>c.date))return {k:"again",txt:"came back, then taken out again"};
 if(liveStories(sp).some(s=>s.id===c.id))return {k:"back",txt:"back in this sprint"};
 const later=sortedSprints().find(x=>x!==sp&&x.start>=sp.start&&(x.stories||[]).some(s=>s.id===c.id&&stState(s)!=="cancel"));
 return later?{k:"moved",txt:"moved to "+later.name,sp:later}:{k:"gone",txt:"not in any sprint since"};}
/* removals still out of the sprint with no reason recorded */
function remUnexplained(sp){return ((sp&&sp.changes)||[]).filter(c=>{if(c.type!=="removed"||remWhy(sp,c).why)return false;const k=remFate(sp,c).k;return k!=="back"&&k!=="cancel";});}
/* removals marked "Other" with no note saying what it was */
function remNeedsNote(sp){return ((sp&&sp.changes)||[]).filter(c=>{if(c.type!=="removed")return false;const w=remWhy(sp,c);const k=remFate(sp,c).k;return w.why==="other"&&!w.note&&k!=="back"&&k!=="cancel";});}
function viewRemovals(sp,x){if(!x.rem.length)return "";const R=ro(),un=remUnexplained(sp).length;
 let h=`<h3>Taken out or cancelled mid-sprint ${un?`<span class="chip c-warn">${un} without a reason</span>`:""}</h3><p class="muted small-t">The export doesn't say who took a story out, so record the decision here: why, and whether the Product Owner was told. If the story comes back, in this sprint or a later one, this list shows it.</p>
  <div class="scroll"><table><thead><tr><th>Story</th><th>Pts</th><th>Out since</th><th>Now</th><th>Why</th><th>PO told</th><th>Note</th></tr></thead><tbody>`;
 x.rem.forEach(c=>{const w=remWhy(sp,c),f=remFate(sp,c),key=remKey(c);
  h+=`<tr><td><b>${esc(c.id)}</b> ${esc(c.title)}</td><td>${fmt(c.points)}</td><td>${niceDate(c.date)}</td><td class="small-t">${f.k==="back"?`<span class="chip c-ok" style="margin:0">Back</span> `:""}${esc(f.txt)}</td>
   <td>${f.k==="cancel"&&!w.why?"Cancelled":R?esc(REMWHY[w.why]||"–"):`<select aria-label="Why ${esc(c.id)} was taken out" data-act="remWhy" data-id="${esc(key)}"><option value="">Not recorded</option>${Object.entries(REMWHY).map(([k,l])=>`<option value="${k}" ${w.why===k?"selected":""}>${esc(l)}</option>`).join("")}</select>`}</td>
   <td>${R?(w.po?"Yes":"–"):`<input type="checkbox" aria-label="Product Owner told about ${esc(c.id)}" data-act="remPo" data-id="${esc(key)}" ${w.po?"checked":""}>`}</td>
   <td>${R?esc(w.note||""):`<input aria-label="Note on taking out ${esc(c.id)}" data-act="remNote" data-id="${esc(key)}" value="${esc(w.note||"")}" placeholder="${w.why==="other"?"What happened (needed for Other)":"Agreed with whom"}" style="width:160px">`}${w.by?`<div class="muted small-t">${esc(w.by)}</div>`:""}</td></tr>`;});
 return h+`</tbody></table></div>`;}
