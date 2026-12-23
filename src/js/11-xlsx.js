/* ---------- Excel export: a one-way snapshot, never read back ----------
   A real .xlsx built here with no library: a zip (stored, not compressed) of a few small XML files.
   It follows the privacy settings: with names hidden there are no names, people are grouped by role
   (groups under MINCO fold together) and story titles go through hideNames. Stand-ups appear as counts only. */
const CRCT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/* a zip with every file stored as is; names are UTF-8 */
function zipStore(files) {
  const enc = new TextEncoder(), parts = [], cent = []; let off = 0;
  const d = new Date(), dosT = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dosD = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  files.forEach(f => {
    const name = enc.encode(f.name), data = typeof f.data === "string" ? enc.encode(f.data) : f.data, crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint16(10, dosT, true); h.setUint16(12, dosD, true);
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), name, data);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true); c.setUint16(12, dosT, true); c.setUint16(14, dosD, true);
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
    cent.push(new Uint8Array(c.buffer), name);
    off += 30 + name.length + data.length;
  });
  const cSize = cent.reduce((n, p) => n + p.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cSize, true); e.setUint32(16, off, true);
  const all = parts.concat(cent, [new Uint8Array(e.buffer)]), out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let p = 0;
  all.forEach(a => { out.set(a, p); p += a.length; }); return out;
}
/* text safe for XML: escaped, with characters XML can't hold removed */
const xx = v => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "").replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "$1").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const colName = i => { let s = ""; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
/* styles: 0 plain, 1 bold, 2 percent, 3 one decimal */
const XS = { b: 1, pct: 2, dec: 3 };
/* one worksheet: rows of cells; a cell is text, a number, null, or {v, s} with s one of XS. Strings are never formulas in this format */
function sheetXml(rows, widths) {
  let x = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`;
  if (widths && widths.length) x += `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`;
  x += `<sheetData>`;
  rows.forEach((r, ri) => {
    x += `<row r="${ri + 1}">`;
    r.forEach((c, ci) => {
      const ref = colName(ci) + (ri + 1), o = c != null && typeof c === "object" ? c : { v: c }, s = ri === 0 ? XS.b : (XS[o.s] || 0), sa = s ? ` s="${s}"` : "";
      if (o.v == null || o.v === "") return;
      if (typeof o.v === "number" && isFinite(o.v)) x += `<c r="${ref}"${sa}><v>${o.v}</v></c>`;
      else x += `<c r="${ref}"${sa} t="inlineStr"><is><t xml:space="preserve">${xx(String(o.v).slice(0, 32000))}</t></is></c>`;
    });
    x += `</row>`;
  });
  return x + `</sheetData></worksheet>`;
}
/* a workbook from [{name, rows, widths}] */
function buildXlsx(sheets) {
  const nm = new Set(), names = sheets.map(s => { let n = String(s.name).replace(/[\[\]:*?\/\\]/g, " ").slice(0, 31).trim() || "Sheet", b = n, k = 2; while (nm.has(n.toLowerCase())) n = (b.slice(0, 28) + " " + k++); nm.add(n.toLowerCase()); return n; });
  const files = [
    { name: "[Content_Types].xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>` },
    { name: "_rels/.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: "xl/workbook.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xx(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>` },
    { name: "xl/_rels/workbook.xml.rels", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: "xl/styles.xml", data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>` }
  ].concat(sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s.rows, s.widths) })));
  return zipStore(files);
}
/* names hidden: PODs of fewer than MINCO people are added into one row, and left out if that row is still that small */
function xFold(rows, named) { if (named) return rows; const big = rows.filter(r => r.people >= MINCO), small = rows.filter(r => r.people < MINCO); if (!small.length) return big;
  const o = { name: "Smaller PODs", teams: [...new Set(small.flatMap(r => r.teams || []))], people: 0, cap: 0, capOn: false, committed: 0, planned: 0, done: 0, blocked: 0 };
  small.forEach(r => { o.people += r.people; if (r.capOn) { o.cap += r.cap || 0; o.capOn = true; } o.committed += r.committed; o.planned += r.planned; o.done += r.done; o.blocked += r.blocked; });
  return o.people >= MINCO ? big.concat([o]) : big; }
const xr1 = v => v == null || !isFinite(v) ? null : Math.round(v * 10) / 10;
const xpc = v => v == null || !isFinite(v) ? null : { v: Math.round(v * 1000) / 1000, s: "pct" };
const LVTXT = ["On track", "At risk", "Off track"];
/* the workbook for the selected team's current sprint, plus every team when Leadership is on */
function excelSheets() {
  const T = activeT(), sp = sprint(), NM = withTeam(T, () => S.settings.privacy.names), sheets = [];
  const live = sp ? liveStories(sp) : [], team = activeTeam(), small = !NM && team.length < MINCO;
  /* the selected sprint: the live one carries the full health check; another one gets its own numbers */
  let r = sp ? teamStats(T) : null;
  if (sp && r && r.sp !== sp) { const st = sprintStatus(sp), wd = workingDays(sp), t = today(), planned = sum(live, s => s.points), cap = sum(team, m => capPts(sp, m));
    r = { sp, status: st, wd, day: wd.filter(d => d <= t).length, level: -1, why: [], cap, capH: sum(team, m => capHours(sp, m)), planned, committed: committedPts(sp), done: donePts(sp), sc: scope(sp), sayDo: sayDo(sp),
      over: team.filter(m => sum(personStories(sp, m.id), s => s.points) - capPts(sp, m) > 0.5), blockers: r.blockers, lateBlockers: r.lateBlockers }; }
  const sum0 = [["Item", "Value"], ["Team", T ? T.name : ""], ["Exported", today()], ["Headroom version", VERSION], ["Names", NM ? "shown" : "hidden (Settings → What leadership sees)"]];
  if (sp && r && r.sp === sp) {
    sum0.push(["Sprint", sp.name], ["Dates", sp.start + " to " + sp.end], ["Working day", r.wd.length ? r.day + " of " + r.wd.length : ""], ["Sprint goal", hideNames(sp.goal || "", T)],
      ["Status", r.level >= 0 ? LVTXT[r.level] : r.status === "finished" ? "Finished" : r.status === "upcoming" ? "Not started" : "Not judged yet"], ["Why", r.why.map(w => hideNames(w, T)).join("; ")],
      ["Capacity (points)", xr1(r.cap)], ["Capacity (focus hours)", xr1(r.capH)], ["Planned (points)", xr1(r.planned)], ["Committed at start (points)", xr1(r.committed)],
      ["Done (points)", xr1(r.done)], ["Done of planned", xpc(r.planned ? r.done / r.planned : null)], ["Load (planned ÷ capacity)", xpc(r.cap ? r.planned / r.cap : null)],
      ["Added mid-sprint (points)", xr1(r.sc && r.sc.aPts)], ["Added without approval (points)", xr1(r.sc && r.sc.unPts)], [r.sp === liveSprint() ? "Say/do, last sprints" : "Say/do, this sprint", xpc(r.sayDo)],
      ["People over capacity", small ? "hidden: fewer than " + MINCO + " people and names are hidden" : r.over.length], ["Open blockers", r.blockers == null ? null : r.blockers], ["Overdue blockers", r.lateBlockers ? r.lateBlockers.length : null],
      ["Stand-ups held this sprint", (sp.standups || []).length]);
  } else sum0.push(["Sprint", "No sprint yet"]);
  sheets.push({ name: "Summary", rows: sum0, widths: [32, 60] });
  if (sp) {
    const per = team.map(m => { const ss = personStories(sp, m.id), cap = capPts(sp, m), asg = sum(ss, s => s.points); let p = 0, hd = 0;
      personDays(sp, m).forEach(d => { const c = code(sp, m.id, d); if (c === "P") p++; if (c === "HD") hd++; });
      const sm = sp.attSum && sp.attSum[m.id]; if (sm) { p += sm.P || 0; hd += sm.HD || 0; }
      return { m, role: m.role || "No role", cap, capH: capHours(sp, m), asg, days: personDays(sp, m).length - p - hd / 2, p, hd }; });
    if (NM) sheets.push({ name: "People", widths: [26, 18, 18, 10, 12, 10, 10, 12, 12, 12, 10], rows: [["Person", "Role", "Company", "% on team", "Days available", "Days off", "Half days", "Focus hours", "Capacity (points)", "Assigned (points)", "Load"]]
      .concat(per.map(x => [x.m.name, x.m.role || "", x.m.company || "", pctFor(sp, x.m), xr1(x.days), x.p, x.hd, xr1(x.capH), xr1(x.cap), xr1(x.asg), xpc(x.cap ? x.asg / x.cap : null)])) });
    else if (small) sheets.push({ name: "People by role", widths: [70], rows: [["Note"], ["Not included: this team has fewer than " + MINCO + " people and names are hidden, so any row would describe one or two people."]] });
    else {
      /* names hidden: by role, and roles with fewer than MINCO people fold into one row so no row describes one or two people */
      const g = Object.create(null); per.forEach(x => { (g[x.role] = g[x.role] || []).push(x); });
      const rows = [], other = []; Object.keys(g).sort().forEach(k => { if (g[k].length >= MINCO) rows.push([k, g[k]]); else other.push(...g[k]); });
      /* a folded group still under MINCO would describe one or two people, and the total minus the other rows would too: show everyone as one row */
      if (other.length && other.length < MINCO) { rows.length = 0; rows.push(["Everyone", per]); } else if (other.length) rows.push(["Other roles", other]);
      sheets.push({ name: "People by role", widths: [22, 10, 14, 12, 12, 12, 10], rows: [["Role", "People", "Days available", "Focus hours", "Capacity (points)", "Assigned (points)", "Load"]]
        .concat(rows.map(([k, xs]) => { const cap = sum(xs, x => x.cap), asg = sum(xs, x => x.asg); return [k, xs.length, xr1(sum(xs, x => x.days)), xr1(sum(xs, x => x.capH)), xr1(cap), xr1(asg), xpc(cap ? asg / cap : null)]; })) });
    }
    const added = new Set(sp.committed ? live.filter(s => !sp.committed.includes(s.id)).map(s => s.id) : []);
    const head = ["Story", "Title", "Points", "State", "Status"].concat(NM ? ["Assigned to"] : [], ["Added mid-sprint", "Approval"]);
    sheets.push({ name: "Stories", widths: [14, 60, 8, 18, 10].concat(NM ? [24] : [], [14, 12]), rows: [head].concat(live.map(s => [s.id, hideNames(s.title, T), xr1(s.points), s.state || "", stState(s) === "done" ? "Done" : "Open"]
      .concat(NM ? [s.assignee || ""] : [], [added.has(s.id) ? "Yes" : "", added.has(s.id) ? (appr(sp, s.id).status || "pending") : ""]))) });
    { const PR = xFold(podStats(sp, T).map(r => ({ name: r.name, people: r.people.length, cap: r.cap, capOn: r.cap != null, committed: r.committed, planned: r.planned, done: r.done, blocked: r.blocked })), NM); if (PR.length) sheets.push({ name: "PODs", widths: [24, 10, 16, 16, 14, 12, 10], rows: [["POD", "People", "Capacity (points)", "Committed (points)", "Planned (points)", "Done (points)", "Blocked"]]
      .concat(PR.map(r => [r.name, r.people, r.capOn ? xr1(r.cap) : null, xr1(r.committed), xr1(r.planned), xr1(r.done), r.blocked])) }); }
  }
  if (on("multiTeam")) {
    const R = allTeams().filter(x => !x.archived).map(teamStats);
    sheets.push({ name: "All teams", widths: [22, 18, 10, 12, 10, 10, 10, 12, 12, 10, 10, 14, 22], rows: [["Team", "Sprint", "Day", "Status", "Done of planned", "Load", "Say/do", "Added (pts)", "Unapproved (pts)", "Open blockers", "People", "Committed (pts)", "Of it, taken out or cancelled (pts)"]]
      .concat(R.map(x => [x.T.name, x.sp ? x.sp.name : "No sprint", x.sp && x.wd ? x.day + " of " + x.wd.length : "", x.sp ? (x.level >= 0 ? LVTXT[x.level] : x.status === "finished" ? "Finished" : "Not judged") : "",
        xpc(x.planned ? x.done / x.planned : null), xpc(x.cap ? x.planned / x.cap : null), xpc(x.sayDo), xr1(x.sc && x.sc.aPts), xr1(x.sc && x.sc.unPts), x.blockers == null ? null : x.blockers, x.people, x.sp ? xr1(x.committed) : null, x.sp ? xr1(withTeam(x.T, () => takenOutPts(x.sp))) : null])) });
    { const CP = xFold(combinedPods(R.filter(x => x.sp)), NM); if (CP.length) sheets.push({ name: "PODs across teams", widths: [24, 28, 10, 16, 16, 14, 12, 10], rows: [["POD", "Teams", "People", "Capacity (points)", "Committed (points)", "Planned (points)", "Done (points)", "Blocked"]]
      .concat(CP.map(p => [p.name, (p.teams || []).join(", "), p.people, p.capOn ? xr1(p.cap) : null, xr1(p.committed), xr1(p.planned), xr1(p.done), p.blocked])) }); }
  }
  return sheets;
}
function downloadExcel() {
  const T = activeT(), data = buildXlsx(excelSheets()), safe = (tab === "lead" || combinedOn()) && liveTeams().length > 1 ? "all-teams" : String(T ? T.name : "headroom").replace(/[^\w-]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "headroom";
  const u = URL.createObjectURL(new Blob([data], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })), l = document.createElement("a");
  l.href = u; l.download = "headroom-" + safe + "-" + today() + ".xlsx"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
}
