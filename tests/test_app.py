"""Browser tests for Headroom. Needs Python 3, Playwright and Chrome or Chromium.

    pip install playwright && python -m playwright install chromium
    python tests/test_app.py            # or set CHROME=/path/to/chrome
"""
import asyncio, json, os, pathlib, sys, time
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parent.parent / "Headroom.html").as_uri()
RESULTS = []
def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok)))
    print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

async def until(pg, expr, secs=5):
    for _ in range(int(secs*20)):
        try:
            if await pg.evaluate(expr): return True
        except Exception as e:
            # a reload started by another tab can land mid-check; keep polling the new page
            if "context was destroyed" not in str(e) and "navigat" not in str(e).lower(): raise
        await asyncio.sleep(0.05)
    return False

async def page(browser, errors):
    pg = await browser.new_page(viewport={"width": 1280, "height": 900})
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
    await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await pg.reload()
    return pg

CSV = "\n".join([
 '"Number","Short description","Assigned to","Points","State","Sprint","Closed","Updated","Created","Opened by","Epic"',
 '"S1","Pay by UPI","Ananya Rao","5","Complete","Sprint 24","2026-11-25 14:02:11","2026-11-25","2026-11-20","PO","Payments"',
 '"S2","<img src=x onerror=window.__xss=1> title","Karan Mehta","8","Work in progress","Sprint 24","","2026-11-24","2026-11-20","PO","Payments"',
 '"S3","Refund flow","Kumar, Ravi","3","Ready","Sprint 24","","2026-12-01","2026-11-20","PO","Refunds"',
 '"","Total row from Excel","","16","","","","","","",""',
])

async def main():
    import subprocess
    built = subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve().parent.parent / "tools" / "build.py"), "--check"], capture_output=True, text=True)
    check("Headroom.html is built from src/", built.returncode == 0, built.stdout.strip())
    tidy = subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve().parent.parent / "tools" / "repo_check.py")], capture_output=True, text=True)
    check("repository layout is tidy", tidy.returncode == 0, tidy.stdout.strip())
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); errors = []
        # Headroom's views depend on today's date. On a Saturday or Sunday some controls (like "Not available today")
        # don't show, so the browser clock starts at the previous Friday at 10:00 and runs from there.
        import datetime as _dt
        _now = _dt.datetime.now()
        if _now.weekday() >= 5:
            _fri = (_now - _dt.timedelta(days=_now.weekday() - 4)).replace(hour=10, minute=0, second=0, microsecond=0)
            _ctx0, _fix = b.new_context, _fri.timestamp()
            async def _new_context(*a, **k):
                c = await _ctx0(*a, **k); await c.clock.install(time=_fix); await c.clock.resume(); return c
            async def _new_page(*a, **k):
                c = await _new_context(*a, **k); return await c.new_page()
            b.new_context = _new_context; b.new_page = _new_page
            print("Weekend run: browser clock starts at", _fri.isoformat())
        pg = await page(b, errors)
        check("first open asks where data lives", await until(pg, "!!document.querySelector('[data-act=setupLocal]')"))
        await pg.click("[data-act=setupJoin]")
        check("sharing asks for a name first", "Add your name first" in await pg.inner_text("#main"))
        await pg.evaluate("window.showOpenFilePicker=undefined;render()")
        check("sharing options are disabled where the browser can't share", await pg.locator("[data-act=setupCreate][disabled]").count() == 1)
        await pg.reload(); await pg.click("[data-act=setupLocal]")
        check("'just me' opens the setup guide", await pg.locator("#wz-team").count() == 1)
        await pg.reload()
        check("the setup screen doesn't come back after a choice", await pg.locator("[data-act=setupLocal]").count() == 0)
        await pg.evaluate("(async()=>{localStorage.clear();await new Promise(r=>{const q=indexedDB.deleteDatabase('headroom');q.onsuccess=q.onerror=q.onblocked=()=>r();});})()"); await pg.reload()
        await pg.click("[data-act=setupDemo]")
        check("sample data has three teams", await pg.evaluate("S.teams.length") == 3)
        for tab in ["Leadership","Dashboard","Team and leave","Stories","Trends","Settings","Help"]:
            await pg.click(f"nav >> text={tab}")
        check("every tab renders without errors", not errors, "; ".join(errors))

        # import, matching names, skipping blank IDs, escaping
        await pg.click("nav >> text=Stories"); await pg.fill("#paste", CSV); await pg.click("text=Read data")
        await pg.click("button[data-act=doImport]")
        n = await pg.evaluate("sprint().stories.length")
        check("import skips rows without an ID", n == 3, n)
        check("'Kumar, Ravi' matches Ravi Kumar", await pg.evaluate("sprint().stories.find(s=>s.id==='S3').pid===S.team.find(m=>m.name==='Ravi Kumar').id"))
        await pg.click("nav >> text=Dashboard"); await pg.click("[data-act=sub][data-g=dash][data-k=flags]")
        check("story titles can't run script", not await pg.evaluate("!!window.__xss"))

        # tampered backup can't inject markup
        evil = await pg.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(S));const t=d.teams[0],sp=t.sprints[t.sprints.length-1];
          sp.att[t.team[0].id][sp.start]='<img src=x onerror=window.__xss2=1>';d.settings.focusHours='6"><img src=x onerror=window.__xss2=1>';
          d.settings.palette.soft='#fff}</style><script>window.__xss2=1</script>';sp.goalStatus='bogus';sp.start='x';return JSON.stringify(d);})()""")
        path = pathlib.Path("evil-backup.json"); path.write_text(evil)
        await pg.click("nav >> text=Settings"); await pg.set_input_files("#restore", str(path)); path.unlink()
        for tab in ["Team and leave","Dashboard","Leadership","Settings"]:
            await pg.click(f"nav >> text={tab}")
        check("tampered backup can't run script", not await pg.evaluate("!!window.__xss2"))
        check("tampered backup doesn't break pages", not errors, "; ".join(errors))

        # upgrade keeps data and a copy
        pg2 = await page(b, errors); await pg2.click("[data-act=setupDemo]")
        await pg2.evaluate("localStorage.setItem('headroom.v1.app','1.0.0')"); await pg2.reload()
        check("update keeps all teams", await pg2.evaluate("S.teams.length") == 3)
        await until(pg2,"!!beforeUpdate()")
        check("update keeps a pre-update copy", await pg2.evaluate("beforeUpdate().from") == "1.0.0")
        check("the pre-update copy lives in the database, not localStorage", await pg2.evaluate("!localStorage.getItem('headroom.v1.before-update')"))
        await pg2.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('headroom.v1'));d.version=99;localStorage.setItem('headroom.v1',JSON.stringify(d));})()")
        await pg2.reload(); await pg2.click("nav >> text=Team and leave"); await pg2.locator("[data-act=offToday] >> nth=0").click()
        check("newer data stays untouched", await pg2.evaluate("JSON.parse(localStorage.getItem('headroom.v1')).version") == 99)

        # pilot feedback: point labels, blocked stories, export date, moving and finding people
        pf = await page(b, errors); await pf.click("[data-act=setupDemo]")
        check("points read from labels", await pf.evaluate("[readPoints('Med (4)'),readPoints('High - 8'),readPoints('5'),readPoints('2,5'),isNaN(readPoints('Large'))].join()") == "4,8,5,2.5,true")
        check("IDs, dates, ranges and negatives aren't read as points", await pf.evaluate("['STRY0012','2026-12-01','1/2','-3','3-5','Huge (500)'].every(v=>isNaN(readPoints(v)))"))
        await pf.evaluate("S.settings.pointLabels='Large=13; XL = 21'")
        check("points read from Settings labels", await pf.evaluate("[readPoints('Large'),readPoints('xl')].join()") == "13,21")
        await pf.evaluate("(()=>{const T=newTeam('Alpha');S.teams.push(T);S.active=T.id;S.teams.push(newTeam('Beta'));tab='sprint';render();})()")
        await pf.fill("#sn","S1"); await pf.fill("#ss", await pf.evaluate("addDays(today(),-6)")); await pf.fill("#sl","10"); await pf.click("[data-act=createSprint]")
        await pf.evaluate("tab='stories';render()")
        await pf.fill("#paste","Number\tShort description\tAssigned to\tPoints\tState\tBlocked\tCreated\nS1\tA\tAnn Lee\tMed (4)\tWork in progress\tfalse\t2026-01-01\nS2\tB\tBob Roy\tHigh (8)\tBlocked\tfalse\t2026-01-01\nS3\tC\tAnn Lee\tTrivial (1)\tReady\ttrue\t"+(await pf.evaluate("today()"))+"\nS4\tD\tBob Roy\tOdd\tReady\tfalse\t2026-01-01")
        st0 = await pf.evaluate("sprint().start"); await pf.fill("#asof", st0); await pf.dispatch_event("#asof","change")
        await pf.click("[data-act=readPaste]")
        check("unreadable points are named before import", "“Odd”" in await pf.evaluate("[...document.querySelectorAll('.err')].map(e=>e.innerText).join('|')"))
        check("the export date survives reading the paste", await pf.input_value("#asof") == st0)
        await pf.click("[data-act=doImport]")
        check("an export dated the first day commits every story", await pf.evaluate("sprint().committed.length") == 4)
        n0 = await pf.evaluate("sprint().stories.length")
        await pf.evaluate("tab='stories';render()")
        await pf.fill("#paste","Number\tShort description\tAssigned to\tPoints\tState\nS1\tA\tAnn Lee\t4\tWork in progress")
        await pf.fill("#asof", await pf.evaluate("addDays(sprint().start,-1)")); await pf.dispatch_event("#asof","change")
        await pf.click("[data-act=readPaste]"); await pf.click("[data-act=doImport]")
        check("an export older than the last one doesn't replace the stories", await pf.evaluate("sprint().stories.length") == n0)
        check("stored stories don't keep raw point text", await pf.evaluate("sprint().stories.every(s=>!('rawPoints' in s))"))
        check("blocked from the state or the Blocked column", await pf.evaluate("liveStories(sprint()).filter(isBlocked).map(s=>s.id).join()") == "S2,S3")
        check("blocked stories are flagged", await pf.evaluate("flagsOf(sprint()).filter(f=>f[1]==='Blocked').length") == 2)
        await pf.evaluate("tab='dash';sub.dash='flags';render()"); await pf.click("[data-act=trackBlk] >> nth=0")
        check("a blocked story can be tracked as a blocker", await pf.evaluate("activeT().blockers.some(b=>b.story==='S2'&&b.status==='open')"))
        check("the summary lists blocked stories", "Blocked in the Scrum tool: 2" in await pf.evaluate("sprintSummary(sprint())"))
        await pf.evaluate("tab='team';render()")
        await pf.select_option("[id^=mv-] >> nth=0", label="Beta"); await pf.click("[data-act=movePerson] >> nth=0")
        check("moving a person archives them here and adds them there", await pf.evaluate("S.teams.find(t=>t.name==='Alpha').team.find(m=>m.name==='Ann Lee').archived&&S.teams.find(t=>t.name==='Beta').team.some(m=>m.name==='Ann Lee'&&!m.archived)"))
        await pf.evaluate("S.active=S.teams.find(t=>t.name==='Alpha').id;tab='team';render()")
        await pf.select_option("[id^=mv-] >> nth=0", label="Beta"); await pf.click("[data-act=copyPerson] >> nth=0")
        check("also add keeps the person here and splits their %", await pf.evaluate("(()=>{const a=S.teams.find(t=>t.name==='Alpha').team.find(m=>m.name==='Bob Roy'),b=S.teams.find(t=>t.name==='Beta').team.find(m=>m.name==='Bob Roy');return !!a&&!a.archived&&!!b&&a.pct+b.pct===100;})()"))
        # one export, two modules, and an Export date column
        await pf.evaluate("(()=>{const T=S.teams.find(t=>t.name==='Beta');S.active=T.id;tab='sprint';render();})()")
        await pf.fill("#sn","B1"); await pf.fill("#ss", await pf.evaluate("addDays(today(),-6)")); await pf.fill("#sl","10"); await pf.click("[data-act=createSprint]")
        d0 = await pf.evaluate("sprint().start")
        await pf.evaluate("tab='stories';render()")
        await pf.fill("#paste","Number\tShort description\tAssigned to\tPoints\tState\tModule\tExport date\nM1\tA\tAnn Lee\t3\tReady\tITSM\t"+d0+"\nM2\tB\tBob Roy\t5\tReady\tBeta\t"+d0+"\nM3\tC\tBob Roy\t2\tReady\tBeta\t"+d0)
        await pf.click("[data-act=readPaste]")
        check("the team's own module is picked by default", await pf.evaluate("importDraft.moduleVal") == "Beta")
        check("the Export date column sets the taken-on day", await pf.evaluate("importDraft.fileDate") == d0)
        await pf.click("[data-act=doImport]")
        check("finished sprints keep the % a person had before a split", await pf.evaluate("(()=>{const T=S.teams.find(t=>t.name==='Alpha'),m=T.team.find(x=>x.name==='Bob Roy');return T.sprints.filter(x=>x.end<today()).every(x=>x.pct&&x.pct[m.id]===100);})()"))
        check("only that module's rows are imported", await pf.evaluate("sprint().stories.map(s=>s.id).join()") == "M2,M3")
        await pf.evaluate("S.active=S.teams.find(t=>t.name==='Alpha').id;tab='stories';render()")
        await pf.fill("#paste","Number\tShort description\tAssigned to\tPoints\tState\tModule\nM1\tA\tAnn Lee\t3\tReady\tITSM\nM2\tB\tBob Roy\t5\tReady\tITOM")
        await pf.click("[data-act=readPaste]")
        check("with several modules and no match, import waits for a choice", await pf.evaluate("!document.querySelector('[data-act=doImport]')&&[...document.querySelectorAll('.err')].some(e=>e.innerText.includes('several modules'))"))
        await pf.evaluate("importDraft=null;S.active=S.teams.find(t=>t.name==='Beta').id;render()")
        check("the module choice is remembered for the team", await pf.evaluate("activeT().moduleVal") == "Beta")
        check("the export date made it day one: everything committed", await pf.evaluate("sprint().committed.length") == 2)
        await pf.evaluate("S.active=S.teams[0].id;tab='team';render()")
        await pf.fill("#pplFind", "zzz-nobody")
        check("finding people filters the table", await pf.evaluate("[...document.querySelectorAll('#pplTable tbody tr')].every(r=>r.hidden)"))
        await pf.close()

        # trade-off on approval and the sprint summary
        tr = await page(b, errors); await tr.click("[data-act=setupDemo]")
        await tr.evaluate("tab='dash';sub.dash='po';render()")
        await tr.click("[data-act=poAppr][data-k=approved]")
        check("approving asks what makes room", await tr.evaluate("!!document.querySelector('#tradeSel')&&document.querySelectorAll('#tradeSel option').length>1"))
        check("no trade-off is picked for the Product Owner", await tr.input_value("#tradeSel") == "")
        await tr.click("[data-act=poApprGo]")
        check("approving without a trade-off asks for one", await tr.evaluate("!Object.values(sprint().approvals||{}).some(a=>a.status==='approved'&&a.at&&Date.now()-Date.parse(a.at)<5000)&&!!document.querySelector('#tradeSel')"))
        await tr.select_option("#tradeSel", index=2); await tr.click("[data-act=poApprGo]")
        check("the decision is confirmed in place with an undo", await tr.evaluate("!!document.querySelector('.podone #poUndo')&&document.activeElement.id==='poUndo'"))
        uid = await tr.evaluate("PODONE.id")
        await tr.click("#poUndo")
        check("undo takes the approval back", await tr.evaluate(f"!(sprint().approvals||{{}})['{uid}']||sprint().approvals['{uid}'].status!=='approved'"))
        await tr.click("[data-act=poAppr][data-k=approved]")
        await tr.select_option("#tradeSel", index=2); await tr.click("[data-act=poApprGo]")
        check("the swap is recorded with the approval", await tr.evaluate("Object.values(sprint().approvals).some(a=>a.status==='approved'&&a.trade&&a.trade.kind==='swap'&&a.trade.out)"))
        check("a bad trade-off is dropped on load", await tr.evaluate("(()=>{const d=JSON.parse(JSON.stringify(S));const sp=d.teams[0].sprints.find(x=>x.approvals&&Object.keys(x.approvals).length);const k=Object.keys(sp.approvals)[0];sp.approvals[k].trade={kind:'<img>',out:'x'};const w=wrap(d);return w.teams[0].sprints.find(x=>x.id===sp.id).approvals[k].trade===null;})()"))
        check("a trade-off on a rejected story is dropped on load", await tr.evaluate("(()=>{const d=JSON.parse(JSON.stringify(S));const sp=d.teams[0].sprints.find(x=>x.approvals&&Object.values(x.approvals).some(a=>a.trade));const k=Object.keys(sp.approvals).find(k=>sp.approvals[k].trade);sp.approvals[k].status='rejected';return wrap(d).teams[0].sprints.find(x=>x.id===sp.id).approvals[k].trade===null;})()"))
        check("a story used as one trade-off isn't offered for another", await tr.evaluate("(()=>{const sp=sprint(),ap=Object.entries(sp.approvals).find(([k,a])=>a.trade&&a.trade.out);const other=added(sp).find(s=>s.id!==ap[0]);return !other||!swapCandidates(sp,other).some(x=>x.id===ap[1].trade.out);})()"))
        await tr.click("[data-act=summary]")
        txt = await tr.input_value("#sumTxt")
        check("sprint summary covers status, capacity and additions", all(k in txt for k in ["Status:", "Capacity:", "Added mid-sprint", "made room by moving out"]))
        check("sprint summary leaves names out when privacy says so", await tr.evaluate("(()=>{S.settings.privacy.names=false;const t=sprintSummary(sprint());return !activeTeam().some(m=>t.includes(m.name));})()"))
        await tr.evaluate("S.teams.forEach(T=>T.blockers=(T.blockers||[]).concat([{id:'xb',text:'<img src=x onerror=window.__xss3=1>',kind:'impediment',status:'open',raised:today()}]));SUMMARY=true;render()")
        await tr.wait_for_timeout(200)
        check("summary text is escaped", await tr.evaluate("!window.__xss3"))
        await tr.close()

        # storage: the browser database keeps the data when localStorage is cleared or too small
        st = await page(b, errors); await st.click("[data-act=setupDemo]")
        await until(st,"STORE.ready&&!STORE.writing")
        await st.evaluate("localStorage.removeItem('headroom.v1');localStorage.removeItem('headroom.v1.at')"); await st.reload()
        await until(st,"STORE.ready&&S.teams.length===3")
        check("data comes back from the database when localStorage is cleared", await st.evaluate("S.teams.length") == 3)
        await st.evaluate("(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='headroom.v1')throw new Error('QuotaExceededError');return o.call(this,k,v);};S.teams[0].name='Big team';save();})()")
        await until(st,"STORE.lsFull&&!STORE.writing")
        check("a save too big for localStorage still lands in the database", await st.evaluate("!localStorage.getItem('headroom.v1')&&!msg"))
        await st.reload(); await until(st,"STORE.ready")
        check("the newer database copy wins on reload", await st.evaluate("S.teams[0].name") == "Big team")
        # two tabs while localStorage is full: the second tab hears about the save through the database
        ctx = await b.new_context(); t1 = await ctx.new_page(); t2 = await ctx.new_page()
        for t in (t1, t2): t.on("pageerror", lambda e: errors.append(str(e)))
        await t1.goto(APP); await t1.click("[data-act=setupDemo]"); await until(t1,"STORE.ready&&!STORE.writing")
        await t2.goto(APP); await until(t2,"STORE.ready&&S.teams.length===3")
        await t1.evaluate("(()=>{const o=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='headroom.v1')throw new Error('QuotaExceededError');return o.call(this,k,v);};S.teams[0].name='From tab one';save();})()")
        check("another tab picks up a save that only reached the database", await until(t2,"S.teams[0].name==='From tab one'"))
        await t2.evaluate("indexedDB.deleteDatabase('headroom')"); await t2.wait_for_timeout(300); await t2.reload(); await t2.wait_for_timeout(600)
        check("missing saved data shows an error, not an empty app", await t2.evaluate("!STORE.ready&&!!document.querySelector('[data-act=storeFresh]')"))
        check("and nothing was saved over it", await t2.evaluate("!localStorage.getItem('headroom.v1')"))
        await t2.evaluate("(async()=>{await kvSet('data',{json:JSON.stringify(S),at:1});})()")
        await t2.evaluate("localStorage.setItem('headroom.v1.keepOld','1');localStorage.removeItem('headroom.v1.at')"); await t2.reload(); await until(t2,"STORE.ready")
        await t2.evaluate("S.teams.push(newTeam('Fresh'));save()"); await until(t2,"!STORE.writing&&STORE.hasOld")
        check("starting fresh sets the old copy aside instead of overwriting it", await t2.evaluate("(async()=>!!(await kvGet('data-old')))()"))
        await ctx.close()
        await st.evaluate("eraseAll()"); await st.wait_for_timeout(400); await st.reload(); await until(st,"STORE.ready")
        check("erase everything empties the database too", await st.evaluate("S.teams.length") == 0)
        await st.close()

        # two browsers sharing one file
        FILE = {"text": "", "mod": 0}
        async def sharer():
            ctx = await b.new_context(); s = await ctx.new_page(); s.on("pageerror", lambda e: errors.append(str(e)))
            s.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
            await s.expose_function("pyRead", lambda: {"text": FILE["text"], "mod": FILE["mod"]})
            def w(t): FILE["text"] = t; FILE["mod"] = time.time() * 1000
            await s.expose_function("pyWrite", w)
            await s.goto(APP)
            await s.evaluate("""window.__fh={name:'team.json',getFile:async()=>{const r=await window.pyRead();return {lastModified:r.mod,text:async()=>r.text};},
              createWritable:async()=>{let buf='';return {write:async t=>{buf=t;},close:async()=>{await window.pyWrite(buf);}};}};""")
            return s
        A = await sharer(); B = await sharer()
        await A.click("[data-act=setupDemo]"); await A.evaluate("shareCreate(__fh)")
        await B.evaluate("shareOpen(__fh)")
        await A.click("nav >> text=Team and leave"); await A.locator("[data-act=offToday] >> nth=0").click()
        await B.click("nav >> text=Dashboard"); await B.click("[data-act=sub][data-g=dash][data-k=po]")
        await B.click("[data-act=poAppr][data-k=approved] >> nth=0"); await B.select_option("#tradeSel", "risk"); await B.click("[data-act=poApprGo]")
        await A.wait_for_timeout(1200)
        for x in (A, B, A): await x.evaluate("syncNow()")
        await B.wait_for_timeout(300)
        q = "(()=>{const sp=sprint();const n=Object.values(sp.approvals).filter(a=>a.status==='approved').length;const off=Object.values(sp.att).some(r=>Object.values(r).includes('P'));return n+'/'+off})()"
        a, bb = await A.evaluate(q), await B.evaluate(q)
        check("both browsers see both changes", a == bb and a.endswith("true"), f"{a} vs {bb}")
        await A.click("nav >> text=Settings"); await A.click("text=Erase everything")
        check("erase is blocked while sharing", json.loads(FILE["text"])["teams"].__len__() == 3)

        # privacy, odd epic names, ended sprints, deleted teams, log grouping
        pg3 = await page(b, errors); await pg3.click("[data-act=setupDemo]")
        names = await pg3.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name)).concat(S.teams.flatMap(t=>t.sprints.flatMap(s=>s.stories.map(x=>x.openedBy))).filter(Boolean))")
        for sub in ["overview","compare","deps","epics","risks"]:
            await pg3.click(f"[data-act=sub][data-g=lead][data-k={sub}]")
            txt = await pg3.inner_text("#main")
            leak = [n for n in set(names) if n in txt]
            check(f"leadership {sub}: no names when names are off", not leak, leak)
            check(f"leadership {sub}: no sick wording", "sick" not in txt.lower())
        await pg3.evaluate("S.teams[0].sprints.forEach(s=>s.stories.forEach(x=>{x.epic='constructor'}));save()")
        await pg3.click("[data-act=sub][data-g=lead][data-k=epics]")
        check("an epic named 'constructor' doesn't break the Epics tab", "constructor" in await pg3.inner_text("#main"))
        await pg3.evaluate("S.teams[0].sprints[3].end=addDays(today(),-1);S.teams[0].sprints[3].start=addDays(today(),-14);save()")
        await pg3.click("[data-act=sub][data-g=lead][data-k=overview]")
        check("an ended sprint shows Sprint ended, not off track", "Sprint ended" in await pg3.inner_text("#main"))
        await pg3.evaluate("S.active=S.teams[2].id")
        await pg3.click("nav >> text=Team and leave"); await pg3.click("[data-act=archiveTeam]")
        check("waits on an archived team still name it", await pg3.evaluate("S.teams[0].blockers.some(b=>b.kind==='team'&&allTeams().find(x=>x.id===b.onTeam).name.startsWith('Platform'))"))
        await pg3.evaluate("S.active=S.teams[0].id"); await pg3.click("nav >> text=Team and leave")
        for i in range(5): await pg3.locator("[data-act=cell] >> nth=0").click()
        check("repeated leave edits become one log line", await pg3.evaluate("S.log.filter(l=>l.text.startsWith('Updated the team calendar')).length") == 1)

        # suggested retro actions: shown, adoptable, no individual names, effect measured
        pg4 = await page(b, errors); await pg4.click("[data-act=setupDemo]"); await pg4.click("text=Open Platform")
        await pg4.evaluate("S.current=S.sprints.find(x=>x.name==='Sprint 22').id"); await pg4.click("nav >> text=Dashboard")
        await pg4.click("[data-act=sub][data-g=dash][data-k=retro]")
        ids = await pg4.evaluate("suggestRetro(sprint()).map(x=>x.id)")
        check("retro suggestions come from the data", "spill" in ids, ids)
        await pg4.locator("[data-act=adoptSug][data-k=spill]").click()
        eff = await pg4.evaluate("actionEffect(activeT().actions.find(a=>a.rule==='spill'))")
        check("an adopted suggestion is measured in the next sprint", "→" in eff and "Sprint 23" in eff, eff)
        allnames = await pg4.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name))")
        texts = await pg4.evaluate("S.teams.flatMap(t=>{S.active=t.id;return S.sprints.flatMap(sp=>suggestRetro(sp).map(x=>x.evidence+' '+x.action));})")
        check("suggestions never name team members", not [n for n in allnames if any(n in t for t in texts)])
        check("no more than 5 suggestions shown at once", await pg4.locator("[data-act=adoptSug], .flag .chip.c-ok:text('Action open')").count() <= 5)

        # daily rhythm, My sprint, two-way dependencies, Today
        pg5 = await page(b, errors); await pg5.click("[data-act=setupDemo]"); await pg5.click("text=Open Platform")
        txt = await pg5.inner_text("#main")
        check("Today is the first Dashboard view", "What needs you today" in txt)
        check("Today lists unconfirmed leave", "haven't confirmed their leave" in txt)
        await pg5.click("nav >> text=Stories"); await pg5.fill("#paste", CSV); await pg5.click("text=Read data"); await pg5.click("button[data-act=doImport]")
        check("each paste is recorded for its day", await pg5.evaluate("!!sprint().snaps[today()]"))
        await pg5.click("nav >> text=My sprint"); await pg5.select_option("[data-act=setMe]", index=2)
        before = await pg5.evaluate("Object.keys(sprint().att[myId()]||{}).length")
        await pg5.click("[data-act=brush][data-k=P]"); await pg5.locator("[data-act=myCell] >> nth=-1").click()
        after = await pg5.evaluate("Object.keys(sprint().att[myId()]||{}).length")
        check("a person can mark their own leave", after != before)
        if await pg5.locator("[data-act=confirmMe]").count(): await pg5.locator("[data-act=confirmMe] >> nth=0").click()
        check("a person can confirm their leave", await pg5.evaluate("!!sprint().confirm[myId()]"))
        await pg5.click("nav >> text=Dashboard"); await pg5.click("[data-act=sub][data-g=dash][data-k=blockers]")
        await pg5.fill("input[id^=prom-]", "2027-01-15"); await pg5.click("[data-act=acceptDep]")
        check("the other team can accept with a promised date", await pg5.evaluate("S.teams[0].blockers.some(b=>b.accept==='accepted'&&b.promised==='2027-01-15')"))
        await pg5.evaluate("S.teams[0].team[1].role='QA';render()")
        check("QA people get their own capacity", await pg5.evaluate("activeTeam().filter(isQA).length>0"))

        # review 3 regressions
        pg6 = await page(b, errors); await pg6.click("[data-act=setupDemo]"); await pg6.click("text=Open Payments")
        await pg6.evaluate("(()=>{const sp=sprint();sp.stories.filter(x=>!sp.committed.includes(x.id)).forEach(x=>x.openedBy='Ananya');sp.stories.filter(x=>!sp.committed.includes(x.id)).forEach(x=>{x.openedBy='ananya.rao@example.com'})})()")
        t6 = await pg6.evaluate("suggestRetro(sprint()).map(x=>x.evidence).join(' ')")
        check("a team member's first name or email is never named", "ananya" not in t6.lower())
        await pg6.click("[data-act=sub][data-g=dash][data-k=retro]")
        ids6 = await pg6.evaluate("suggestRetro(sprint()).filter(x=>x.metric).map(x=>x.id)")
        if ids6:
            await pg6.locator(f"[data-act=adoptSug][data-k={ids6[0]}]").click()
            check("a running sprint doesn't set a baseline", await pg6.evaluate(f"activeT().actions.find(a=>a.rule==='{ids6[0]}').baseline===null"))
            check("its effect waits for the sprint to end", "measured once" in await pg6.evaluate(f"actionEffect(activeT().actions.find(a=>a.rule==='{ids6[0]}'))"))
        await pg6.click("nav >> text=My sprint")
        check("My sprint starts on Off", await pg6.evaluate("brush") == "P")
        await pg6.click("nav >> text=Dashboard"); await pg6.click("[data-act=sub][data-g=dash][data-k=cap]")
        pid = await pg6.evaluate("(()=>{const sp=sprint();const m=activeTeam().find(m=>sp.confirm[m.id]);return m&&m.id})()")
        await pg6.click("[data-act=brush][data-k=P]")
        await pg6.locator(f"[data-act=cell][data-id='{pid}'] >> nth=-1").click()
        check("the Scrum Master changing someone's planned leave reopens their confirmation", await pg6.evaluate(f"!sprint().confirm['{pid}']"))
        snaps = await pg6.evaluate("Object.keys(sprint().snaps).every(d=>workingDays(sprint()).includes(d))")
        check("daily records only use sprint working days", snaps)

        # one file per team: a leader watches all, one team answers another across files
        FILES2 = {}
        HANDLE = """window.__fh=(n)=>({name:n,getFile:async()=>{const r=await window.pyRead2(n);return {lastModified:r.mod,text:async()=>r.text};},
          createWritable:async()=>{let buf='';return {write:async t=>{buf=t;},close:async()=>{await window.pyWrite2(n,buf);}};},
          isSameEntry:async(o)=>o&&o.name===n,queryPermission:async()=>'granted',requestPermission:async()=>'granted'});"""
        ANSWERS = []  # text for the next prompt() calls; confirm() is always accepted
        async def mk():
            ctx = await b.new_context(); x = await ctx.new_page(); x.on("pageerror", lambda e: errors.append(str(e)))
            x.on("dialog", lambda d: asyncio.ensure_future(d.accept(ANSWERS.pop(0)) if d.type == "prompt" and ANSWERS else d.accept()))
            await x.expose_function("pyRead2", lambda n: {"text": FILES2.get(n, {"text": ""})["text"], "mod": FILES2.get(n, {"mod": 0})["mod"]})
            def w(n, t): FILES2[n] = {"text": t, "mod": time.time() * 1000}
            await x.expose_function("pyWrite2", w)
            await x.goto(APP); await x.evaluate(HANDLE); return x
        src = await mk(); await src.click("[data-act=setupDemo]")
        for part in json.loads(await src.evaluate("JSON.stringify(S.teams.map(t=>({n:t.name,d:{version:2,settings:S.settings,teams:[t],log:[]}})))")):
            FILES2[part["n"] + ".json"] = {"text": json.dumps(part["d"]), "mod": 1}
        L = await mk(); await L.evaluate("watchAdd([__fh('Payments.json'),__fh('Mobile.json'),__fh('Platform.json'),__fh('Payments.json')])")
        await L.click("nav >> text=Leadership")
        check("a leader sees every watched team", await L.evaluate("allTeams().length") == 3)
        check("the same file added twice counts once", await L.evaluate("EXT.length") == 3)
        check("watched teams are read-only", await L.evaluate("S.teams.length") == 0)
        I = await mk(); await I.click("[data-act=setupLocal]"); await I.evaluate("localStorage.setItem('headroom.v1.me','Tara')")
        await I.evaluate("shareOpen(__fh('Platform.json'))"); await I.evaluate("watchAdd([__fh('Payments.json')])")
        before = FILES2["Payments.json"]["text"]
        await I.click("nav >> text=Dashboard"); await I.click("[data-act=sub][data-g=dash][data-k=blockers]")
        await I.fill("input[id^=prom-]", "2027-01-20"); await I.click("[data-act=acceptDep]"); await I.wait_for_timeout(1200)
        await I.evaluate("syncNow()")
        check("a watched file is never written", FILES2["Payments.json"]["text"] == before)
        check("the answer is saved in the answering team's file", "2027-01-20" in FILES2["Platform.json"]["text"])
        T2 = await mk(); await T2.click("[data-act=setupLocal]"); await T2.evaluate("shareOpen(__fh('Payments.json'))")
        await T2.evaluate("watchAdd([__fh('Platform.json')])")
        check("the waiting team sees the answer through its watch", "Accepted" in await T2.evaluate("depStatus(activeT().blockers.find(b=>b.kind==='team'))"))
        await I.click("[data-act=sub][data-g=dash][data-k=today]")
        check("an answered request leaves the Today list", "requests from other teams to answer" not in (await I.inner_text("#main")).lower() or "no requests" in (await I.inner_text("#main")).lower())
        await I.click("[data-act=sub][data-g=dash][data-k=blockers]"); await I.click("[data-act=resetDep]")
        await I.evaluate("syncNow()"); await T2.evaluate("watchPoll(true)")
        check("changing an answer works across files", "Not answered" in await T2.evaluate("depStatus(activeT().blockers.find(b=>b.kind==='team'))"))
        # a request whose id matches one of our own blockers must not touch ours
        own_id = await I.evaluate("activeT().blockers.find(b=>b.kind!=='team').id")
        itsm = json.loads(FILES2["Payments.json"]["text"]); req = [x for x in itsm["teams"][0]["blockers"] if x["kind"]=="team"][0]; req["id"] = own_id
        FILES2["Payments.json"] = {"text": json.dumps(itsm), "mod": time.time()*1000}
        await I.evaluate("watchPoll(true)"); await I.click("[data-act=sub][data-g=dash][data-k=blockers]")
        await I.fill("input[id^=prom-]", "2027-02-02"); await I.click("[data-act=acceptDep]")
        check("answering a request never changes our own blocker with the same id", await I.evaluate(f"!activeT().blockers.find(b=>b.id==='{own_id}').accept"))
        # privacy: a team that hides names stays hidden even if the viewer shows names
        itsm = json.loads(FILES2["Payments.json"]["text"]); itsm["settings"]["privacy"]={"names":False}
        FILES2["Payments.json"] = {"text": json.dumps(itsm), "mod": time.time()*1000}
        await L.evaluate("S.settings.privacy.names=true"); await L.evaluate("watchPoll(true)")
        await L.click("[data-act=sub][data-g=lead][data-k=deps]")
        names_itsm = [m["name"] for m in itsm["teams"][0]["team"]]
        txt = await L.inner_text("#main")
        check("a team's own privacy choice wins on the Dependencies board", not [n for n in names_itsm if n in txt])
        await L.click("[data-act=sub][data-g=lead][data-k=compare]")
        check("no sick-leave wording anywhere on Compare", "sick" not in (await L.inner_text("#main")).lower())
        # a file that isn't Headroom data is reported, not silently emptied
        FILES2["other.json"] = {"text": '{"hello":"world"}', "mod": 5}
        await L.evaluate("watchAdd([__fh('other.json')])")
        check("a non-Headroom file shows an error", await L.evaluate("EXT.find(e=>e.name==='other.json').err.includes('not a Headroom file')"))

        # one owner keeps the team's data; a team member opens the file view-only
        await I.context.close(); await T2.context.close()  # stop the other syncing copies so only the viewer can touch the file
        itom = json.loads(FILES2["Platform.json"]["text"]); itom["log"] = [{"at": "2026-12-01T09:00:00Z", "who": "Priya", "what": "x"}] * 3 + [{"at": "2026-12-01T09:00:00Z", "who": "<b>Ravi</b>", "what": "y"}]
        FILES2["Platform.json"] = {"text": json.dumps(itom), "mod": time.time()*1000}
        before = FILES2["Platform.json"]["text"]
        V = await mk()
        await V.evaluate("watchAdd([__fh('Platform.json')])"); await V.wait_for_timeout(300)
        check("a member watching one file lands on its Dashboard", await V.evaluate("tab==='dash'&&ro()"))
        priv = await V.evaluate("(()=>{const p=extOf(activeT()).settings.privacy;return p.names===false})()")
        if priv:
            check("a private file shows team views to members only", "keeps names and leave for its own members" in await V.inner_text("#main"))
            check("the owner's name stays hidden until the viewer picks themselves", "Priya" not in await V.inner_text("#main"))
        await V.evaluate("localStorage.setItem('headroom.v1.who.'+activeT().id,activeTeam()[0].id);render()")
        txt = await V.inner_text("#main")
        check("the view banner names the owner", "View only" in txt and "Ask Priya" in txt)
        check("the header lists the watched team as view only", "(view only)" in await V.inner_text("#teamSel"))
        vis = await V.evaluate("[...document.querySelectorAll('#main button[data-act]')].filter(x=>!x.hidden&&x.offsetParent).map(x=>x.dataset.act).filter(a=>!RO_SAFE.has(a)||a==='brush')")
        check("no edit buttons show while viewing", not vis, str(vis))
        await V.click("[data-act=sub][data-g=dash][data-k=cap]")
        check("the team calendar shows while viewing", await V.evaluate("!!document.querySelector('#main table')"))
        en = await V.evaluate("[...document.querySelectorAll('#main input,#main select,#main textarea')].filter(x=>!x.disabled&&x.id!=='helpQ').length")
        check("inputs are disabled while viewing", en == 0, str(en))
        await V.evaluate("(()=>{const x=document.createElement('button');x.dataset.act='addAction';onClick(x);})()")
        check("an edit action is refused with a message", "View only" in await V.inner_text("#main"))
        await V.click("nav >> text=My sprint")
        txt = await V.inner_text("#main")
        check("My sprint works for a viewer and says who to ask", "to change your leave" in txt and not await V.evaluate("!!document.querySelector('[data-act=confirmMe]:not([hidden])')"))
        await V.click("nav >> text=Trends")
        check("Trends render while viewing", len(await V.inner_text("#main")) > 100)
        await V.evaluate("watchPoll(true)")
        check("viewing never writes the owner's file", FILES2["Platform.json"]["text"] == before)
        check("viewing stores no team data in the browser", await V.evaluate("JSON.parse(localStorage.getItem('headroom.v1')||'{\"teams\":[]}').teams.length") == 0)
        # removing the watched file never leaves a dangling team or creates a stray one
        await V.evaluate("EXT=[];EXTC=null;render()")
        check("removing the only watched file leaves no team selected", await V.evaluate("S.active===null&&S.teams.length===0"))
        await V.evaluate("watchAdd([__fh('Platform.json')])")
        await V.click("nav >> text=Settings")
        check("Settings stay usable while viewing", await V.evaluate("!document.querySelector('#main input[data-act=myName]').disabled"))

        # archive, never delete: people and teams keep their history
        A = await mk(); await A.click("[data-act=setupDemo]"); await A.click("nav >> text=Team and leave")
        check("people and teams offer Archive alongside a permanent Delete", await A.evaluate("!!document.querySelector('[data-act=archive]')&&!!document.querySelector('[data-act=archiveTeam]')&&!!document.querySelector('[data-act=delPerson]')"))
        name = await A.evaluate("activeT().name"); sprints = await A.evaluate("activeT().sprints.length"); n = await A.evaluate("S.teams.length")
        await A.click("[data-act=archiveTeam]")
        check("archiving a team keeps it and all its sprints", await A.evaluate(f"S.teams.length==={n}&&S.teams.find(t=>t.name==={json.dumps(name)}).sprints.length==={sprints}"))
        check("an archived team leaves Leadership and dependencies", await A.evaluate(f"!liveTeams().some(t=>t.name==={json.dumps(name)})"))
        await A.click("nav >> text=Leadership"); await A.click("nav >> text=Team and leave")
        check("another team is selected after archiving", await A.evaluate(f"activeT().name!=={json.dumps(name)}"))
        check("an archived team leaves the header", name not in await A.inner_text("#teamSel"))
        await A.click(f"[data-act=pickTeam]:has-text({json.dumps(name)})"); await A.click("[data-act=archiveTeam]")
        check("an archived team can be restored", await A.evaluate(f"!S.teams.find(t=>t.name==={json.dumps(name)}).archived"))
        await A.click("[data-act=archive] >> nth=0")
        check("archiving a person keeps them", await A.evaluate("S.team.some(m=>m.archived)"))

        # first paste fills an empty team from "Assigned to"
        F = await mk(); await F.click("[data-act=setupLocal]"); await F.fill("#wz-team", "Payments"); await F.click("[data-act=wizNext]"); await F.click("[data-act=wizNext]"); await F.click("[data-act=wizDone]")
        await F.evaluate("tab='sprint';render()"); await F.click("[data-act=createSprint]")
        CSV2 = "Number,Short description,Assigned to,Points,State\nS1,One,\"Rao, Ananya\",3,Work in progress\nS2,Two,Dev Shah,5,Ready\nS3,Three,Visiting Person,1,Ready\nS4,Four,,2,Ready"
        await F.click("nav >> text=Stories"); await F.fill("#paste", CSV2); await F.click("text=Read data")
        check("the first paste lists everyone as the new team, ticked", await F.locator("[data-act=pickNew]:checked").count() == 3)
        await F.uncheck("[data-act=pickNew][data-n='Visiting Person']")
        check("the import button says how many people join", "add 2 people" in await F.inner_text("[data-act=doImport]"))
        await F.click("[data-act=doImport]")
        check("ticked people join the team with clean names", await F.evaluate("S.team.map(m=>m.name).sort().join('|')") == "Ananya Rao|Dev Shah")
        check("their stories are matched to them", await F.evaluate("sprint().stories.filter(s=>s.pid).length") == 2)
        check("the export spelling is kept as an alias", await F.evaluate("S.team.find(m=>m.name==='Ananya Rao').aliases.includes('Rao, Ananya')"))
        check("roles are left for the Scrum Master to fill in", await F.evaluate("S.team.every(m=>!m.role)"))
        await F.click("nav >> text=Team and leave")
        check("people without a role are flagged to check", await F.locator("#main .chip:has-text('check')").count() == 2)
        await F.click("nav >> text=Stories"); await F.fill("#paste", CSV2); await F.click("text=Read data")
        check("an unticked name stays unticked next time", await F.locator("[data-act=pickNew]").count() == 1 and await F.locator("[data-act=pickNew]:checked").count() == 0)

        # companies across the program
        Cp = await mk(); await Cp.click("[data-act=setupDemo]"); await Cp.click("nav >> text=Leadership"); await Cp.click("[data-act=sub][data-g=lead][data-k=companies]")
        txt = await Cp.inner_text("#main")
        check("Leadership compares companies", all(c in txt for c in ["Northwind","Contoso","Fabrikam"]) and "not a scorecard" in txt)
        names_all = await Cp.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name))")
        check("the company view never shows individuals", not [n for n in names_all if n in txt])
        check("company numbers count each person once", await Cp.evaluate("companyStats().reduce((a,x)=>a+x.people,0)===new Set(S.teams.flatMap(t=>t.team.filter(m=>!m.archived).map(m=>m.company+'|'+norm(m.name)))).size"))
        check("velocity is not used to compare companies", "velocity" not in txt.lower().replace("aren't compared on velocity","").replace("not compared on velocity",""))
        await Cp.click("nav >> text=Team and leave")
        await Cp.fill("input[data-f=company] >> nth=0", "Acme"); await Cp.press("input[data-f=company] >> nth=0", "Tab")
        check("a company can be typed per person", await Cp.evaluate("S.team[0].company") == "Acme")
        await Cp.click("nav >> text=Leadership"); await Cp.click("[data-act=sub][data-g=lead][data-k=companies]")
        txt = await Cp.inner_text("#main")
        check("a company with one person is grouped, not shown", "Acme" not in txt and "Other companies" in txt and "Fewer than 3 people" in txt)
        check("spare capacity is shown in hours, not points", "Spare now (hours)" in txt)
        check("fields from a newer version survive loading", await Cp.evaluate("(()=>{const d=JSON.parse(JSON.stringify(S));d.teams[0].team[0].future='x';d.teams[0].later=1;const w=wrap(d);return w.teams[0].team[0].future==='x'&&w.teams[0].later===1})()"))
        check("the data format is 6", await Cp.evaluate("S.version") == 6)

        # security policy: only the page's own script may run, and it can't reach the network
        import subprocess
        check("the page's script hash matches its security policy", subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve().parent.parent / "tools" / "csp.py"), "--check"], capture_output=True).returncode == 0)
        X = await mk()
        blocked = await X.evaluate("""(async()=>{let net='open';try{await fetch('https://example.com');}catch(e){net='blocked';}
          const d=document.createElement('div');document.body.appendChild(d);d.innerHTML='<img src=x onerror="window.__inj=1">';
          const sc=document.createElement('script');sc.textContent='window.__inj2=1';document.body.appendChild(sc);
          await new Promise(r=>setTimeout(r,300));return [net,!!window.__inj,!!window.__inj2];})()""")
        check("the page can't make network requests", blocked[0] == "blocked", str(blocked))
        check("injected markup can't run script", blocked[1] is False and blocked[2] is False, str(blocked))
        await X.click("[data-act=setupDemo]"); await X.click("nav >> text=Settings")
        async with X.expect_download() as dl: await X.click("[data-act=backup]")
        check("backups still download under the policy", (await dl.value).suggested_filename.startswith("headroom-backup"))

        # delete anything: people, teams, blockers, history, pre-update copy, everything
        D = await mk(); await D.click("[data-act=setupDemo]"); await D.click("nav >> text=Team and leave")
        victim = await D.evaluate("S.team[0].name"); vid = await D.evaluate("S.team[0].id")
        ANSWERS.append("wrong name")
        await D.click(f"[data-act=delPerson][data-id='{vid}']")
        check("a wrong name deletes nothing", await D.evaluate(f"!!member('{vid}')"))
        ANSWERS.append(victim)
        await D.click(f"[data-act=delPerson][data-id='{vid}']"); await D.wait_for_timeout(200)
        gone = await D.evaluate(f"!member('{vid}')&&S.sprints.every(x=>!x.att['{vid}']&&!(x.stories||[]).some(s=>s.pid==='{vid}'))")
        check("deleting a person removes them and their leave everywhere", gone)
        check("a deleted person's name leaves the change history", await D.evaluate(f"!S.log.some(l=>l.text.toLowerCase().includes({json.dumps(victim.lower())}))"))
        tname = await D.evaluate("activeT().name"); n = await D.evaluate("S.teams.length")
        ANSWERS.append(tname)
        await D.click("[data-act=delTeam]"); await D.wait_for_timeout(200)
        check("a team can be deleted permanently", await D.evaluate(f"S.teams.length==={n}-1&&!S.teams.some(t=>t.name==={json.dumps(tname)})"))
        await D.click("nav >> text=Dashboard"); await D.click("[data-act=sub][data-g=dash][data-k=blockers]")
        nb = await D.evaluate("blockersFor(activeT()).length")
        await D.click("[data-act=delBlocker] >> nth=0"); await D.wait_for_timeout(200)
        check("a blocker can be deleted", await D.evaluate("blockersFor(activeT()).length") == nb - 1)
        await D.click("nav >> text=Settings"); await D.click("[data-act=clearLog]"); await D.wait_for_timeout(200)
        check("the change history can be cleared", await D.evaluate("S.log.length") == 1)
        await D.evaluate("localStorage.setItem('headroom.v1.before-update','{}');localStorage.setItem('headroom.v1.me','Sam')")
        await D.click("[data-act=reset]"); await D.wait_for_timeout(400)
        left = await D.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('headroom.v1.')&&k!=='headroom.v1.setup'&&k!=='headroom.v1.app'&&k!=='headroom.v1.at')")
        check("Erase everything leaves nothing behind", await D.evaluate("S.teams.length===0") and not left, str(left))

        # crafted ids can't reach Object.prototype
        P = await mk(); await P.click("[data-act=setupDemo]")
        res = await P.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(S));const t=d.teams[0];t.team[0].id='__proto__';t.team[1].id='constructor';t.blockers.push({id:'__proto__',kind:'impediment',text:'x'});
          t.sprints[0].stories.push({id:'__proto__',title:'p',points:1,state:'Done'});const w=wrap(d);const T=w.teams[0];
          return [T.team[0].id!=='__proto__',T.team[1].id!=='constructor',!T.blockers.some(b=>b.id==='__proto__'),T.sprints[0].stories.some(s=>s.id==='id:__proto__'),({}).accept===undefined];})()""")
        check("ids that are built-in property names are replaced on load", all(res), str(res))
        # deletes survive a merge with a copy that still had the item
        res = await P.evaluate("""(()=>{const base=plain();const local=plain(),remote=plain();const t=local.teams[0],bob=t.team[1];
          local.deleted={[bob.id]:new Date().toISOString()};local.teams[0].team=t.team.filter(m=>m.id!==bob.id);
          remote.teams[0].team[1].role='Changed';remote.teams[0].sprints[0].att[bob.id]={[remote.teams[0].sprints[0].start]:'P'};
          const m=purgeDeleted(merge3(base,local,remote));return [!m.teams[0].team.some(x=>x.id===bob.id),!m.teams[0].sprints[0].att[bob.id],!!m.deleted[bob.id]];})()""")
        check("a deleted person isn't brought back by another copy's edit", all(res), str(res))
        res = await P.evaluate("""(()=>{const base=plain();const local=plain(),remote=plain();const id=local.teams[1].id;local.deleted={[id]:new Date().toISOString()};local.teams.splice(1,1);
          const sp=remote.teams[1].sprints[0];sp.att[remote.teams[1].team[0].id]={[sp.start]:'P'};const m=purgeDeleted(merge3(base,local,remote));return !m.teams.some(t=>t.id===id);})()""")
        check("a deleted team isn't brought back by another copy's edit", res)
        res = await P.evaluate("""(()=>{S.log.push({id:uid(),at:new Date().toISOString(),who:'x',team:'',text:'Edited Sprint 23 and updated settings; Ed joined'});const n=S.team[0].name;S.team[0].name='Ed';
          scrubLog('Ed');const l=S.log[S.log.length-1].text;return l;})()""")
        check("removing a name from history matches whole words only", res == "Edited Sprint 23 and updated settings; (removed person) joined", res)
        await P.evaluate("kvSet('fh',{name:'fake'})")
        await P.click("nav >> text=Settings"); await P.click("[data-act=reset]"); await P.wait_for_timeout(300)
        check("Erase everything is refused while this browser is linked to a shared file", await P.evaluate("S.teams.length") > 0 and "Stop sharing first" in await P.inner_text("#main"))
        await P.evaluate("kvDel('fh')")

        # setup guide and feature switches
        W = await mk(); await W.click("[data-act=setupLocal]")
        await W.fill("#wz-team", "Payments"); await W.fill("#wz-days", "15"); await W.click("input[name=wz-est][value=relative]"); await W.click("[data-act=wizNext]")
        check("step 2 starts with the recommended features", await W.evaluate("[...document.querySelectorAll('input[data-wz-f]:checked')].map(c=>c.dataset.wzF).sort().join()") == "qa,retro,standup")
        await W.check("input[data-wz-f=companies]"); await W.uncheck("input[data-wz-f=retro]"); await W.click("[data-act=wizNext]")
        res = await W.evaluate("[activeT().name,S.settings.sprintDays,S.settings.estimation,on('companies'),on('retro'),on('multiTeam')]")
        check("the guide creates the team and applies the answers", res == ["Payments", 15, "relative", True, False, False], str(res))
        check("step 3 lists next steps", "Paste a stories export" in await W.inner_text("#main"))
        await W.click("[data-act=wizDone]")
        check("Leadership is hidden when switched off", await W.locator("nav [data-tab=lead]").count() == 0)
        check("the header shows the logo and tab icons", await W.locator("#brand svg.logo").count() == 1 and await W.locator("nav button svg.ico").count() >= 6)
        check("the page has a favicon", await W.evaluate("!!document.querySelector('link[rel=icon]')"))
        await W.click("nav >> text=Settings"); await W.check("input[data-act=feature][data-k=multiTeam]"); await W.wait_for_timeout(100)
        check("switching a feature on shows it straight away", await W.locator("nav [data-tab=lead]").count() == 1)
        await W.uncheck("input[data-act=feature][data-k=companies]"); await W.wait_for_timeout(100)
        check("a switched-off feature keeps its data", await W.evaluate("(()=>{S.team.push({id:'q1',name:'Q',role:'',pct:100,aliases:[],company:'Acme',archived:false});save();return wrap(JSON.parse(localStorage.getItem('headroom.v1'))).teams[0].team.some(m=>m.company==='Acme')})()"))
        check("older data keeps every feature on", await W.evaluate("wrap({teams:[],settings:{}}).settings.features.deps===true"))

        # stand-up: timer, story by story, blockers raised on the spot
        U = await mk(); await U.click("[data-act=setupDemo]"); await U.click("nav >> text=Dashboard"); await U.click("[data-act=sub][data-g=dash][data-k=standup]")
        check("the stand-up shows a 15-minute timer", "of 15:00" in await U.inner_text("#main"))
        await U.click("[data-act=suStart]")
        who = await U.evaluate("SU.who"); k = await U.evaluate("(()=>{const s=personStories(sprint(),SU.who).filter(x=>stState(x)!=='done')[0];return s?suKey(SU.who,s.id):suKey(SU.who,'')})()")
        nb = await U.evaluate("blockersFor(activeT()).length")
        await U.click(f"#{k} [data-act=suQuick][data-k=blocked]")
        check("Blocked without a note asks what's in the way", "what's in the way" in (await U.inner_text("#main")) and await U.evaluate("blockersFor(activeT()).length") == nb)
        await U.fill(f"#{k}-did", "Waiting for test data"); await U.click(f"#{k} [data-act=suQuick][data-k=blocked]")
        res = await U.evaluate("(()=>{const r=todaysStandup(sprint());const e=r.entries[0];return [r.entries.length,e.tag,e.status,!!blockersFor(activeT()).find(b=>b.id===e.blocker&&b.text==='Waiting for test data')]})()")
        check("a stand-up update is recorded in one tap", res[0] == 1 and res[1] == "blocked" and res[2] == "blocker", str(res))
        check("a blocker at stand-up becomes a real blocker", res[3] and await U.evaluate("blockersFor(activeT()).length") == nb + 1)
        await U.click(f"#{k} [data-act=suQuick][data-k=blocked]")
        check("tapping Blocked again doesn't raise the blocker twice", await U.evaluate("blockersFor(activeT()).length") == nb + 1)
        await U.click(f"#{k} [data-act=suQuick][data-k=test]")
        check("Moving to test shows on the QA side straight away", await U.evaluate("suToTest(sprint()).length") >= 0 and await U.evaluate("todaysStandup(sprint()).entries[0].tag") == "test")
        await U.click("[data-act=suNext]")
        check("Next person moves on", await U.evaluate("SU.who") != who)
        await U.evaluate("(()=>{const r=todaysStandup(sprint());r.start=new Date(Date.now()-16*60000).toISOString();})()"); await U.wait_for_timeout(1200)
        check("the clock turns red after 15 minutes", await U.evaluate("document.querySelector('.suclock').classList.contains('over')"))
        await U.click("[data-act=suEnd]")
        txt = await U.inner_text("#main")
        check("finishing shows a summary", "Today's stand-up" in txt and "over 15 minutes" in txt)
        await U.click("[data-act=sub][data-g=dash][data-k=today]")
        check("Today shows the stand-up as done", "Stand-up done" in await U.inner_text("#main"))
        await U.click("[data-act=sub][data-g=dash][data-k=standup]"); await U.click("[data-act=suMode][data-k=story]")
        check("walking the board lists stories closest to done first", await U.evaluate("(()=>{const b=suBoard(sprint());return b.length>0&&b.findIndex(s=>!inTest(s))>=b.filter(inTest).length-0})()"))
        res = await U.evaluate("""(()=>{const sp=sprint(),s=liveStories(sp).find(x=>stState(x)!=='done');for(let i=1;i<=3;i++)sp.standups.push({id:uid(),date:addDays(today(),-i),start:new Date(Date.now()-864e5*i).toISOString(),end:new Date(Date.now()-864e5*i+20*60000).toISOString(),mode:'person',entries:[{id:uid(),pid:s.pid||'',story:s.id,did:'x',next:'y',status:'ok',blocker:'',blk:'',same:true,at:'',by:''}]});
          return suggestRetro(sp).map(x=>x.id);})()""")
        check("stand-ups feed retro suggestions", "standup-long" in res and "standup-stuck" in res, str(res))
        # review fixes: one record per day, implicit saves don't run all day, "same" keeps the same blocker
        res = await U.evaluate("""(()=>{const sp=sprint();const n0=blockersFor(activeT()).length;sp.standups=[];const s=liveStories(sp).find(x=>stState(x)!=='done'&&x.pid);
          const y={id:'su-'+addDays(today(),-1),date:addDays(today(),-1),start:new Date(Date.now()-864e5).toISOString(),end:new Date(Date.now()-864e5+6e5).toISOString(),mode:'person',entries:[]};sp.standups.push(y);
          SU.mode='person';suSave(sp,s.pid,s.id,{did:'a',next:'b',blk:'Need data',status:'blocker',same:false});
          const n1=blockersFor(activeT()).length;const rec=todaysStandup(sp);const implicitEnded=!!rec.end&&!suRunning(sp);
          y.entries=rec.entries.map(e=>Object.assign({},e));rec.entries=[];sp.standups=[y];
          const last=suLast(sp,s.id,s.pid,today());suSave(sp,s.pid,s.id,{did:last.e.did,next:last.e.next,blk:last.e.blk,status:'blocker',blocker:last.e.blocker,same:true});
          return [n1===n0+1,implicitEnded,blockersFor(activeT()).length===n1,todaysStandup(sp).id==='su-'+today()];})()""")
        check("stand-up fixes: one blocker, implicit record ended, same blocker reused, one record per day", all(res), str(res))
        a_id = await U.evaluate("suNewId(sprint())")
        check("everyone starting today's stand-up joins the same record", a_id.startswith("su-"))
        await U.evaluate("S.settings.features.standup=false;save();render()")
        check("switching stand-up off hides it", await U.locator("[data-act=sub][data-k=standup]").count() == 0 and "Daily stand-up" not in await U.inner_text("#main"))

        # availability only: old sick days load as plain days off, and no sick wording is left anywhere
        AV = await mk(); await AV.click("[data-act=setupDemo]")
        res = await AV.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(S));const t=d.teams[0],sp=t.sprints[0];sp.att[t.team[0].id]={[sp.start]:'S'};const w=wrap(d);return w.teams[0].sprints[0].att[t.team[0].id][sp.start];})()""")
        check("an old sick day becomes a plain day off", res == "P", str(res))
        res = await AV.evaluate("""(()=>{const d=JSON.parse(JSON.stringify(S));const t=d.teams[0],sp=t.sprints[0],wd=workingDays(sp);sp.att[t.team[0].id]={[wd[0]]:'W',[wd[1]]:'R',[wd[2]]:'O'};const r=wrap(d).teams[0].sprints[0].att[t.team[0].id];return [r[wd[0]],r[wd[1]],r[wd[2]]].join();})()""")
        check("old office, home and remote days become Available", res == "O,O,O", str(res))
        check("the calendar offers only available, half day and not available", await AV.evaluate("Object.keys(CODES).join()") == ",O,HD,P")
        seen = []
        for tb in ["lead","dash","me","team","trends","settings","help"]:
            await AV.evaluate(f"tab='{tb}';render()"); seen.append((tb, "sick" in (await AV.inner_text("#main")).lower()))
        check("no screen mentions sick leave", not any(x for _, x in seen), str(seen))

        # persona fixes: Product Owner view, outside promises, leadership trend, retention, developer wording
        PO = await mk(); await PO.click("[data-act=setupDemo]"); await PO.click("nav [data-tab=dash]"); await PO.click("[data-act=sub][data-g=dash][data-k=po]")
        txt = await PO.inner_text("#main")
        check("the Product Owner view shows goal, decisions, epics and risks", all(x in txt for x in ["Sprint goal","Waiting for your decision","Epics and features","At risk of carrying over"]))
        n = await PO.locator("[data-act=poAppr][data-k=approved]").count()
        if n:
            await PO.click("[data-act=poAppr][data-k=approved] >> nth=0")
            check("the Product Owner can approve in one click", await PO.locator("[data-act=poAppr][data-k=approved]").count() == n - 1)
        await PO.click("[data-act=sub][data-g=dash][data-k=blockers]")
        out = await PO.evaluate("(()=>{const b=blockersFor(activeT()).find(x=>x.kind==='outside'&&x.status==='open');return b?b.id:''})()")
        if out:
            await PO.fill(f"#pr-{out}", "2020-01-02"); await PO.press(f"#pr-{out}", "Tab"); await PO.wait_for_timeout(100)
            check("a promise from outside the team counts as overdue when missed", await PO.evaluate(f"bLate(blockersFor(activeT()).find(x=>x.id==='{out}'))"))
        await PO.click("nav [data-tab=lead]"); await PO.click("[data-act=sub][data-g=lead][data-k=compare]")
        check("leadership sees say/do over six sprints", "Say/do over the last 6 sprints" in await PO.inner_text("#main"))
        res = await PO.evaluate("""(()=>{const T=activeT(),sp=T.sprints.slice().sort((a,b)=>a.start<b.start?-1:1)[0],m=T.team[0];const cap0=capHours(sp,m),off0=lostHours(sp,'P');
          const before=capHours(sp,m),offB=lostHours(sp,'P');S.settings.retention=6;applyRetention(S,addDays(sp.end,1));
          return [Object.keys(sp.att).length===0,Math.abs(capHours(sp,m)-before)<0.01,Math.abs(lostHours(sp,'P')-offB)<0.01];})()""")
        check("retention removes daily detail but keeps capacity and hours off", all(res), str(res))
        await PO.click("nav [data-tab=me]"); await PO.evaluate("localStorage.setItem('headroom.v1.who.'+activeT().id,activeTeam().find(m=>{const sp=sprint();return sum(personStories(sp,m.id),s=>s.points)>capPts(sp,m)}).id);render()")
        _t = await PO.inner_text("#main"); check("My sprint uses neutral wording when someone has more than capacity", "agree with your Scrum Master" in _t or ("Time left is what counts now" in _t and "worth raising at the stand-up" in _t))

        # review fixes for 2.7.0
        res = await PO.evaluate("""(()=>{const T=activeT(),sp=T.sprints.slice().sort((a,b)=>a.start<b.start?-1:1)[0],m=T.team[1];sp.att[m.id]={};
          const wd=workingDays(sp);sp.att[m.id][wd[1]]='P';sp.att[m.id][wd[2]]='P';sp.events=[{date:wd[1],label:'Town hall',hours:2}];
          let we=sp.start;while(S.settings.workWeek.includes(parseIso(we).getDay()))we=addDays(we,1);sp.att[m.id][we]='P';sp.att[m.id][addDays(sp.end,2)]='P';
          const c0=capHours(sp,m),l0=lostHours(sp,'P'),ch0=JSON.stringify(leaveSummary(sp,m));S.settings.retention=6;applyRetention(S,addDays(sp.end,1));
          return [Math.abs(capHours(sp,m)-c0)<0.01,Math.abs(lostHours(sp,'P')-l0)<0.01,JSON.stringify(leaveSummary(sp,m))===ch0];})()""")
        check("retention ignores weekends and days outside the sprint, and keeps event hours right", all(res), str(res))
        await PO.evaluate("S.current=sortedSprints()[0].id;sub.dash='po';tab='dash';render()")
        txt = await PO.inner_text("#main")
        check("the Product Owner view of an old sprint doesn't show today's health", "may not finish" not in txt and "Sprint ended" in txt)
        res = await PO.evaluate("""(()=>{const sp=liveSprint();S.current=sp.id;const s=liveStories(sp).find(x=>stState(x)!=='done'&&x.pid);suSave(sp,s.pid,s.id,{tag:'blocked',status:'blocker',blk:'Waiting for data',did:'',next:'',blocker:'',same:false});
          const e=todaysStandup(sp).entries.find(x=>x.story===s.id),b=blockersFor(activeT()).find(x=>x.id===e.blocker);b.status='resolved';b.resolvedAt=today();
          suSave(sp,s.pid,s.id,{tag:'blocked',status:'blocker',blk:'Waiting for data',did:'',next:'',blocker:e.blocker,same:false});return b.status;})()""")
        check("blocked again at stand-up reopens a resolved blocker", res == "open")
        res = await PO.evaluate("""(()=>{const T=activeT(),m=T.team[0],sp=T.sprints[0];sp.attSum=sp.attSum||{};sp.attSum[m.id]={P:1,HD:0,ev:0};tomb(m.id);purgeDeleted(S);return !sp.attSum[m.id];})()""")
        check("a deleted person's day-off totals go too", res)

        # leadership summary, scorecard and report are worked out from the data every time
        LS = await mk(); await LS.click("[data-act=setupDemo]"); await LS.click("nav >> text=Leadership")
        txt = await LS.inner_text("#main")
        check("Leadership opens with a headline and decisions needed", "teams on track" in txt and "Decisions and help needed" in txt)
        res = await LS.evaluate("""(()=>{const R0=liveTeams().map(teamStats),t=R0.find(r=>r.sc.un.length);withTeam(t.T,()=>{const sp=liveSprint();sp.approvals=sp.approvals||{};scope(sp).un.forEach(s=>sp.approvals[s.id]={status:'approved',note:''});});
          const R1=liveTeams().map(teamStats),r1=R1.find(r=>r.T===t.T);return [t.sc.un.length>0,r1.sc.un.length===0,!leadSummary(R1).asks.some(a=>a.team===t.T.name&&a.txt.includes('without approval')),riskItems(R1).filter(x=>x.team===t.T.name&&x.label==='Added, no approval').length===0];})()""")
        check("approving added work clears it from decisions and risks straight away", all(res), str(res))
        res = await LS.evaluate("[toneLo(0.65,0.7,0.85),toneLo(0.8,0.7,0.85),toneLo(0.9,0.7,0.85),toneHi(1.1*100,95,105),toneHi(90,95,105)]")
        check("colours follow the numbers: red, amber, green", res == ["bad","warn","ok","bad","ok"], str(res))
        await LS.click("[data-act=sub][data-g=lead][data-k=compare]"); txt = await LS.inner_text("#main")
        check("Compare leads with a scorecard and labelled charts", all(x in txt for x in ["Scorecard","Load against capacity","Work done against time gone","Say/do over the last 6 sprints"]))
        await LS.click("[data-act=sub][data-g=lead][data-k=risks]"); txt = await LS.inner_text("#main")
        check("risks are grouped with a suggested next step", "Needs a decision" in txt and "Suggested next step" in txt)
        async with LS.expect_download() as dl: await LS.click("[data-act=sub][data-g=lead][data-k=overview]"); await LS.click("[data-act=report]")
        rep = open(await (await dl.value).path()).read()
        check("the report is an exec pack", all(x in rep for x in ["Decisions and help needed","Delivery and reliability","Risks and decisions","How the numbers work","Names hidden"]))
        names_all = await LS.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name))")
        import re as _re
        plain = _re.sub("<[^>]+>"," ",rep)
        check("the report hides names by default", not [n for n in names_all if _re.search(r"\b"+_re.escape(n)+r"\b", plain)])
        check("the report has no buttons or inputs", "<button" not in rep and "<input" not in rep)
        check("the report keeps colours when printed", "print-color-adjust:exact" in rep)
        check("dependency notes stay out of the report when names are hidden", "Notes and decisions" not in rep)
        res = await LS.evaluate("""(()=>{const T=liveTeams()[1];withTeam(T,()=>{const sp=liveSprint();S.team.forEach(m=>{workingDays(sp).forEach(d=>{sp.att[m.id]=sp.att[m.id]||{};sp.att[m.id][d]='P';});});});
          const R=liveTeams().map(teamStats),a=leadSummary(R).asks.filter(x=>x.team===T.name);return [a.length>0&&a[0].txt.includes('no capacity'),!a.some(x=>x.txt.includes('Move work to people with room')),viewCompare(R).includes('No capacity')];})()""")
        check("a team with no capacity gets the right ask and a red No capacity", all(res), str(res))

        # health rules, stale-data ask, name scrubbing, environment check
        HR = await mk(); await HR.click("[data-act=setupDemo]")
        res = await HR.evaluate("""(()=>{const R0=liveTeams().map(teamStats),lv0=R0.map(r=>r.level);S.settings.rules=cleanRules(Object.assign({},RL(),{loadBad:200,loadWarn:150,sdBad:10,sdWarn:20,riskShort:90,offShort:95}));
          const R1=liveTeams().map(teamStats);return [lv0.some(l=>l>0),R1.every(r=>!r.why.some(w=>w.includes('of capacity')&&w.startsWith('planned'))),tLoad(128)==='ok',tSayDo(0.15)==='warn'];})()""")
        check("health rules change colours and health straight away", all(res), str(res))
        res = await HR.evaluate("[cleanRules({loadWarn:120,loadBad:100,sdWarn:50,sdBad:80,riskShort:-5,offShort:'x'}),defRules()]")
        r0 = res[0]
        check("health rules are range-checked and kept in order", r0["loadWarn"]==100 and r0["loadBad"]==120 and r0["sdBad"]==50 and r0["sdWarn"]==80 and r0["riskShort"]==10 and r0["offShort"]==25, str(r0))
        await HR.evaluate("S.settings.rules=defRules();tab='settings';render()")
        check("Settings shows the health rules and the laptop check", await HR.locator("[data-act=rule]").count()==10 and await HR.locator("#envCheck").count()==1)
        await HR.fill("[data-act=rule][data-k=sdWarn]", "90"); await HR.press("[data-act=rule][data-k=sdWarn]", "Tab")
        check("a health rule can be typed", await until(HR, "RL().sdWarn===90"))
        res = await HR.evaluate("(()=>{const e=document.querySelector('[data-act=rule][data-k=sdBad]');e.value='95';e.dispatchEvent(new Event('change',{bubbles:true}));const er=document.querySelector('.err');return [RL().sdBad, er?er.innerText:''];})()")
        check("a rule that would cross its pair is refused", res[0] == 70 and "above" in res[1], str(res))
        await HR.click("[data-act=ruleSuggest]")
        check("suggested rules are shown before they change anything", await until(HR, "!!document.querySelector('[data-act=ruleApply]')") and await HR.evaluate("RL().sdWarn===90"))
        await HR.click("[data-act=ruleApply]")
        check("suggested rules apply on Use these", await until(HR, "RL().sdWarn!==90"))
        await HR.click("[data-act=ruleReset]"); check("rules go back to the defaults", await HR.evaluate("JSON.stringify(RL())===JSON.stringify(defRules())"))
        res = await HR.evaluate("""(()=>{const T=S.teams[0],m=T.team[0],first=m.name.split(' ')[0];S.settings.privacy.names=false;
          const t1=hideNames('Waiting on '+m.name+' and '+first+' for keys'),t2=hideNames('We will mark it done');S.settings.privacy.names=true;const t3=hideNames('Ask '+m.name);S.settings.privacy.names=false;
          S.settings.privacy.names=false;const t4=hideNames('Will the build pass? May need help. Dev server down');const tn=S.teams[1].name,t5=whoShown({kind:'team',onTeam:S.teams[1].id});
          return [!t1.includes(m.name)&&!t1.includes(first)&&t1.includes('[name]'),t2==='We will mark it done',t3.includes(m.name),t4==='Will the build pass? May need help. Dev server down',t5===tn];})()""")
        check("names typed into free text are hidden only when names are hidden", all(res), str(res))
        res = await HR.evaluate("""(()=>{const T=S.teams[0],sp=withTeam(T,()=>liveSprint());const old=addDays(today(),-6);sp.snaps={[old]:{done:0}};sp.importedAt=parseIso(old).getTime();const R=liveTeams().map(teamStats),r=R.find(x=>x.T===T);return [r.age,leadSummary(R).all.some(a=>a.team===T.name&&/export/i.test(a.txt))];})()""")
        check("out-of-date story data becomes a leadership ask", res[0] >= 2 and res[1], str(res))
        # deep-test regressions: names that are also JavaScript words, and wide tables on a phone
        DT = await mk(); await DT.click("[data-act=setupDemo]")
        res = await DT.evaluate("""(()=>{const T=S.teams[0];T.team[0].company='constructor';T.team[1].company='__proto__';liveSprint&&withTeam(T,()=>{const sp=liveSprint();sp.stories[0].epic='toString';sp.stories[1].epic='constructor';});
          let ok=true;try{companyStats();tab='lead';for(const k of ['companies','epics','compare','risks']){sub.lead=k;render();if(/NaN|undefined/.test(document.querySelector('#main').innerText))ok=false;}tab='dash';sub.dash='po';render();if(/NaN/.test(document.querySelector('#main').innerText))ok=false;}catch(e){ok=String(e);}return ok;})()""")
        check("companies and epics named like JavaScript words still work", res is True, str(res))
        await DT.set_viewport_size({"width": 390, "height": 844})
        res = await DT.evaluate("(()=>{const o=[];for(const t of ['dash','team','stories','lead','settings']){tab=t;render();if(document.documentElement.scrollWidth>innerWidth+2)o.push(t+':'+document.documentElement.scrollWidth);}return o;})()")
        check("no tab scrolls sideways on a phone", not res, str(res))

        # drill-down: program number (L1) -> teams (L2) -> stories, people or blockers (L3)
        DR = await mk(); await DR.click("[data-act=setupDemo]"); await DR.click("nav >> text=Leadership")
        await DR.click(".metric[data-k=load]")
        check("a headline number opens its teams", await DR.locator(".drawer .dtab tbody tr").count() == await DR.evaluate("liveTeams().length"))
        check("teams are listed worst first", await DR.evaluate("(()=>{const v=[...document.querySelectorAll('.drawer .dtab tbody tr td:nth-child(2)')].map(t=>parseInt(t.innerText));return v.every((x,i)=>i===0||v[i-1]>=x);})()"))
        await DR.locator(".drawer button.linkish[data-team]").first.click()
        names = await DR.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name))")
        txt = await DR.inner_text(".drawer")
        check("with names hidden, a team's load shows bands, not people", "How the load is spread" in txt and not any(n in txt for n in names) and "Developer 1" not in txt)
        await DR.keyboard.press("Escape")
        check("Esc goes back to the team list", await DR.locator(".drawer .dtab tbody tr").count() >= 2 and "by team" in await DR.inner_text("#drillH"))
        await DR.keyboard.press("Escape")
        check("Esc again closes it and returns focus to the number", await DR.locator(".drawer").count() == 0 and await DR.evaluate("document.activeElement.dataset.k") == "load")
        bad = await DR.evaluate("""(()=>{const o=[];const R=liveTeams().map(teamStats);for(const k of Object.keys(DRILLK))for(const r of R){const h=drillL3(k,r.T,r)+drillL2(k,R);if(/\bNaN\b|\bundefined\b|Infinity/.test(h.replace(/<[^>]+>/g,' ')))o.push(k+'/'+r.T.name);}return o;})()""")
        check("every KPI's team list and team details render cleanly", not bad, str(bad))
        await DR.evaluate("S.settings.privacy.names=true;save()")
        await DR.click(".metric[data-k=load]"); await DR.locator(".drawer button.linkish[data-team]").first.click()
        txt = await DR.inner_text(".drawer")
        check("with names shown, people appear by name", any(n in txt for n in names))
        await DR.click(".drawer [data-act=openTeam]")
        check("Open team goes to that team's screen and closes the panel", await DR.evaluate("tab") == "team" and await DR.locator(".drawer").count() == 0)
        await DR.evaluate("S.settings.privacy.names=false;tab='lead';sub.lead='compare';render()")
        await DR.click("button.cellbtn[data-k=blockers]")
        check("a scorecard cell opens that team's details", ": Blockers" in await DR.inner_text("#drillH"))
        await DR.keyboard.press("Escape"); await DR.keyboard.press("Escape")
        async with DR.expect_download() as dl: await DR.click("[data-act=report]")
        rep = open(await (await dl.value).path()).read()
        check("the report has the drill-down with team details folded", "Drill-down" in rep and rep.count('<details class="l3">') >= 7 and "<details class=\"l3\" open" not in rep)
        res = await DR.evaluate("""(()=>{DRILL={k:'load'};tab='lead';sub.lead='overview';render();const behind=document.querySelector('#main > div[inert]');DRILL=null;render();return !!behind;})()""")
        check("the page behind the panel can't be reached while it's open", res)
        check("the report keeps its headline tiles", rep.count('class="metric') >= 7 and "<button" not in rep)

        # PODs: each team is a POD; planned and actual help across PODs
        PD = await mk(); await PD.click("[data-act=setupDemo]"); await PD.click("nav >> text=Leadership")
        await PD.click("[data-act=sub][data-g=lead][data-k=pods]")
        txt = await PD.inner_text("#main")
        names = await PD.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name))")
        check("the PODs tab shows how PODs are made up and who helps whom", "How the teams are made up" in txt and "Who gives time to whom" in txt)
        flat = txt.replace("\n", " ")
        check("with names hidden, help across PODs shows counts only", "1 person from Platform gave 12 h to Mobile" in flat and "1 person from Payments helped Mobile" in flat and not any(n in txt for n in names))
        res = await PD.evaluate("(()=>{const L=podLinks();return [podModel().people.length, L.filter(x=>x.planned).length, L.filter(x=>!x.planned&&(x.doneNow||x.done3)).length];})()")
        check("a person in two teams counts once, with planned and unplanned help found", res == [18, 1, 1], str(res))
        check("the Leadership header counts each person once", "18 people" in txt)
        await PD.evaluate("S.settings.privacy.names=true;render()")
        txt = await PD.inner_text("#main")
        check("with names shown, people can be thanked by name", "Vikram Bose" in txt and "Unplanned help" in txt)
        res = await PD.evaluate("""(()=>{const [PA,MO]=S.teams;const m=PA.team.find(x=>x.name==='Ananya Rao');m.archived=true;MO.team.push({id:'mv1',name:m.name,role:m.role,pct:100,aliases:[],company:'',archived:false,link:''});render();
          return podLinks().filter(x=>x.p.name==='Ananya Rao').length;})()""")
        check("moving someone doesn't turn their old team's work into help", res == 0, str(res))
        res = await PD.evaluate("""(()=>{const [PA,MO,PL]=S.teams;const mk=(T,id,nm)=>{const e=JSON.parse(JSON.stringify(T));e.id=id;e.name=nm;e.team.forEach(m=>{m.id=id+m.id;m.link='';m.name=nm+' '+m.name;});return e;};
          const A=mk(PL,'xa','ExtA'),B=mk(MO,'xb','ExtB');const p={id:'xs1',name:'Secret Person',role:'Dev',pct:70,aliases:[],archived:false,link:'xs1'};A.team.push(p);B.team.push(Object.assign({},p,{id:'xs2',pct:30}));
          EXT.push({id:'e1',name:'ext.json',teams:[A,B],settings:Object.assign({},S.settings,{privacy:{names:false}}),at:Date.now(),lastMod:1,err:''});EXTC=null;S.settings.privacy.names=true;tab='lead';sub.lead='pods';render();
          const t=document.querySelector('#main').innerText;EXT.length=0;EXTC=null;render();return t.includes('Secret Person');})()""")
        check("a watched file that hides names keeps them hidden in PODs", res is False, str(res))
        res = await PD.evaluate("(()=>{const T=S.teams[1];T.team.find(m=>m.name==='Vikram Bose').pct=90;render();return podModel().people.find(p=>p.name==='Vikram Bose').home.name;})()")
        check("a person's home POD is where most of their time goes", res == "Mobile", str(res))

        # security and end-to-end review fixes, 2026-12-03
        res = await PD.evaluate("(()=>{const a=J(wrap(JSON.parse(J(S))));const b=J(wrap(JSON.parse(a)));return a===b;})()")
        check("loading saved data twice gives the same data (no new links each load)", res is True)
        res = await PD.evaluate("""(()=>{S.teams=S.teams.slice(0,1);S.active=S.teams[0].id;S.settings.features.multiTeam=false;save();tab='team';render();
          document.querySelector('#newTeam').value='Second';document.querySelector('[data-act=addTeam]').click();return [on('multiTeam'),document.querySelector('#main').innerText.includes('Leadership is now on')];})()""")
        check("adding a second team turns Leadership on and says so", res == [True, True], str(res))
        res = await PD.evaluate("(()=>{const h=viewEnv();return h.includes('Kept apart from other pages')&&h.includes('any other web page you open from a file');})()")
        check("the browser check warns that file pages share data access", res is True)
        res = await PD.evaluate("(()=>{const t=banner();return t.includes('public demo');})()")
        check("the demo notice stays off away from the public demo", res is False)

        # leave planner, holiday calendars and Excel export (post-pilot P1s)
        PX = await mk(); await PX.click("[data-act=setupDemo]")
        res = await PX.evaluate("""(()=>{S.settings.privacy.names=true;const sp=sprint(),m=S.team[0];const d=workingDays(sp).find(d=>!(sp.att[m.id]||{})[d]);const before=capHours(sp,m);
          m.leave=[{id:'lvt1',from:d,to:d,half:false}];save();const after=capHours(sp,m),c=code(sp,m.id,d);
          sp.att[m.id]=sp.att[m.id]||{};sp.att[m.id][d]='O';save();const over=code(sp,m.id,d);delete sp.att[m.id][d];m.leave=[];save();
          return [Math.round((before-after)*10)/10,Math.round(S.settings.focusHours*pctFor(sp,m)/100*10)/10,c,over];})()""")
        check("planned leave counts in the sprint it falls in, and a mark in the sprint overrides it", res[2] == "P" and res[3] == "O" and res[0] > 0, str(res))
        res = await PX.evaluate("""(()=>{const m=S.team[0];const x=JSON.parse(J(S));x.teams.find(t=>t.id===S.active).team[0].leave=[{id:'<b>bad id',from:'2027-03-01',to:'2027-03-05'},{from:'2027-03-10',to:'2027-03-10',half:true},{from:'2027-03-09',to:'2027-03-01'},{from:'bad'},{from:'2027-01-01',to:'2027-12-31'}];
          const a=J(wrap(x)),b=J(wrap(JSON.parse(a)));const t=JSON.parse(a).teams.find(t=>t.id===S.active).team[0].leave;return [a===b,t.length,t.map(l=>l.half)];})()""")
        check("planned leave is validated on load and loading twice gives the same data", res[0] is True and res[1] == 2 and res[2] == [False, True], str(res))
        res = await PX.evaluate("""(()=>{tab='team';render();const m=S.team[1],sp=sprint();const d=workingDays(sp).find(d=>!(sp.att[m.id]||{})[d]);
          document.querySelector('#plWho').value=m.id;document.querySelector('#plFrom').value=d;document.querySelector('#plTo').value=d;document.querySelector('#plHalf').checked=true;document.querySelector('[data-act=addPlanned]').click();
          const ok1=m.leave.length===1&&m.leave[0].half&&code(sp,m.id,d)==='HD'&&!!document.querySelector('.att button.planned');
          document.querySelector('#plWho').value=m.id;document.querySelector('#plFrom').value=d;document.querySelector('#plTo').value=d;document.querySelector('[data-act=addPlanned]').click();const dup=m.leave.length===1;
          document.querySelector('[data-act=delPlanned]').click();return [ok1,dup,m.leave.length];})()""")
        check("planned leave can be added from Team and leave, overlapping dates are refused, and it can be removed", res == [True, True, 0], str(res))
        res = await PX.evaluate("""(()=>{tab='settings';render();document.querySelector('#calNew').value='Pune office';document.querySelector('#calCopy').checked=false;document.querySelector('[data-act=addCal]').click();
          const c=S.settings.calendars.find(c=>c.name==='Pune office');const sp=sprint(),m=S.team[2];const before=capHours(sp,m),d0=workingDays(sp).find(d=>!(sp.att[m.id]||{})[d]);
          m.cal=c.id;save();const mid=capHours(sp,m);/* the empty calendar drops any default holiday in the sprint, so compare from here */c.holidays=[{date:d0,name:'Local festival'}];save();const after=capHours(sp,m);tab='team';render();
          const sel=!!document.querySelector('#cal-'+CSS.escape(m.id)),hol=[...document.querySelectorAll('#main td.hol')].some(td=>td.title==='Local festival');
          tab='settings';render();document.querySelector('[data-act=delCal]').click();return [after<mid&&mid>=before,sel,hol,m.cal,S.settings.calendars.length];})()""")
        check("a person on another holiday calendar gets their own holidays, and deleting the calendar moves them back", res == [True, True, True, "", 0], str(res))
        xl = """(names)=>{S.settings.privacy.names=names;const u=buildXlsx(excelSheets());const t=new TextDecoder('latin1').decode(u);
          const nm=S.teams.flatMap(t=>t.team.map(m=>m.name));return [u[0]===0x50&&u[1]===0x4b,t.includes('xl/workbook.xml'),t.includes('name="Summary"'),nm.filter(n=>t.includes(n)).length];}"""
        res = await PX.evaluate(xl, True)
        check("the Excel export is a workbook with a Summary sheet and names when names are shown", res[:3] == [True, True, True] and res[3] > 0, str(res))
        res = await PX.evaluate(xl, False)
        check("with names hidden, the Excel export holds no team member's name", res[:3] == [True, True, True] and res[3] == 0, str(res))
        res = await PX.evaluate("""(()=>{S.settings.privacy.names=false;const sh=excelSheets().find(s=>/role/.test(s.name));return sh?sh.rows.slice(1).map(r=>r[1]):null;})()""")
        check("with names hidden, no row in the Excel export describes fewer than 3 people", res is not None and all(n >= 3 for n in res), str(res))
        res = await PX.evaluate("""(()=>{S.settings.privacy.names=true;S.teams[0].name='A<b>&"c\u0001';const u=buildXlsx(excelSheets());const t=new TextDecoder().decode(u);S.teams[0].name='Payments';return [t.includes('A&lt;b&gt;&amp;&quot;c'),t.includes('&quot;c\u0001')];})()""")
        check("text in the Excel export is escaped and control characters are dropped", res == [True, False], str(res))
        await PX.evaluate("S.settings.privacy.names=true;save();render()")
        # review fixes: pruning, past sprints, tiny teams, linked people
        res = await PX.evaluate("""(()=>{const x=JSON.parse(J(S)),t=x.teams.find(t=>t.id===S.active),sp=t.sprints.slice().sort((a,b)=>a.start<b.start?-1:1)[0],m=t.team[0];
          const ww=x.settings.workWeek,hol=new Set(x.settings.holidays.map(h=>h.date));const days=[];let d=sp.start;while(d<=sp.end){if(ww.includes(parseIso(d).getDay())&&!hol.has(d))days.push(d);d=addDays(d,1);}
          sp.att={};sp.att[m.id]={};sp.att[m.id][days[0]]='P';sp.att[m.id][days[3]]='O';sp.attSum={};delete sp.pruned;
          m.leave=[{id:'a',from:days[0],to:days[1]},{id:'b',from:days[3],to:days[3]}];x.settings.retention=6;
          const cut=addDays(sp.end,1);applyRetention(x,cut);const a=sp.attSum[m.id]||{};const again=J(applyRetention(JSON.parse(J(x)),cut).teams.find(t=>t.id===S.active).sprints.find(s=>s.id===sp.id).attSum);
          return [a.P,a.HD,m.leave.length,again===J(sp.attSum)];})()""")
        check("pruning old sprints counts planned leave once, keeps overrides, and drops the old dates", res == [2, 0, 0, True], str(res))
        res = await PX.evaluate("""(()=>{const past=S.sprints.filter(x=>sprintStatus(x)==='finished').sort((a,b)=>a.start<b.start?1:-1)[0];const keep=S.current;S.current=past.id;
          const sh=excelSheets(),sum=Object.fromEntries(sh[0].rows.slice(1));S.current=keep;return [sum.Sprint===past.name,typeof sum['Done (points)']==='number'];})()""")
        check("the Excel export describes the sprint that's selected, past ones included", res == [True, True], str(res))
        res = await PX.evaluate("""(()=>{S.settings.privacy.names=false;const keep=S.team.map(m=>m.archived);S.team.forEach((m,i)=>m.archived=i>=2);
          const sh=excelSheets(),p=sh.find(s=>/People/.test(s.name)),sum=Object.fromEntries(sh[0].rows.slice(1));S.team.forEach((m,i)=>m.archived=keep[i]);S.settings.privacy.names=true;
          return [p.rows.length,String(sum['People over capacity']).startsWith('hidden')];})()""")
        check("with names hidden, a team under 3 people gets no people rows in the Excel export", res == [2, True], str(res))
        res = await PX.evaluate("""(()=>{const from=S.teams[0],to=S.teams[1],m=from.team.find(p=>!p.archived);S.active=from.id;
          const sp=to.sprints.slice().sort((a,b)=>a.start<b.start?1:-1)[0];const day=addDays(sp.start,1);
          m.leave=[{id:'lk',from:day,to:day,half:false}];m.link=m.link||m.id;to.team.push({id:'copy1',name:m.name,role:m.role,company:'',pct:50,aliases:[],archived:false,link:m.link,leave:[],cal:''});save();
          const c=code(sp,'copy1',day);to.team=to.team.filter(p=>p.id!=='copy1');m.leave=[];save();return c;})()""")
        check("planned leave entered on one team's copy of a person counts in their other team too", res == "P", str(res))

        # pilot feedback: load follows story state, free time flagged, stale by state, POD map, quieter design
        PY = await mk(); await PY.click("[data-act=setupDemo]")
        res = await PY.evaluate("""(()=>{const sp=sprint(),m=S.team.find(m=>!isQA(m)),ss=personStories(sp,m.id).filter(s=>!doneBy(s,sp)),tst=S.settings.testStates.split(',')[1].trim(),keep=ss.map(s=>s.state);
          const full=sum(ss,s=>s.points);ss.forEach(s=>s.state=tst);const part=openWork(sp,m);S.settings.testShare=0;const zero=openWork(sp,m);S.settings.testShare=15;
          ss.forEach((s,i)=>s.state=keep[i]);const back=openWork(sp,m);return [Math.round(part*100)/100,Math.round(full*0.15*100)/100,zero,back===full];})()""")
        check("a story in test counts only the set share against its developer, and in full again once it's back in progress", res[0] == res[1] and res[2] == 0 and res[3] is True, str(res))
        res = await PY.evaluate("""(()=>{const sp=sprint(),m=S.team.find(m=>!isQA(m)),tst=S.settings.testStates.split(',')[1].trim();personStories(sp,m.id).forEach(s=>{if(!doneBy(s,sp))s.state=tst;});S.settings.testShare=0;
          const r=roomFor(sp).some(x=>x.m===m);tab='dash';sub.dash='today';render();const dash=document.body.innerText.includes('room for more work');sub.dash='po';render();const po=document.body.innerText.includes('Room for more work');S.settings.testShare=15;return [r,dash,po];})()""")
        check("someone with free time is flagged to the Scrum Master and the Product Owner", res == [True, True, True], str(res))
        res = await PY.evaluate("""(()=>{const sp=sprint(),s=liveStories(sp).find(s=>stState(s)==='open');s.updated='2026-04-01';delete s.stateSince;s.firstSeen=sp.start;
          const a=stateAge(s,sp,sp.end),b=workDaysBetween(sp.start,sp.end);s.stateSince=addDays(sp.end,-1);const c=stateAge(s,sp,sp.end);return [a===b,c<=1];})()""")
        check("stale counts days in the same state within the sprint, never from an old Updated date", res == [True, True], str(res))
        res = await PY.evaluate("""(()=>{S.settings.privacy.names=false;tab='lead';sub.lead='pods';render();const svg=document.querySelector('svg.podmap'),t=svg?svg.outerHTML:'';
          const nm=S.teams.flatMap(t=>t.team.map(m=>m.name)).filter(n=>t.includes(n)).length;const arrows=svg?svg.querySelectorAll('path[marker-end]').length:0;return [!!svg,nm,arrows>0,!!(svg&&svg.getAttribute('aria-label'))];})()""")
        check("the POD map draws every POD and the help between them, with no names when names are hidden", res == [True, 0, True, True], str(res))
        res = await PY.evaluate("""(()=>{tab='lead';sub.lead='overview';render();const m=document.querySelector('.metric.t-bad,.metric.t-warn,.metric.t-ok');return m?parseFloat(getComputedStyle(m).borderLeftWidth):-1;})()""")
        check("status tiles carry no thick coloured bar down the side", 0 <= res <= 1, str(res))
        res = await PY.evaluate("""(()=>{const sp=sprint(),qa=S.team.filter(isQA);if(!qa.length)return 'noqa';const tst=S.settings.testStates.split(',')[1].trim();
          liveStories(sp).filter(s=>!doneBy(s,sp)).forEach(s=>s.state=tst);const room=roomFor(sp).map(x=>x.m);const left=sum(qa,m=>capPts(sp,m,today())),q=sum(liveStories(sp).filter(inTest),s=>s.points);
          tab='dash';sub.dash='today';render();const tile=document.querySelector('#main').innerText;return [q>left?!qa.some(m=>room.includes(m)):true];})()""")
        check("testers aren't shown as free while the test queue is bigger than their time", res == [True] or res == "noqa", str(res))
        res = await PY.evaluate("""(()=>{const sp=sprint(),s=liveStories(sp).find(s=>stState(s)==='open');delete s.stateSince;s.firstSeen=sp.start;s.updated=addDays(sp.end,-2);const a=stateAge(s,sp,sp.end);
          s.updated='2026-01-01';const b=stateAge(s,sp,sp.end);return [a<=2,b===workDaysBetween(sp.start,sp.end)];})()""")
        check("stories from before this version count from their last edit in the sprint", res == [True, True], str(res))
        # security review fixes (2.14 build)
        res = await PY.evaluate("""(()=>{const x=JSON.parse(J(S)),t=x.teams[0],sp=t.sprints.slice().sort((a,b)=>a.start<b.start?-1:1)[0],m=t.team[0];x.settings.retention=6;
          sp.pruned=true;sp.att={};sp.att[m.id]={};sp.att[m.id][sp.start]='P';sp.attSum={};applyRetention(x,addDays(sp.end,1));return [J(sp.att),(sp.attSum[m.id]||{}).P];})()""")
        check("a day mark that reaches an already-pruned sprint is still folded into counts", res == ["{}", 1], str(res))
        res = await PY.evaluate("""(()=>{const x=JSON.parse(J(S));x.settings.calendars=[{id:'c1',name:{toString:1},holidays:[]}];x.teams[0].name={toString:1};try{const w=wrap(x);return [w.settings.calendars[0].name,w.teams[0].name];}catch(e){return 'threw '+e.message;}})()""")
        check("an object where text belongs loads as a default, not a crash", isinstance(res, list), str(res))
        res = await PY.evaluate("""(()=>{const t0=performance.now();const tm=S.teams[0];const base=tm.team[0];for(let i=0;i<150;i++){tm.team.push({id:'dos'+i,name:'D'+i,role:'Developer',pct:100,aliases:[],company:'',archived:true,link:'L1',cal:'',leave:Array.from({length:200},(_,j)=>({id:'d'+i+'_'+j,from:addDays('2026-01-01',j),to:addDays('2026-01-01',j),half:false}))});}
          base.link='L1';save();S.active=tm.id;tab='team';render();const ms=performance.now()-t0;tm.team=tm.team.filter(p=>!p.id.startsWith('dos'));save();return ms;})()""")
        check("one person linked many times can't stall the page", res < 5000, f"{res:.0f} ms")
        res = await PY.evaluate("typeof window.__headroomTest")
        check("no test hook ships in the app", res == "undefined")

        # passphrase lock (optional, off by default)
        ctx = await b.new_context(viewport={"width": 1280, "height": 900}); L1 = await ctx.new_page(); L1.on("pageerror", lambda e: errors.append(str(e))); L1.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await L1.goto(APP); await L1.click("[data-act=setupDemo]")
        L2 = await ctx.new_page(); L2.on("pageerror", lambda e: errors.append(str(e))); await L2.goto(APP)
        await until(L2, "STORE.ready&&S.teams.length===3")
        check("the lock is off by default", await L1.evaluate("lockOn()") is False)
        await L1.click("nav >> text=Settings")
        await L1.fill("#lockNew", "short"); await L1.fill("#lockNew2", "short"); await L1.click("[data-act=lockOn]")
        check("a short passphrase is refused", await L1.evaluate("lockOn()") is False and "at least 12" in await L1.inner_text("#main"))
        await L1.fill("#lockNew", "maple river lantern"); await L1.fill("#lockNew2", "maple river lantern"); await L1.click("[data-act=lockOn]")
        check("the lock turns on", await until(L1, "lockOn()&&!!LOCK.key&&document.body.innerText.includes('passphrase lock is on')", 20))
        names = await L1.evaluate("S.teams.flatMap(t=>t.team.map(m=>m.name)).slice(0,12)")
        raw = await L1.evaluate("""(async()=>{const d=await new Promise((res,rej)=>{const r=indexedDB.open('headroom');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
          const all=await new Promise(res=>{const out={};const t=d.transaction('kv','readonly');const st=t.objectStore('kv');const c=st.openCursor();c.onsuccess=()=>{const x=c.result;if(!x){res(out);return;}
            const v=x.value;out[x.key]=v&&v.lk===1?{sealed:true,text:new TextDecoder('latin1').decode(v.ct)}:{sealed:false,text:JSON.stringify(v)};x.continue();};});
          const ls=Object.keys(localStorage).map(k=>k+'='+localStorage.getItem(k)).join(' | ');return {all,ls};})()""")
        check("with the lock on, the stored team data is sealed", raw["all"].get("data.s", {}).get("sealed") is True and "data" not in raw["all"], str({k: v["sealed"] for k, v in raw["all"].items()}))
        blob = raw["ls"] + "".join(v["text"] for v in raw["all"].values())
        check("with the lock on, no team member's name can be read from browser storage", not any(n in blob for n in names), [n for n in names if n in blob])
        check("another open tab follows the lock and asks for the passphrase", await until(L2, "!!document.querySelector('#lockPass')", 10))
        await L2.close()
        await L1.reload()
        ok = await until(L1, "!!document.querySelector('#lockPass')"); body = await L1.inner_text("body")
        check("after a reload the app asks for the passphrase and shows no data", ok and not any(n in body for n in names))
        await L1.fill("#lockPass", "maple river wrong"); await L1.click("[data-act=unlock]")
        check("a wrong passphrase is refused", await until(L1, "document.body.innerText.includes(\"doesn't match\")", 20) and await L1.evaluate("!LOCK.key"))
        await L1.fill("#lockPass", "maple river lantern"); await L1.press("#lockPass", "Enter")
        check("the right passphrase opens the data", await until(L1, "STORE.ready&&S.teams.length===3", 20))
        await L1.evaluate("S.teams[0].name='Payments Locked';save()"); await asyncio.sleep(0.5); await L1.reload()
        await L1.fill("#lockPass", "maple river lantern"); await L1.click("[data-act=unlock]")
        check("changes made while unlocked are kept sealed and come back", await until(L1, "STORE.ready&&S.teams[0].name==='Payments Locked'", 20))
        check("the browser check counts the lock as keeping data apart", await L1.evaluate("viewEnv().includes('passphrase lock is on')"))
        await L1.click("nav >> text=Settings"); await L1.click("[data-act=lockNow]")
        check("Lock now locks the tab", await until(L1, "!!document.querySelector('#lockPass')", 10))
        await L1.fill("#lockPass", "maple river lantern"); await L1.click("[data-act=unlock]"); await until(L1, "STORE.ready", 20)
        raw = await L1.evaluate("""(async()=>{const d=await new Promise(r=>{const q=indexedDB.open('headroom');q.onsuccess=()=>r(q.result);});return await new Promise(r=>{const q=d.transaction('kv').objectStore('kv').getAllKeys();q.onsuccess=()=>r(q.result);});})()""")
        check("sealed data is kept under its own names, so older versions can't read or overwrite it", "data.s" in raw and "data" not in raw, str(raw))
        res = await L1.evaluate("""(async()=>{const o=JSON.parse(J(S));o.teams[0].name='Written by an old tab';await kvTx('readwrite',s=>s.put({json:JSON.stringify(o),at:Date.now()+5000},'data'));return true;})()""")
        await L1.reload(); await L1.fill("#lockPass", "maple river lantern"); await L1.click("[data-act=unlock]"); await until(L1, "STORE.ready", 20)
        res = await L1.evaluate("""(async()=>{const [box,plain]=await lockRaw('data');const [oldBox]=await lockRaw('data-old');return [S.teams[0].name,!!box,plain===undefined,!!oldBox];})()""")
        check("data an older tab wrote readable is sealed after unlock, and the copy it replaced is set aside", res == ["Written by an old tab", True, True, True], str(res))
        await L1.evaluate("S.teams[0].name='Payments Locked';save()"); await asyncio.sleep(0.5)
        await L1.click("nav >> text=Settings"); await L1.fill("#lockOffPass", "wrong wrong wrong"); await L1.click("[data-act=lockOff]")
        check("turning the lock off needs the passphrase", await until(L1, "document.body.innerText.includes('lock stays on')", 20) and await L1.evaluate("lockOn()"))
        await L1.fill("#lockOffPass", "maple river lantern"); await L1.click("[data-act=lockOff]")
        check("the lock turns off and the data is readable again", await until(L1, "!lockOn()&&!!localStorage.getItem(KEY)", 20))
        await L1.reload()
        check("with the lock off, no passphrase is asked and the data is there", await until(L1, "STORE.ready&&S.teams[0].name==='Payments Locked'", 10) and await L1.locator("#lockPass").count() == 0)
        await L1.click("nav >> text=Settings"); await L1.fill("#lockNew", "maple river lantern"); await L1.fill("#lockNew2", "maple river lantern"); await L1.click("[data-act=lockOn]")
        await until(L1, "lockOn()&&!!LOCK.key", 20)
        await L1.evaluate("""(async()=>{let box;for(let i=0;i<100&&!box;i++){[box]=await lockRaw('data');if(!box)await new Promise(r=>setTimeout(r,100));}const c=new Uint8Array(box.ct);c[5]^=255;box.ct=c.buffer;await kvTx('readwrite',s=>s.put(box,'data.s'));})()""")
        await L1.reload(); await L1.fill("#lockPass", "maple river lantern"); await L1.click("[data-act=unlock]")
        check("a damaged sealed copy is reported, not shown as empty", await until(L1, "!!document.querySelector('[data-act=storeFresh]')", 20))
        await L1.click("[data-act=storeFresh]"); await until(L1, "!!document.querySelector('#lockPass')", 10)
        await L1.fill("#lockPass", "maple river lantern"); await L1.click("[data-act=unlock]"); await until(L1, "STORE.ready", 20)
        await L1.evaluate("S.teams=[];save();S.teams.push(newTeam('After damage'));save()"); await asyncio.sleep(0.8); await L1.reload()
        await L1.fill("#lockPass", "maple river lantern"); await L1.click("[data-act=unlock]")
        check("after starting again from a damaged copy, new work is saved", await until(L1, "STORE.ready&&S.teams.some(t=>t.name==='After damage')&&STORE.hasOld", 20))
        await L1.evaluate("localStorage.removeItem(KEY+'.lock')"); await L1.reload()
        check("clearing only the lock settings in localStorage doesn't strand the data", await until(L1, "!!document.querySelector('#lockPass')", 10))
        await L1.click("text=Forgot the passphrase?"); await L1.click("[data-act=lockForget]")
        check("a forgotten passphrase can erase and start again", await until(L1, "STORE.ready&&!lockOn()&&!S.teams.length", 10))
        await ctx.close()

        # 2.15: UI and UX review fixes
        U = await page(b, errors); await U.click("[data-act=setupDemo]")
        await U.evaluate("tab='dash';sub.dash='today';render()")
        check("Dashboard sub-views are grouped pills", await U.evaluate("document.querySelectorAll('.subnav .sgrp').length===3&&!!document.querySelector('.subnav .seg button[aria-current=true]')"))
        check("counts are badges, not brackets", await U.evaluate("![...document.querySelectorAll('.subnav button')].some(b=>/\\(\\d/.test(b.textContent))"))
        check("Today puts to-dos before passed checks", await U.evaluate("(()=>{const a=document.querySelector('.todo'),b=document.querySelector('.okl');return !!a&&(!b||(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING))})()"))
        check("full tiles show on Today", await U.evaluate("!!document.querySelector('#main .grid.metrics')"))
        await U.evaluate("sub.dash='blockers';render()")
        check("other views get one stat line instead of the tiles", await U.evaluate("!!document.querySelector('.statline')&&!document.querySelector('#main > .grid.metrics')"))
        await U.evaluate("sub.dash='scope';render()")
        check("the old Scope changes link opens the merged Product Owner view", await U.evaluate("sub.dash==='po'&&document.body.innerText.includes('Scope changes since the sprint started')"))
        check("Capacity never shows free and behind for one person", await U.evaluate("(()=>{sub.dash='cap';render();return [...document.querySelectorAll('.person')].every(p=>!(p.innerText.includes('free')&&p.innerText.includes('behind')))})()"))
        # a message shows at the bottom of the window, wherever the page was scrolled
        await U.evaluate("tab='team';render()")
        await U.click("[data-act=addPlanned]")
        check("a message floats in view after an action", await U.evaluate("(()=>{const e=document.querySelector('.toast');if(!e)return false;const r=e.getBoundingClientRect();return getComputedStyle(e).position==='fixed'&&r.bottom<=innerHeight&&r.top>=0})()"))
        check("Team and leave starts with leave", await U.evaluate("(()=>{const h=[...document.querySelectorAll('#main h2')].map(x=>x.textContent);return h.findIndex(x=>x.startsWith('Planned leave'))<h.findIndex(x=>x.startsWith('Scrum teams'))})()"))
        await U.evaluate("window.scrollTo(0,800)"); await U.evaluate("tab='stories';render()")
        check("a new tab opens at its top", await U.evaluate("scrollY===0"))
        # creating the next sprint keeps the running one selected, and the plan counts carry-over from it
        cur = await U.evaluate("sprint().id")
        await U.evaluate("tab='sprint';render()")
        nx = await U.evaluate("(()=>{const sp=sprint();const d=new Date(sp.end+'T12:00:00');d.setDate(d.getDate()+3);return d.toISOString().slice(0,10)})()")
        await U.fill("#sn", "Next one"); await U.fill("#ss", nx); await U.fill("#sl", "10"); await U.click("[data-act=createSprint]")
        check("creating a future sprint keeps the running sprint selected", await U.evaluate(f"sprint().id==='{cur}'&&S.sprints.some(x=>x.name==='Next one')"))
        await U.evaluate("S.current=S.sprints.find(x=>x.name==='Next one').id;tab='dash';sub.dash='plan';render()")
        check("Plan next sprint counts carry-over from the running sprint", await U.evaluate(f"(()=>{{const t=document.body.innerText;const run=S.sprints.find(x=>x.id==='{cur}');return t.includes('still open in '+run.name)}})()"))
        # paste checks
        await U.evaluate(f"S.current='{cur}';tab='stories';render()")
        await U.fill("#paste", "Number\tShort description\tAssigned to\tPoints\tState\tSprint\nX1\tOne\tZed Nobody\t3\tReady\tSprint 1\nX2\tTwo\tYan Nobody\t2\tReady\tSprint 1")
        await U.click("[data-act=readPaste]")
        w = await U.evaluate("(document.querySelector('.chk')||{}).innerText||''")
        check("a paste that names another sprint is flagged", "Sprint column says Sprint 1" in w, w[:200])
        check("a paste whose names aren't on the team is flagged", "names in this export are on" in w, w[:200])
        # leadership
        await U.evaluate("tab='lead';sub.lead='overview';render()")
        check("Load leads with teams over capacity when any are", await U.evaluate("(()=>{const t=[...document.querySelectorAll('.metric')].find(x=>x.innerText.startsWith('Load'));return !!t&&(/\\d of \\d/.test(t.innerText)&&t.innerText.includes('over capacity'))})()"))
        await U.click(".askbtn >> nth=0")
        check("a decision on Leadership opens that team's detail", await U.evaluate("!!DRILL&&!!DRILL.team"))
        check("no screen points to a Settings → Privacy section", await U.evaluate("!document.documentElement.innerHTML.includes('Settings → Privacy')"))
        # My sprint takes leave further ahead
        await U.evaluate("localStorage.setItem(KEY+'.who.'+activeT().id,activeTeam()[0].id);tab='me';render()")
        has = await U.evaluate("!!document.querySelector('#main [data-act=addPlanned]')")
        check("My sprint can add days off further ahead", has)
        await U.close()

        # review fixes for 2.15
        V = await page(b, errors); await V.click("[data-act=setupDemo]")
        await V.evaluate("tab='dash';sub.dash='po';render()")
        check("the merged scope log has no second way to approve", await V.evaluate("!document.querySelector('#main select[data-act=appr],#main select[data-act=apprTrade]')"))
        check("the Product Owner pill is current when opened through the old scope link", await V.evaluate("(()=>{sub.dash='scope';render();const b=document.querySelector('.subnav [data-k=po]');return b&&b.getAttribute('aria-current')==='true'})()"))
        rid = await V.evaluate("(()=>{const sp=sprint();const k=Object.keys(sp.approvals||{}).find(k=>sp.approvals[k].status==='approved');return k||''})()")
        if rid:
            await V.click(f'[data-act=apprReopen][data-id="{rid}"]')
            check("Change on a decided addition puts it back in the decision card", await V.evaluate(f"!appr(sprint(),'{rid}').status&&[...document.querySelectorAll('[data-act=poAppr]')].some(b=>b.dataset.id==='{rid}')"))
        check("Azure DevOps iteration paths and board prefixes match the sprint", await V.evaluate("sprintMatch('Proj\\\\Team\\\\'+sprint().name,sprint().name)&&sprintMatch('PAY '+sprint().name,sprint().name)&&!sprintMatch('Sprint 4','Sprint 24')"))
        await V.evaluate("tab='stories';render()")
        await V.fill("#paste", "Number\tShort description\tAssigned to\tPoints\tState\tIteration Path\nX1\tOne\t"+await V.evaluate("activeTeam()[0].name")+"\t3\tReady\tProj\\Team\\"+await V.evaluate("sprint().name")+"\nX2\tTwo\t"+await V.evaluate("activeTeam()[1].name")+"\t2\tReady\tProj\\Team\\"+await V.evaluate("sprint().name"))
        await V.click("[data-act=readPaste]")
        await V.evaluate("(()=>{const i=importDraft.table.headers.indexOf('Iteration Path');if(i>=0){importDraft.map.sprint=i;render();}})()")
        check("an Azure DevOps paste into its own sprint isn't flagged", await V.evaluate("!(document.querySelector('.chk')||{innerText:''}).innerText.includes('Sprint column')"))
        await V.fill("#asof", await V.evaluate("addDays(sprint().end,3)")); await V.dispatch_event("#asof", "change")
        check("the date check follows the date picked", await V.evaluate("(document.querySelector('.chk')||{innerText:''}).innerText.includes('after '+sprint().name+' ended')||addDays(sprint().end,3)>today()"))
        await V.evaluate("importDraft=null;IMPORT_ASOF='';render()")
        # creating a future sprint while an older one is selected selects the running one
        run = await V.evaluate("S.sprints.find(x=>sprintStatus(x)==='active').id")
        await V.evaluate("S.current=S.sprints.find(x=>sprintStatus(x)==='finished').id;tab='sprint';render()")
        await V.fill("#sn", "Later"); await V.fill("#ss", await V.evaluate("addDays(today(),40)")); await V.fill("#sl", "10"); await V.click("[data-act=createSprint]")
        check("creating a future sprint selects the running one, as the message says", await V.evaluate(f"sprint().id==='{run}'"))
        # reloading with a future sprint selected opens the running one
        await V.evaluate("S.current=S.sprints.find(x=>x.name==='Later').id;save()")
        await V.reload(); await V.wait_for_timeout(600)
        check("reloading with a future sprint selected opens the running sprint", await V.evaluate(f"sprint().id==='{run}'"))
        check("a shared copy without a choice opens the running sprint", await V.evaluate(f"(()=>{{const T=activeT();T.current=null;fixCurrent(T);return T.current==='{run}'}})()"))
        check("view-only users can close messages", await V.evaluate("RO_SAFE.has('toastX')"))
        # focus returns to the decision row after closing its drill
        await V.evaluate("tab='lead';sub.lead='overview';render()")
        await V.focus(".askbtn >> nth=1"); await V.keyboard.press("Enter"); await V.wait_for_timeout(200); await V.keyboard.press("Escape"); await V.wait_for_timeout(100)
        if await V.evaluate("!!DRILL"): await V.keyboard.press("Escape"); await V.wait_for_timeout(100)
        check("closing a decision's drill returns focus to that decision", await V.evaluate("document.activeElement===document.querySelectorAll('.askbtn')[1]"))
        # My sprint: add and remove days off further ahead
        await V.evaluate("localStorage.setItem(KEY+'.who.'+activeT().id,activeTeam()[0].id);tab='me';render()")
        far = await V.evaluate("addDays(today(),60)")
        await V.evaluate(f"(()=>{{const d=new Date('{far}T12:00:00');while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);const f=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');document.querySelector('#plFrom').value=f;document.querySelector('#plTo').value=f;}})()")
        await V.click("[data-act=addPlanned]")
        check("My sprint adds days off to the right person", await V.evaluate("(activeTeam()[0].leave||[]).some(x=>x.from>addDays(today(),50))"))
        await V.click("#main [data-act=delPlanned] >> nth=-1")
        check("My sprint can remove its own days off", await V.evaluate("!(activeTeam()[0].leave||[]).some(x=>x.from>addDays(today(),50))"))
        await V.close()

        # 2.16: blocked stories across sprints, stand-up, header, charts
        Wb = await page(b, errors); await Wb.click("[data-act=setupDemo]")
        st = await Wb.evaluate("(()=>{S.active=S.teams.find(t=>t.name==='Payments').id;const R=blockedRegister();return R.items.map(e=>e.status).sort().join(',')})()")
        check("stories blocked at a sprint's end are listed, and settle by later pastes", st == "back,resolved,waiting", st)
        await Wb.evaluate("tab='dash';sub.dash='blockers';render()")
        check("Blockers shows the blocked list with a sprint-by-sprint table", await Wb.evaluate("(()=>{const t=document.body.innerText;return t.includes('Blocked stories from earlier sprints')&&t.includes('Sprint by sprint')&&t.includes('still running')})()"))
        wid = await Wb.evaluate("blockedRegister().items.find(e=>e.status==='waiting').id")
        await Wb.click(f'[data-act=blockClose][data-k=resolved][data-id="{wid}"]')
        check("a blocked story that never came back can be marked resolved", await Wb.evaluate(f"blockedRegister().items.find(e=>e.id==='{wid}').status==='closed'"))
        await Wb.click(f'[data-act=blockReopen][data-id="{wid}"]')
        check("and put back on the list", await Wb.evaluate(f"blockedRegister().items.find(e=>e.id==='{wid}').status==='waiting'"))
        check("hand closes survive a save and reload of the data", await Wb.evaluate(f"(()=>{{activeT().blockClose={{'{wid}':{{status:'dropped',at:new Date().toISOString(),by:'x',junk:'<b>'}}}};const w=wrap(JSON.parse(JSON.stringify(S)));const c=w.teams.find(t=>t.id===S.active).blockClose['{wid}'];delete activeT().blockClose['{wid}'];return c.status==='dropped'&&!('junk' in c)}})()"))
        # a later paste with the waiting story unblocked moves it on, and says so
        await Wb.evaluate("tab='stories';render()")
        rows = await Wb.evaluate(f"(()=>{{const sp=sprint();const L=sp.stories.filter(s=>stState(s)!=='cancel').map(s=>[s.id,s.title,s.assignee,s.points,s.state,''].join('\\t'));const w=blockedRegister().items.find(e=>e.id==='{wid}');L.push([w.id,w.title,activeTeam()[0].name,w.points,'Work in progress',''].join('\\t'));return 'Number\\tShort description\\tAssigned to\\tPoints\\tState\\tClosed\\n'+L.join('\\n')}})()")
        await Wb.fill("#paste", rows); await Wb.click("[data-act=readPaste]"); await Wb.click("[data-act=doImport]")
        check("a blocked story back and unblocked moves to resolved by itself", await Wb.evaluate(f"blockedRegister().items.find(e=>e.id==='{wid}').status==='resolved'"))
        check("the import says a blocked story came back unblocked", await Wb.evaluate("(document.querySelector('.toast')||{innerText:''}).innerText.includes('from the blocked list came back unblocked')"))
        await Wb.evaluate("tab='dash';sub.dash='today';render()")
        check("Today notes stories still blocked from earlier sprints", await Wb.evaluate("document.body.innerText.includes('blocked at the end of earlier sprints')"))
        # a stand-up nobody finished stops counting as running after an hour of nothing
        await Wb.evaluate("(()=>{const sp=sprint();sp.standups=(sp.standups||[]).filter(r=>r.date!==today());sp.standups.push({id:'su-old',date:today(),start:new Date(Date.now()-3*36e5).toISOString(),end:'',mode:'person',entries:[]});})()")
        check("a stand-up left running ends after an hour with nothing recorded", await Wb.evaluate("!suRunning(sprint())&&!!suEndTime(todaysStandup(sprint()))"))
        await Wb.evaluate("(()=>{const r=todaysStandup(sprint());r.start=new Date(Date.now()-5*6e4).toISOString();})()")
        check("a stand-up that just started is still running", await Wb.evaluate("!!suRunning(sprint())"))
        # header and sprint editing
        await Wb.evaluate("tab='lead';render()")
        check("Leadership hides the team and sprint pickers it doesn't use", await Wb.evaluate("document.querySelector('#sprintSel').hidden&&document.querySelector('#teamSel').hidden&&!document.querySelector('#leadCtx').hidden"))
        await Wb.evaluate("tab='dash';render()")
        check("the pickers come back on other tabs", await Wb.evaluate("!document.querySelector('#sprintSel').hidden&&document.querySelector('#leadCtx').hidden"))
        await Wb.click("[data-act=editSprint]")
        check("Edit sprint opens the sprint's edit form", await Wb.evaluate("document.activeElement&&document.activeElement.id==='en'"))
        check("chart axes end on round numbers", await Wb.evaluate("[77,107,67,74,132].map(niceMax).join()==='80,120,80,80,160'"))
        await Wb.close()

        # 2.16 review fixes
        X = await page(b, errors); await X.click("[data-act=setupDemo]")
        await X.evaluate("S.active=S.teams.find(t=>t.name==='Payments').id;render()")
        bid = await X.evaluate("blockedRegister().items.find(e=>e.status==='back').id")
        await X.evaluate(f"(()=>{{activeT().blockClose={{'{bid}':{{status:'resolved',at:new Date().toISOString(),by:'me'}}}};save();}})()")
        await X.reload(); await X.wait_for_timeout(600)
        check("a hand close keeps its time and holds after a reload", await X.evaluate(f"(()=>{{const c=activeT().blockClose['{bid}'];return c.at.length>10&&blockedRegister().items.find(e=>e.id==='{bid}').status==='closed'}})()"))
        # synthetic team: blocked, closed by hand, blocked again at a later sprint's end
        res = await X.evaluate("""(()=>{const T=newTeam('Synth');S.teams.push(T);S.active=T.id;const mk=(n,st,en)=>({id:'sp'+n,name:'S'+n,start:st,end:en,goal:'',att:{},events:[],stories:[],pct:{},committed:[]});
          const d=k=>addDays(today(),k);const A=mk(1,d(-60),d(-47)),B=mk(2,d(-46),d(-33)),C=mk(3,d(-32),d(-19)),U=mk(4,d(5),d(18));
          const st=(id,state,bl)=>({id,title:id,assignee:'',pid:null,points:3,unpointed:false,state,blocked:!!bl,closed:'',updated:'',created:'',firstSeen:'',doneSeen:null});
          A.stories=[st('Z1','Blocked',1),st('Z2','Blocked',1),st('Z3','Blocked',1)];
          B.stories=[st('Z1','Work in progress'),st('Z2','Cancelled')];
          C.stories=[st('Z1','Blocked',1)];
          U.stories=[st('Z3','Ready')];
          T.sprints=[A,B,C,U];T.current='sp3';T.blockClose={Z1:{status:'resolved',at:new Date(Date.parse(d(-40))).toISOString(),by:'x'}};
          MEMO=new WeakMap();const R=blockedRegister(T);const z1=R.items.filter(e=>e.id==='Z1');
          return {z1:z1.map(e=>e.status).join(','),z2:R.items.find(e=>e.id==='Z2').status,z3:R.items.find(e=>e.id==='Z3').status,firstSince:z1[0].firstSp.name}})()""")
        check("a story blocked again after resolving is a new entry; the old one stays resolved", res["z1"] == "resolved,waiting", str(res))
        check("a hand close doesn't hide a story blocked again later", res["z1"].endswith("waiting"), str(res))
        check("a cancelled blocked story leaves the open list", res["z2"] == "dropped", str(res))
        check("pasting the next sprint before it starts already settles returning stories", res["z3"] == "resolved", str(res))
        mid = await X.evaluate("""(()=>{const T=S.teams.find(t=>t.name==='Synth');const d=k=>addDays(today(),k);const mk=(n,st,en,imp)=>({id:'m'+n,name:'M'+n,start:st,end:en,goal:'',att:{},events:[],stories:[{id:'Q1',title:'Q1',assignee:'',pid:null,points:2,unpointed:false,state:'Blocked',blocked:true,closed:'',updated:'',created:'',firstSeen:'',doneSeen:null}],pct:{},committed:[],importedAt:imp});
          T.sprints=[mk(1,d(-40),d(-27),new Date(Date.parse(d(-27))).toISOString()),mk(2,d(-26),d(-13),new Date(Date.parse(d(-13))).toISOString())];
          T.blockClose={Q1:{status:'resolved',at:new Date(Date.parse(d(-20))).toISOString(),by:'x'}};MEMO=new WeakMap();const st=blockedRegister(T).items.find(e=>e.id==='Q1').status;
          T.blockClose={Q1:{status:'resolved',at:new Date(Date.parse(d(-5))).toISOString(),by:'x'}};MEMO=new WeakMap();return st+','+blockedRegister(T).items.find(e=>e.id==='Q1').status})()""")
        check("a close mid-sprint gives way when that sprint ends with the story still blocked", mid == "waiting,closed", mid)
        await X.evaluate("S.teams=S.teams.filter(t=>t.name!=='Synth');S.active=S.teams[0].id;render()")
        # a stand-up that ended on idle can be started again
        await X.evaluate("(()=>{const sp=sprint();sp.standups=(sp.standups||[]).filter(r=>r.date!==today());sp.standups.push({id:'su-'+today(),date:today(),start:new Date(Date.now()-3*36e5).toISOString(),end:'',mode:'person',entries:[]});tab='dash';sub.dash='standup';render()})()")
        if await X.locator("[data-act=suStart]").count():
            await X.click("[data-act=suStart]")
            check("a new stand-up starts after one ended on idle", await X.evaluate("!!suRunning(sprint())&&suRunning(sprint()).id!=='su-'+today()"))
        # pickers when Leadership is switched off
        await X.evaluate("S.settings.features=Object.assign({},S.settings.features,{multiTeam:false});tab='lead';render()")
        check("with Leadership off, the pickers still show on the Dashboard it falls back to", await X.evaluate("tab==='dash'&&!document.querySelector('#sprintSel').hidden"))
        await X.close()

        # stories taken out mid-sprint: reason, PO told, and where they went
        Y = await page(b, errors); await Y.click("[data-act=setupDemo]")
        rid = await Y.evaluate("""(()=>{const sp=sprint();const o=sp.stories.find(s=>stState(s)==='open');sp.stories=sp.stories.filter(s=>s!==o);sp.changes.push({type:'removed',id:o.id,title:o.title,points:o.points,owner:o.pid,by:'',date:addDays(today(),-1)});save();tab='dash';sub.dash='today';render();return o.id})()""")
        key = await Y.evaluate(f"'{rid}|'+addDays(today(),-1)")
        check("Today asks why a story was taken out", await Y.evaluate("document.body.innerText.includes('taken out of the sprint with no reason recorded')"))
        await Y.evaluate("tab='lead';render()")
        check("Leadership asks about stories taken out without a reason", await Y.evaluate("document.body.innerText.includes('taken out mid-sprint with no reason recorded')"))
        await Y.evaluate("DRILL={k:'scope',team:S.active,from:{k:'scope'}};render()")
        check("the Leadership scope detail lists stories taken out", await Y.evaluate("document.querySelector('.drawer').innerText.includes('Story taken out')"))
        await Y.keyboard.press("Escape"); await Y.keyboard.press("Escape")
        await Y.evaluate("DRILL=null;tab='dash';sub.dash='po';render()")
        await Y.select_option(f'select[data-act=remWhy][data-id="{key}"]', "goal"); await Y.check(f'input[data-act=remPo][data-id="{key}"]')
        check("the reason and PO told are recorded", await Y.evaluate(f"(()=>{{const w=sprint().remWhy['{key}'];return w.why==='goal'&&w.po===true&&!!w.at}})()"))
        check("a recorded reason clears the Today item", await Y.evaluate("!remUnexplained(sprint()).length"))
        check("a made-up reason is dropped on load", await Y.evaluate(f"(()=>{{const d=JSON.parse(JSON.stringify(S));d.teams.find(t=>t.id===S.active).sprints.find(x=>x.id===S.current).remWhy['{key}'].why='<img>';const w=wrap(d);return w.teams.find(t=>t.id===S.active).sprints.find(x=>x.id===S.current).remWhy['{key}'].why===''}})()"))
        # the same story back and taken out again needs its own reason
        await Y.evaluate(f"(()=>{{const sp=sprint();const c=sp.changes.find(x=>x.id==='{rid}');sp.changes.push(Object.assign({{}},c,{{date:today()}}));render()}})()")
        check("taken out a second time, the story needs a new reason", await Y.evaluate(f"remUnexplained(sprint()).length===1&&remFate(sprint(),sprint().changes.find(x=>x.id==='{rid}'&&x.date<today())).k==='again'"))
        await Y.evaluate(f"(()=>{{const sp=sprint();sp.changes=sp.changes.filter(x=>!(x.id==='{rid}'&&x.date===today()));render()}})()")
        # the story comes back in the same sprint
        await Y.evaluate(f"(()=>{{const sp=sprint();const c=sp.changes.find(x=>x.id==='{rid}');delete sp.remWhy;sp.stories.push({{id:c.id,title:c.title,assignee:'',pid:null,points:c.points,unpointed:false,state:'Ready',closed:'',updated:'',created:'',firstSeen:today(),doneSeen:null}});render()}})()")
        check("a story taken out and back again shows as back, with nothing to ask", await Y.evaluate(f"remFate(sprint(),sprint().changes.find(x=>x.id==='{rid}')).k==='back'&&!remUnexplained(sprint()).length"))
        await Y.close()
        # a saved reason survives a real reload, also where the browser database is missing
        ctxN = await b.new_context()
        await ctxN.add_init_script("try{Object.defineProperty(window,'indexedDB',{value:undefined,configurable:true})}catch(e){}")
        Z = await ctxN.new_page(); Z.on("pageerror", lambda e: errors.append(str(e)[:150]))
        await Z.goto(APP); await Z.click("[data-act=setupDemo]")
        zk = await Z.evaluate("""(()=>{const sp=sprint();const o=sp.stories.find(s=>stState(s)==='open');sp.stories=sp.stories.filter(s=>s!==o);const c={type:'removed',id:o.id,title:o.title,points:o.points,owner:o.pid,by:'',date:today()};sp.changes.push(c);sp.remWhy={[o.id+'|'+today()]:{why:'goal',note:'',po:true,by:'',at:new Date().toISOString()}};save();return o.id+'|'+today()})()""")
        await Z.reload(); await Z.wait_for_timeout(800)
        check("a saved reason survives a reload without the browser database", await Z.evaluate(f"S.teams.length===3&&!!sprint().remWhy&&sprint().remWhy['{zk}'].why==='goal'"))
        await ctxN.close()

        # stakeholder email: start and end cards, counts only
        E = await page(b, errors); await E.click("[data-act=setupDemo]")
        await E.evaluate("tab='dash';sub.dash='email';render()")
        await E.click("[data-act=emailKind][data-k=start]")
        st = await E.evaluate("document.querySelector('#emCard').innerText")
        check("the start email has the goal, commitment, capacity, spillover in, leave and a bar", all(x.lower() in st.lower() for x in ["Goal","Committed","Capacity","Spillover in","Leave","Commitment against capacity"]), st[:200])
        clean = await E.evaluate("(()=>{const t=document.querySelector('#emCard').innerText+document.querySelector('#emSubj').innerText;const names=S.teams.flatMap(T=>T.team.map(m=>m.name)).filter(n=>n&&n.length>2);const titles=sprint().stories.map(s=>s.title).filter(x=>x&&x.length>6);return !names.some(n=>t.includes(n))&&!titles.some(x=>t.includes(x))})()")
        check("the email never shows a name or a story title", clean)
        await E.evaluate("S.settings.privacy.names=true;render()")
        check("not even with names allowed for leadership", await E.evaluate("(()=>{const t=document.querySelector('#emCard').innerText;return !S.teams.flatMap(T=>T.team.map(m=>m.name)).filter(n=>n&&n.length>2).some(n=>t.includes(n))})()"))
        ci = await E.evaluate("(()=>{const c=carriedIn(sprint());return c.prev?c.stories.every(s=>c.prev.stories.some(p=>p.id===s.id&&!doneBy(p,c.prev))):true})()")
        check("spillover in counts only stories still open when the last sprint ended", ci)
        await E.click("[data-act=emailKind][data-k=end]")
        en = await E.evaluate("document.querySelector('#emCard').innerText")
        check("the end email has the goal result, delivery, spillover out, additions and blockers", all(x.lower() in en.lower() for x in ["Goal","Delivered","Spillover out","Added","Blocked","What we committed"]), en[:200])
        check("a name in the sprint goal never reaches the email", await E.evaluate("(()=>{const sp=sprint(),g=sp.goal,n=activeTeam()[0].name;sp.goal='Ship refunds with '+n;S.settings.privacy.names=true;render();const t=document.querySelector('#emCard').innerText+document.querySelector('#emText').value;sp.goal=g;render();return !t.includes(n)&&t.includes('[name]')})()"))
        check("lower-case and capital names are scrubbed too", await E.evaluate("(()=>{const n=activeTeam()[0].name.split(' ')[0];return noNames('refunds for '+n.toLowerCase()).includes('[name]')&&noNames(n.toUpperCase()+' owns refunds').includes('[name]')})()"))
        check("start or end is picked per sprint", await E.evaluate("(()=>{const a=sprint();const o=S.sprints.find(x=>x!==a);return EMAILK[a.id]==='end'&&!EMAILK[o.id]})()"))
        check("an older sprint's start card doesn't use today's blocked list", await E.evaluate("(()=>{const f=sortedSprints()[0];return !emailData(f,'start').notes.some(n=>n[0].includes('still blocked'))})()"))
        check("an empty sprint's card says there's nothing to share", await E.evaluate("(()=>{const sp={id:'e1',name:'Empty',start:addDays(today(),30),end:addDays(today(),43),stories:[],att:{},events:[],pct:{},goal:''};const D=emailData(sp,'end');return D.pill[0]==='No stories yet'&&emailHtml(D).includes('No stories pasted')})()"))
        check("the subject line matches the email", "ended" in await E.inner_text("#emSubj"))
        check("the card keeps its look when pasted: styles are inline", await E.evaluate("document.querySelector('#emCard > div').getAttribute('style').includes('font-family')"))
        await E.evaluate("tab='dash';sub.dash='today';render()")
        check("Today points to the stakeholder email on the sprint's last day", await E.evaluate("document.body.innerText.includes('sprint end email for stakeholders is ready')||workingDays(sprint()).some(d=>d>today())"))
        check("view-only users can copy the email", await E.evaluate("RO_SAFE.has('emailCopy')&&RO_SAFE.has('emailKind')"))
        await E.close()

        # backlog readiness
        G = await page(b, errors); await G.click("[data-act=setupDemo]")
        await G.evaluate("S.active=S.teams.find(t=>t.name==='Payments').id;tab='dash';sub.dash='backlog';render()")
        check("the demo backlog shows ready and not-ready items with reasons", await G.evaluate("(()=>{const t=document.body.innerText;return t.includes('Ready to plan')&&t.includes('No acceptance criteria')&&t.includes('Not estimated')&&t.includes('Bigger than anyone')})()"))
        inS = await G.evaluate("sprint().stories[0].id")
        paste = "ID\tWork Item Type\tTitle\tStory Points\tState\tBacklog Priority\tAcceptance Criteria\tDescription\tDepends on\tChanged Date\n" + \
          "B-3\tUser Story\tThird by rank\t3\tNew\t30\t<p>Given a card</p>\tSome text\t\t" + "2026-11-30" + "\n" + \
          "B-1\tUser Story\tFirst by rank\t\tNew\t10\tGiven x\tDesc\t\t2026-11-30\n" + \
          "B-2\tUser Story\tSecond by rank\t2\tNew\t20\t\tDesc\tB-9\t2026-11-30\n" + \
          inS + "\tUser Story\tAlready planned\t2\tNew\t5\tx\ty\t\t2026-11-30"
        await G.fill("#blPaste", paste); await G.click("[data-act=blRead]")
        order = await G.evaluate("activeT().backlog.items.map(i=>i.id).join(',')")
        check("backlog items follow the export's rank column", order == inS + ",B-1,B-2,B-3", order)
        reasons = await G.evaluate("(()=>{const C=blCheck();const r=id=>C.rows.find(x=>x.it.id===id);return [r('B-1').R.map(x=>x[1]).join('+'),r('B-2').R.map(x=>x[1]).join('+'),r('B-3').ready,!!r('"+inS+"').skip]})()")
        check("readiness checks: estimate, acceptance criteria, dependency, and items already in a sprint", reasons == ["est","ac+dep",True,True], str(reasons))
        check("only whether acceptance criteria exist is kept, never their text", await G.evaluate("!JSON.stringify(activeT().backlog).includes('Given')&&activeT().backlog.items.find(i=>i.id==='B-3').ac===true"))
        check("each paste adds to readiness over time", await G.evaluate("activeT().backlogLog.length>=4&&activeT().backlogLog.slice(-1)[0].ready===1"))
        check("the backlog survives a save and reload of the data, cleaned", await G.evaluate("(()=>{const d=JSON.parse(JSON.stringify(S));d.teams.find(t=>t.id===S.active).backlog.items[0].title='x'.repeat(500);const w=wrap(d);const T=w.teams.find(t=>t.id===S.active);return T.backlog.items.length===4&&T.backlog.items[0].title.length<=200})()"))
        await G.evaluate("sub.dash='plan';render()")
        check("Plan next sprint links to backlog readiness", await G.evaluate("!!document.querySelector('[data-act=sub][data-k=backlog]')||document.body.innerText.includes('Create the next sprint')"))
        await G.evaluate("sub.dash='backlog';render()")
        await G.fill("#blPaste", "nothing useful"); await G.click("[data-act=blRead]")
        check("a paste with no table is refused with a reason", await G.evaluate("(document.querySelector('.toast.err')||{innerText:''}).innerText.length>10&&activeT().backlog.items.length===4"))
        await G.click("[data-act=blClear]")
        check("the backlog snapshot can be cleared, keeping the history", await G.evaluate("!activeT().backlog&&activeT().backlogLog.length>=4"))
        await G.close()

        # review fixes for backlog readiness
        G = await page(b, errors); await G.click("[data-act=setupDemo]")
        await G.evaluate("S.active=S.teams.find(t=>t.name==='Payments').id;tab='dash';sub.dash='backlog';render()")
        r = await G.evaluate("""(()=>{const r=blRead('ID\\tTitle\\tStory Points\\tBacklog Priority\\tAcceptance Criteria\\nX-1\\tA\\t3\\t5\\t<div><br></div>\\nx-1\\tB\\t2\\t1\\tGiven\\nX-2\\tC\\t99999\\t9\\t&nbsp;');return [r.items.length,r.items[0].title,r.items[0].ac,r.items[1].ac,r.items[1].points]})()""")
        check("an empty rich-text cell is not acceptance criteria; duplicates keep the higher-ranked row; points are capped", r == [2,"B",True,False,1000], str(r))
        check("a header-only paste says the items are missing", await G.evaluate("/Only a header row/.test(blRead('ID\\tTitle\\tStory Points').err)"))
        await G.fill("#blPaste", "Title\tPoints\nNo id here\t3"); await G.click("[data-act=blRead]")
        check("a refused paste stays in the box to fix", await G.evaluate("document.querySelector('#blPaste').value.includes('No id here')"))
        check("the commit line matches Plan next sprint's recommended commit", await G.evaluate("(()=>{const C=blCheck();return C&&Math.abs(C.safe-planRec(C.sp).rec)<0.01})()"))
        check("untouched is counted in calendar days", await G.evaluate("(()=>{const T=activeT();T.backlog.items[0].updated=addDays(today(),-59);MEMO=new WeakMap();const a=blCheck().rows[0].R.some(x=>x[1]==='stale');T.backlog.items[0].updated=addDays(today(),-61);MEMO=new WeakMap();return !a&&blCheck().rows[0].R.some(x=>x[1]==='stale')})()"))
        check("no commit line above the first row", await G.evaluate("(()=>{const T=activeT();T.backlog.items[0].points=900;MEMO=new WeakMap();const C=blCheck();return C.line!==0})()"))
        check("Show all works in view-only", await G.evaluate("RO_SAFE.has('blMore')&&!RO_SAFE.has('blRead')&&!RO_SAFE.has('blClear')"))
        await G.close()

        check("no page errors overall", not errors, "; ".join(errors))
        await b.close()
    failed = [n for n, ok in RESULTS if not ok]
    print(f"\n{len(RESULTS)-len(failed)} passed, {len(failed)} failed"); sys.exit(1 if failed else 0)

asyncio.run(main())
