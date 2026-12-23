"""End-to-end: a new Scrum Master's first sprint, done through the page as a person would, plus a
crawl that clicks every safe button on every screen of the sample program. Fails on page errors,
broken numbers, lost data, or anything left behind after "Erase everything"."""
import asyncio, json, sys, pathlib, tempfile, time
from playwright.async_api import async_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, LAUNCH, OUT

RESULTS = []
def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""), flush=True)

BAD = r"/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]/"
async def clean_text(pg):
    return await pg.evaluate(f"!{BAD}.test(document.querySelector('#main').innerText)")

async def journey(b):
    prof = tempfile.mkdtemp()
    ctx = await b.chromium.launch_persistent_context(prof, accept_downloads=True, **LAUNCH)
    pg = ctx.pages[0]; errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto(PAGE)
    # 1. first open: data on this computer, one team through the wizard
    await pg.click("[data-act=setupLocal]"); await pg.fill("#wz-team", "Alpha")
    await pg.click("[data-act=wizNext]"); await pg.click("[data-act=wizNext]"); await pg.click("[data-act=wizDone]")
    check("wizard creates the team", await pg.evaluate("S.teams.length===1&&S.teams[0].name==='Alpha'"))
    # 2. a sprint that started a few working days ago
    await pg.evaluate("tab='sprint';render()")
    start = await pg.evaluate("(()=>{let d=today(),n=0;while(n<3){d=addDays(d,-1);const w=parseIso(d).getDay();if(w&&w<6)n++;}return d;})()")
    await pg.fill("#sn", "Sprint 1"); await pg.fill("#ss", start); await pg.fill("#sl", "10"); await pg.click("[data-act=createSprint]")
    check("sprint created", await pg.evaluate("!!sprint()&&sprint().name==='Sprint 1'"))
    # 3. first export: people join from Assigned to, stories match them
    exp1 = "Number,Short description,Assigned to,Story points,State,Created\nS1,Checkout button,Ann Lee,Med (4),Work in progress,{d}\nS2,Refund flow,Bob Roy,8,Ready,{d}\nS3,Fix login,\"Iyer, Chitra\",3,Complete,{d}\nS4,Audit log,Dev Patel,5,Ready,{d}".format(d=start)
    await pg.click("nav >> text=Stories"); await pg.fill("#paste", exp1); await pg.fill("#asof", start); await pg.dispatch_event("#asof", "change")
    await pg.click("[data-act=readPaste]"); await pg.click("[data-act=doImport]")
    check("first export brings in people and stories", await pg.evaluate("S.team.length===4&&sprint().stories.length===4&&sprint().stories.every(s=>s.pid)"))
    check("label points read (Med (4) = 4)", await pg.evaluate("sprint().stories.find(s=>s.id==='S1').points===4"))
    # 4. a later export with a story added mid-sprint
    exp2 = exp1 + "\nS5,Urgent client report,Bob Roy,2,Ready," + await pg.evaluate("today()")
    await pg.click("nav >> text=Stories"); await pg.fill("#paste", exp2); await pg.fill("#asof", await pg.evaluate("today()")); await pg.dispatch_event("#asof", "change")
    await pg.click("[data-act=readPaste]"); await pg.click("[data-act=doImport]")
    check("added story is seen as scope change", await pg.evaluate("scope(sprint()).a.some(s=>s.id==='S5')"))
    # 5. Product Owner approves it with a trade-off
    await pg.click("nav >> text=Dashboard"); await pg.click("[data-act=sub][data-g=dash][data-k=po]")
    await pg.click("[data-act=poAppr][data-k=approved] >> nth=0")
    if await pg.locator("[data-act=poApprGo]").count():
        await pg.select_option("#tradeSel", "risk"); await pg.click("[data-act=poApprGo]")
    check("approval recorded", await pg.evaluate("appr(sprint(),'S5').status==='approved'"))
    # 5b. 2.14: work moves to test, an old backlog story, planned leave, a second holiday calendar
    old = "2026-01-10"
    exp3 = "Number,Short description,Assigned to,Story points,State,Created,Updated\nS1,Checkout button,Ann Lee,Med (4),Testing,{d},{t}\nS2,Refund flow,Bob Roy,8,Ready,{d},{d}\nS3,Fix login,\"Iyer, Chitra\",3,Complete,{d},{d}\nS4,Audit log,Dev Patel,5,Ready,{d},{o}\nS5,Urgent client report,Bob Roy,2,Ready,{t},{t}".format(d=start, t=await pg.evaluate("today()"), o=old)
    await pg.click("nav >> text=Stories"); await pg.fill("#paste", exp3); await pg.fill("#asof", await pg.evaluate("today()")); await pg.dispatch_event("#asof", "change")
    await pg.click("[data-act=readPaste]"); await pg.click("[data-act=doImport]")
    res = await pg.evaluate("(()=>{const sp=sprint(),ann=S.team.find(m=>m.name==='Ann Lee'),s4=sp.stories.find(s=>s.id==='S4');return [Math.round(openWork(sp,ann)*100)/100,stateAge(s4,sp,today())<=workDaysBetween(sp.start,today())];})()")
    check("a story moved to test counts 15% against its developer", res[0] == 0.6, str(res))
    check("a story untouched since January isn't counted as stale from January", res[1] is True, str(res))
    await pg.click("nav >> text=Dashboard"); await pg.click("[data-act=sub][data-g=dash][data-k=today]")
    check("free time is flagged on the Dashboard", "room for more work" in (await pg.inner_text("#main")).lower())
    await pg.click("nav >> text=Team and leave")
    lv = await pg.evaluate("(()=>{const w=workingDays(sprint()).filter(d=>d>today());return w[1]||w[0];})()")  # a working day of the sprint, so a public holiday can't be picked
    before = await pg.evaluate("capHours(sprint(),S.team.find(m=>m.name==='Bob Roy'))")
    await pg.select_option("#plWho", label="Bob Roy"); await pg.fill("#plFrom", lv); await pg.fill("#plTo", lv); await pg.click("[data-act=addPlanned]")
    after = await pg.evaluate("capHours(sprint(),S.team.find(m=>m.name==='Bob Roy'))")
    check("planned leave entered on Team and leave lowers capacity", after < before and "Planned leave" in await pg.inner_text("#main"), f"{before} -> {after}")
    await pg.click("nav >> text=Settings"); await pg.fill("#calNew", "Pune office"); await pg.uncheck("#calCopy"); await pg.click("[data-act=addCal]")
    await pg.click("nav >> text=Team and leave"); cid = await pg.evaluate("S.settings.calendars[0].id")
    dev = await pg.evaluate("S.team.find(m=>m.name==='Dev Patel').id"); await pg.select_option("#cal-" + dev, cid)
    check("a person can follow another location's holiday calendar", await pg.evaluate(f"S.team.find(m=>m.name==='Dev Patel').cal==='{cid}'"))
    check("Team and leave shows no broken numbers", await clean_text(pg))
    # 6. leave: a day off on My sprint
    await pg.click("nav >> text=My sprint")
    if await pg.locator("select#me, select[data-act=me]").count():
        pass
    cells = await pg.locator("[data-act=myCell]").count()
    if cells:
        await pg.click("[data-act=brush][data-k=P]"); await pg.locator("[data-act=myCell] >> nth=-1").click()
    check("leave can be marked on My sprint", cells == 0 or await pg.evaluate("Object.values(sprint().att||{}).some(x=>Object.values(x||{}).includes('P'))"), f"cells={cells}")
    # 7. a blocker
    await pg.click("nav >> text=Dashboard"); await pg.click("[data-act=sub][data-g=dash][data-k=blockers]")
    await pg.fill("#bkX", "Test environment down"); await pg.click("[data-act=addBlocker]")
    check("blocker added", await pg.evaluate("blockersFor(activeT()).some(b=>b.text==='Test environment down')"))
    # 8. stand-up
    await pg.click("[data-act=sub][data-g=dash][data-k=standup]"); await pg.click("[data-act=suStart]")
    for _ in range(3):
        if await pg.locator("[data-act=suNext]").count(): await pg.click("[data-act=suNext]")
    if await pg.locator("[data-act=suEnd]").count(): await pg.click("[data-act=suEnd]")
    check("stand-up recorded", await pg.evaluate("(sprint().standups||[]).length>=1||JSON.stringify(sprint()).includes('standup')"))
    # 9. retro action
    await pg.click("[data-act=sub][data-g=dash][data-k=retro]"); await pg.fill("#actT", "Split big stories"); await pg.click("[data-act=addAction]")
    check("retro action added", await pg.evaluate("activeT().actions.some(a=>a.text==='Split big stories')"))
    check("Dashboard shows no broken numbers", await clean_text(pg))
    # 10. a second team, and someone shared across both (PODs)
    await pg.evaluate("tab='team';render()")
    if await pg.locator("#newTeam").count():
        await pg.fill("#newTeam", "Beta"); await pg.click("[data-act=addTeam]")
    await pg.evaluate("(()=>{S.active=S.teams[0].id;tab='team';render();})()")
    sel = await pg.locator("select[id^=mv-]").count()
    if sel:
        await pg.select_option("select[id^=mv-] >> nth=0", label="Beta"); await pg.click("[data-act=copyPerson] >> nth=0")
    check("second team and a shared person", await pg.evaluate("S.teams.length===2&&podLinks().length>=1"))
    # 11. Leadership: tiles, drill-down, PODs, report
    lead_visible = await pg.locator("nav >> text=Leadership").count() > 0
    check("Leadership appears once there are two teams", lead_visible)
    if not lead_visible:
        await pg.evaluate("tab='settings';render()"); await pg.check("[data-act=feature][data-k=multiTeam]"); await pg.wait_for_timeout(200)
    await pg.click("nav >> text=Leadership")
    check("Leadership shows no broken numbers", await clean_text(pg))
    await pg.click(".metric[data-k=load]"); await pg.locator(".drawer button.linkish[data-team]").first.click()
    check("drill-down reaches a team's items", await pg.locator("#drillH").count() == 1 and ": Load" in await pg.inner_text("#drillH"))
    await pg.keyboard.press("Escape"); await pg.keyboard.press("Escape")
    await pg.click("[data-act=sub][data-g=lead][data-k=pods]")
    check("PODs shows the shared person as help", "Who gives time to whom" in await pg.inner_text("#main"))
    check("the POD map is drawn", await pg.locator("svg.podmap path[marker-end]").count() >= 1)
    async with pg.expect_download() as dl: await pg.click("[data-act=excel] >> nth=0")
    xpath = OUT / "e2e-export.xlsx"; await (await dl.value).save_as(xpath)
    try:
        import zipfile; z = zipfile.ZipFile(xpath); ok = z.testzip() is None and "xl/workbook.xml" in z.namelist()
        try:
            import openpyxl; wb = openpyxl.load_workbook(xpath); ok = ok and "Summary" in wb.sheetnames
        except ImportError: pass
    except Exception as e: ok = False
    check("Download Excel saves a workbook that opens", ok)
    async with pg.expect_download() as dl: await pg.click("[data-act=report]")
    rpath = OUT / "e2e-report.html"; await (await dl.value).save_as(rpath)
    rp = await ctx.new_page(); rerrs = []; rp.on("pageerror", lambda e: rerrs.append(str(e)))
    rp.on("console", lambda m: rerrs.append(m.text) if m.type == "error" else None)
    await rp.goto(rpath.as_uri()); rtxt = await rp.inner_text("body")
    miss = [x for x in ["Decisions and help needed", "Drill-down", "People across teams", "How the numbers work"] if x.lower() not in rtxt.lower()]
    check("report opens cleanly with every section", not rerrs and not miss, str(rerrs[:2]) + " missing " + str(miss))
    await rp.close()
    # 12. persistence: reload keeps everything
    before = await pg.evaluate("J(wrap(plain()))")
    await pg.reload(); await pg.wait_for_timeout(1500)
    after = await pg.evaluate("J(wrap(plain()))")
    check("reload keeps all data", after == before)
    # 13. backup, erase everything, nothing left behind, restore
    await pg.evaluate("tab='settings';render()")
    async with pg.expect_download() as dl: await pg.click("[data-act=backup]")
    bpath = OUT / "e2e-backup.json"; await (await dl.value).save_as(bpath)
    await pg.evaluate("tab='settings';render()"); await pg.click("[data-act=reset]"); await pg.wait_for_timeout(1200)
    left = await pg.evaluate("""(async()=>{const ls=Object.keys(localStorage).filter(k=>k.startsWith(KEY)&&!/\\.(app|setup|at)$/.test(k)).filter(k=>{const v=localStorage.getItem(k)||'';return /"teams":\\[\\{/.test(v)||/Ann Lee|Alpha/.test(v);});
      const db=await new Promise(r=>{const q=indexedDB.open('headroom');q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains('kv')){r([]);return;}const t=d.transaction('kv').objectStore('kv').getAll();t.onsuccess=()=>r(t.result.map(v=>JSON.stringify(v)).filter(v=>/Ann Lee|Alpha/.test(v)).map(v=>v.slice(0,80)));t.onerror=()=>r(['?']);};q.onerror=()=>r(['?']);});
      return {ls,db,teams:S.teams.length};})()""")
    check("Erase everything leaves no team data in the browser", left["teams"] == 0 and not left["db"] and not left["ls"], json.dumps(left))
    await pg.reload(); await pg.wait_for_timeout(1200)
    if await pg.locator("[data-act=setupLocal]").count(): await pg.click("[data-act=setupLocal]")
    await pg.evaluate("tab='settings';render()")
    await pg.set_input_files("#restore", str(bpath)); await pg.wait_for_timeout(1500)
    restored = await pg.evaluate("J(wrap(plain()))")
    check("backup restores everything", restored == after)
    check("no page errors in the journey", not errs, "; ".join(errs[:3]))
    await ctx.close()

SAFE_SKIP = {"reset", "delTeam", "demo", "setupDemo", "setupLocal", "setupJoin", "shareCreate", "shareOpen", "shareReconnect", "shareStop", "watchAdd", "watchReconnect", "backup", "report", "print", "restore", "clearLog", "openTeam", "go", "sub", "pickTeam", "wizAgain"}

async def crawl(b):
    br = await b.chromium.launch(**LAUNCH)
    pg = await br.new_page(viewport={"width": 1280, "height": 900}); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:250]))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.dismiss()))
    async def dl_ignore(d): pass
    pg.on("download", dl_ignore)
    await pg.goto(PAGE); await pg.click("[data-act=setupDemo]")
    views = [("dash", s) for s in ["today", "standup", "po", "cap", "scope", "flags", "burn", "unplanned", "blockers", "retro", "plan"]] + [("sprint", None), ("stories", None), ("team", None), ("me", None)] + [("trends", s) for s in ["overview", "sources", "people", "spill", "table"]] + [("lead", s) for s in ["overview", "compare", "deps", "epics", "companies", "pods", "risks"]] + [("settings", None)] + [("help", s) for s in ["start", "glossary", "calc", "share", "faq"]]
    clicked, broken = 0, []
    for t, s in views:
        await pg.evaluate("([t,s])=>{DRILL=null;tab=t;if(s)sub[t]=s;render();}", [t, s])
        acts = await pg.evaluate("[...document.querySelectorAll('#main button[data-act]')].map((b,i)=>({i,a:b.dataset.act,dis:b.disabled}))")
        for a in acts:
            if a["a"] in SAFE_SKIP or a["dis"]: continue
            n0 = len(errs)
            await pg.evaluate("([t,s])=>{DRILL=null;tab=t;if(s)sub[t]=s;render();}", [t, s])
            btn = pg.locator("#main button[data-act]").nth(a["i"])
            try:
                if await btn.is_visible(): await btn.click(timeout=1500); clicked += 1
            except Exception as e:
                continue
            await pg.wait_for_timeout(30)
            bad = await pg.evaluate(f"{BAD}.test(document.querySelector('#main').innerText)")
            if len(errs) > n0 or bad: broken.append(f"{t}/{s or ''} [{a['a']}] " + (errs[-1][:160] if len(errs) > n0 else "shows NaN/undefined"))
            await pg.keyboard.press("Escape")
    check(f"clicking every safe button on {len(views)} screens ({clicked} clicks) breaks nothing", not broken, "; ".join(broken[:6]))
    await br.close()

async def main():
    async with async_playwright() as p:
        await journey(p)
        await crawl(p)
    bad = [r for r in RESULTS if not r[1]]
    print(f"\n{len(RESULTS)-len(bad)} passed, {len(bad)} failed")
    sys.exit(1 if bad else 0)

asyncio.run(main())
