"""A made-up program run day by day on a fake clock, through the app's own screens: 3 teams, 5 PODs, a person on two
teams, 4 sprints, 15 split pastes with additions, removals, cancellations, a re-estimate and a story that changes team.
The numbers the app shows are checked against figures worked out here from the same exports.

    python3 tests/deep/program.py        # about 3 minutes
All people and IDs are invented."""
import asyncio, datetime, json, os, pathlib, random, re, sys
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parents[2] / "Headroom.html").as_uri()
R = []
def check(name, ok, detail=""):
    R.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""), flush=True)

D = datetime.date
TEAMS = {
 "Platform": {"cap": True, "pods": {"ITSM": ["Ananya Rao", "Karan Mehta", "Neha Joshi", "Dev Shah"], "ITOM": ["Liu Wei", "Farah Khan", "Dev Shah"]},
              "people": [("Ananya Rao", "ar1042", "Developer"), ("Karan Mehta", "km1077", "Developer"), ("Neha Joshi", "nj2210", "QA"), ("Liu Wei", "lw3300", "Developer"), ("Farah Khan", "fk4100", "QA"), ("Dev Shah", "ds5000", "Developer")]},
 "Vendor": {"cap": False, "pods": {"CSM": ["Priya Kapoor", "Tom Becker"], "HRSD": ["Maria Silva", "Omar Haddad"]},
            "people": [("Priya Kapoor", "pk2001", "Developer"), ("Tom Becker", "tb2002", "Developer"), ("Maria Silva", "ms2003", "Developer"), ("Omar Haddad", "oh2004", "QA")]},
 "Integrations": {"cap": True, "pods": {"Integration Hub": ["Sana Iqbal", "Raj Patel"]},
                  "people": [("Sana Iqbal", "si3001", "Developer"), ("Raj Patel", "rp3002", "Developer"), ("Ben Carter", "bc3003", "QA")]},
}
UID = {n: u for t in TEAMS.values() for n, u, _ in t["people"]}
TEAM_OF = {n: tn for tn, t in TEAMS.items() for n, _, _ in t["people"]}
SPRINTS = [("Sprint 21", D(2026, 11, 2)), ("Sprint 22", D(2026, 11, 16)), ("Sprint 23", D(2026, 11, 30)), ("Sprint 24", D(2026, 12, 14))]
TODAY = D(2026, 12, 23)
TITLES = ["Catalog item for laptop request", "Fix approval rule on change", "CMDB health dashboard", "Discovery schedule for DC2", "Incident SLA breach alert", "Knowledge article template", "HR case form redesign", "Customer portal login", "Vendor risk score import", "REST message retry", "MID server upgrade", "Flow for onboarding", "Email parse rule", "Service map for payroll", "Update set cleanup", "ACL review on task", "Virtual agent topic", "Report on reopened incidents", "Transform map fix", "Scheduled job tuning"]

def wd(start, n):
    d, k = start, 1
    while k < n:
        d += datetime.timedelta(days=1)
        if d.weekday() < 5: k += 1
    return d

def build(seed=7):
    """the export for each paste day"""
    rnd = random.Random(seed); n = [1000]
    def new(owner, before):
        n[0] += 1
        return {"id": "STRY%07d" % n[0], "title": rnd.choice(TITLES), "owner": owner, "pts": rnd.choice([1, 2, 3, 3, 5, 5, 8]), "opened": rnd.choice(list(UID)), "created": None, "cb": before}
    pastes, carry = [], []
    for si, (sname, start) in enumerate(SPRINTS):
        stories = [dict(c) for c in carry]
        for t in TEAMS.values():
            for (name, _, _) in t["people"]:
                for _ in range(2 if name != "Dev Shah" else 1):
                    s = new(name, rnd.randint(2, 25)); s["created"] = start - datetime.timedelta(days=s["cb"]); stories.append(s)
        for owner in ["", "Sam Outsider"]:   # nobody assigned; a name on no team
            s = new(owner, 5); s["created"] = start - datetime.timedelta(days=5); stories.append(s)
        for s in stories:
            s["plan"] = rnd.choices(["done", "open", "cancel", "removed"], [70, 18, 6, 6])[0]
            s["done_day"] = rnd.choice([4, 8, 10]) if s["plan"] == "done" else None; s["first"] = 1; s["blocked"] = False
        adds = []
        for t in TEAMS.values():
            for _ in range(2):
                s = new(rnd.choice([p[0] for p in t["people"] if p[0] != "Dev Shah"]), 0); s["created"] = wd(start, 3)
                s["plan"] = rnd.choice(["done", "done", "open"]); s["done_day"] = rnd.choice([8, 10]) if s["plan"] == "done" else None; s["first"] = 4; s["blocked"] = False; adds.append(s)
        own = [s for s in stories if TEAM_OF.get(s["owner"]) == "Platform" and s["owner"] != "Dev Shah" and s["plan"] in ("done", "open") and (s["done_day"] or 99) > 4]
        own[0]["move"] = ("Raj Patel", 4)
        rp = [s for s in stories if TEAM_OF.get(s["owner"]) == "Vendor" and s["plan"] != "removed"][0]; rp["repoint"] = (rp["pts"] + 3, 4)
        blk = [s for s in stories if TEAM_OF.get(s["owner"]) == "Integrations" and s["plan"] == "open"]
        if blk: blk[0]["blocked"] = True
        allst = stories + adds
        for day in [1, 4, 8, 10]:
            if day > (8 if si == len(SPRINTS) - 1 else 10): break
            rows = []
            for s in allst:
                if s["first"] > day or (s["plan"] == "removed" and day >= 4): continue
                owner, pts = s["owner"], s["pts"]
                if s.get("move") and day >= s["move"][1]: owner = s["move"][0]
                if s.get("repoint") and day >= s["repoint"][1]: pts = s["repoint"][0]
                if s["plan"] == "done" and day >= s["done_day"]: state = "Complete"
                elif s["plan"] == "cancel" and day >= 8: state = "Cancelled"
                else:
                    tg = {"done": {1: "Ready", 4: "Work in progress", 8: "Testing"}, "open": {1: "Draft" if s["cb"] % 2 else "Ready", 4: "Work in progress", 8: "Ready for testing", 10: "Awaiting release" if s["cb"] % 3 == 0 else "Testing"}, "cancel": {1: "Ready"}, "removed": {1: "Draft"}}[s["plan"]]
                    state = tg[max(k for k in tg if k <= day)]
                    if s["blocked"] and day >= 4: state = "Blocked"
                rows.append({"id": s["id"], "title": s["title"], "owner": owner, "pts": pts, "state": state, "sprint": sname, "opened": s["opened"], "created": s["created"].isoformat(),
                             "closed": wd(start, s["done_day"]).isoformat() if state == "Complete" else "", "date": wd(start, day).isoformat()})
            pastes.append((sname, wd(start, day), rows))
        carry = [s for s in allst if s["plan"] == "open" and s["owner"] in UID]
        for c in carry:
            if c.get("move"): c["owner"] = c.pop("move")[0]
            if c.get("repoint"): c["pts"] = c.pop("repoint")[0]
    return pastes

def csv(rows):
    H = ["Number", "Short description", "Assigned to", "Points", "State", "Sprint", "Opened by", "Created", "Closed", "Export date"]
    q = lambda v: '"' + str(v).replace('"', '""') + '"'
    return "\n".join([",".join(q(h) for h in H)] + [",".join(q(v) for v in [r["id"], r["title"], f'{r["owner"]} ({UID[r["owner"]]})' if r["owner"] in UID else r["owner"], r["pts"], r["state"], r["sprint"], r["opened"], r["created"], r["closed"], r["date"]]) for r in rows])

def expected(P):
    """per sprint, for the whole program: the commitment as planned and what became of it"""
    E = {}
    for sname, _ in SPRINTS:
        ps = [p for p in P if p[0] == sname]; d1 = {r["id"]: r for r in ps[0][2] if r["owner"] != "Sam Outsider"}; fin = {r["id"]: r for r in ps[-1][2]}
        E[sname] = {"committed": sum(fin[i]["pts"] if i in fin else d1[i]["pts"] for i in d1),
                    "done_of_it": sum(fin[i]["pts"] for i in d1 if i in fin and fin[i]["state"] == "Complete"),
                    "out": sum(r["pts"] for i, r in d1.items() if i not in fin) + sum(fin[i]["pts"] for i in d1 if i in fin and fin[i]["state"] == "Cancelled"),
                    "done": sum(r["pts"] for r in fin.values() if r["state"] == "Complete" and r["owner"] != "Sam Outsider"),
                    "live": sum(r["pts"] for r in fin.values() if r["state"] != "Cancelled" and r["owner"] != "Sam Outsider"),
                    "stories": sum(1 for r in fin.values() if r["owner"] != "Sam Outsider"), "teams": {}}
        # by team: a story counts where its latest assignee is (a move takes the commitment along); nobody assigned goes to the team picked in the split (Platform)
        for i, r in d1.items():
            last = fin.get(i, r); tn = TEAM_OF.get(last["owner"]) or TEAM_OF.get(r["owner"]) or "Platform"
            E[sname]["teams"][tn] = E[sname]["teams"].get(tn, 0) + last["pts"]
    return E

async def boot(pg, date):
    await pg.clock.set_fixed_time(datetime.datetime(date.year, date.month, date.day, 10, 0))
    await pg.reload(); await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
    if await pg.evaluate("S.teams.length>0"): await pg.click("nav [data-tab=dash]")

APPNUM = """()=>Object.fromEntries(sortedSprints().map(x=>x.name).map(n=>[n,S.teams.reduce((o,T)=>withTeam(T,()=>{const sp=S.sprints.find(x=>x.name===n);if(!sp)return o;
  const c=committedPts(sp),v=sayDo(sp);o.committed+=c;o.done_of_it+=v==null?0:v*c;o.out+=takenOutPts(sp);o.done+=donePts(sp);o.live+=sum(liveStories(sp),s=>s.points);o.stories+=(sp.stories||[]).length;
  o.pods+=sum(podStats(sp,T),r=>r.committed);o.left+=committedLeft(sp);return o;}),{committed:0,done_of_it:0,out:0,done:0,live:0,stories:0,pods:0,left:0})]))"""

async def main():
    P = build(); E = expected(P)
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); ctx = await b.new_context(viewport={"width": 1366, "height": 900}); pg = await ctx.new_page(); errors = []
        pg.on("pageerror", lambda e: errors.append(str(e))); pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        first = SPRINTS[0][1]; await pg.clock.install(time=datetime.datetime(first.year, first.month, first.day, 9, 0))
        await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await boot(pg, first)
        check("the welcome screen offers Restore from backup", await pg.locator("#restore").count() == 1)
        await pg.click("button:has-text('Just me, on this computer')"); await pg.click("[data-act=wizSkip]")
        toast = lambda: pg.locator(".toast").first.inner_text()
        for tn, t in TEAMS.items():
            await pg.evaluate("tab='team';render()"); await pg.fill("#newTeam", tn); await pg.click("[data-act=addTeam]")
            for name, _, role in t["people"]:
                await pg.fill("#nm", name); await pg.fill("#rl", role); await pg.click("[data-act=addPerson]")
            for pod, ppl in t["pods"].items():
                await pg.fill("#newPod", pod); await pg.click("[data-act=addPod]")
                for name in ppl:
                    cb = pg.locator(f'input[data-act=podMember][data-k^=pp][aria-label="{name} in {pod}"]').first
                    if not await cb.is_visible(): await cb.locator("xpath=ancestor::details/summary").click()
                    await cb.check(); await pg.wait_for_timeout(60)
            if not t["cap"]: await pg.check("input[data-act=noCap][value=off]"); await pg.wait_for_timeout(60)
        check("skipping the setup guide leaves no empty team behind", await pg.evaluate("S.teams.map(T=>T.name).join()") == "Platform,Vendor,Integrations")
        await pg.evaluate("tab='team';render()"); await pg.fill("#nm", "Dev Shah"); await pg.fill("#rl", "Developer"); await pg.click("[data-act=addPerson]")
        LINKED = "new Set(S.teams.flatMap(T=>T.team.filter(m=>m.name==='Dev Shah').map(m=>m.link||m.id))).size===1"
        check("the same name on a second team is pointed out, not linked without asking", "Same person" in await toast() and not await pg.evaluate(LINKED) and "Same name on Platform" in await pg.inner_text("#main"))
        await pg.click("[data-act=linkSame]")
        check("Same person links them, and Team and leave warns about 200%", await pg.evaluate(LINKED) and "200% in total" in await pg.inner_text("#main"))
        await pg.click("[data-act=unlinkSame]")
        check("Not the same person undoes it", not await pg.evaluate(LINKED) and await pg.evaluate("S.teams.every(T=>T.team.every(m=>!m.link))"))
        await pg.click("[data-act=linkSame]"); check("and it can be linked again", await pg.evaluate(LINKED))
        check("linking joins a whole group: an Also-add copy isn't left behind", await pg.evaluate("""(()=>{const mk=(n,l)=>({id:uid(),name:n,role:'',pct:100,aliases:[],link:l||''});const A=newTeam('LA'),B=newTeam('LB'),C=newTeam('LC');
          const a1=mk('Zed Q');a1.link=a1.id;const a2=mk('Zed Q',a1.id),a3=mk('Zed Q');A.team=[a1];B.team=[a2];C.team=[a3];S.teams.push(A,B,C);linkTwins(A,a1);
          const ok=a1.link===a2.link&&a2.link===a3.link&&!!a3.link;S.teams=S.teams.filter(T=>![A,B,C].includes(T));return ok;})()"""))
        for sname, start in SPRINTS:
            await boot(pg, start); await pg.select_option("#teamSel", label="Platform"); await pg.click("button:has-text('New sprint')")
            await pg.fill("#sn", sname); await pg.fill("#ss", start.isoformat()); await pg.fill("#sl", "10"); await pg.click("[data-act=createSprint]")
            for (_, date, rows) in [x for x in P if x[0] == sname]:
                await boot(pg, date); await pg.select_option("#teamSel", "__all"); await pg.evaluate("tab='stories';render()")
                await pg.fill("#paste", csv(rows)); await pg.click("[data-act=readPaste]"); await pg.click("[data-act=doSplit]")
        await boot(pg, TODAY)
        A = await pg.evaluate(APPNUM)
        byT = await pg.evaluate("Object.fromEntries(sortedSprints().map(x=>x.name).map(n=>[n,Object.fromEntries(S.teams.map(T=>[T.name,withTeam(T,()=>committedPts(S.sprints.find(x=>x.name===n)))]))]))")
        for sname, _ in SPRINTS:
            a, e = A[sname], E[sname]
            check(f"{sname}: the commitment is the day-one commitment, with re-estimates", a["committed"] == e["committed"], f'{a["committed"]} vs {e["committed"]}')
            check(f"{sname}: each team's commitment", byT[sname] == e["teams"], f'{byT[sname]} vs {e["teams"]}')
            check(f"{sname}: committed points done", abs(a["done_of_it"] - e["done_of_it"]) < 0.01, f'{a["done_of_it"]} vs {e["done_of_it"]}')
            check(f"{sname}: taken out or cancelled", a["out"] == e["out"], f'{a["out"]} vs {e["out"]}')
            check(f"{sname}: done, planned and story count", (a["done"], a["live"], a["stories"]) == (e["done"], e["live"], e["stories"]), f'{a} vs {e}')
            check(f"{sname}: POD rows add up to the commitment", a["pods"] == a["committed"], f'{a["pods"]} vs {a["committed"]}')
            check(f"{sname}: what is left of the commitment is smaller by what was taken out", a["left"] == a["committed"] - a["out"])
        # the awkward cases, on a sprint made for it
        edge = await pg.evaluate("""(()=>{const st=(id,p,state)=>({id,title:id,points:p,state,pid:null,assignee:''});
          const sp={id:'x',name:'X',start:'2026-11-02',end:'2026-11-13',committed:['A','B','C','D','E','F'],stories:[st('A',5,'Ready'),st('C',0,'Cancelled'),st('D',3,'Ready'),st('G',2,'Ready')],movedOut:{E:{t:'t',c:true}},
            changes:[{type:'removed',id:'B',points:3,date:'2026-11-04'},{type:'removed',id:'B',points:5,date:'2026-11-09'},{type:'removed',id:'C',points:8,date:'2026-11-05'},{type:'removed',id:'D',points:3,date:'2026-11-04'},{type:'removed',id:'E',points:2,date:'2026-11-04'},{type:'removed',id:'G',points:2,date:'2026-11-03'},{type:'removed',id:'H',points:9,date:'2026-11-03'}]};
          const o=takenOut(sp).map(x=>x.id+':'+x.points+':'+x.date+':'+x.cancel).sort();return [o,committedPts(sp),committedLeft(sp)];})()""")
        check("taken out twice counts once at its last points; cancelled with points cleared keeps the points it had; back in the sprint, moved to another team or never committed don't count",
              edge == [["B:5:2026-11-09:false", "C:8:2026-11-05:true"], 21, 8], str(edge))
        # the combined Dashboard
        await pg.click("nav [data-tab=dash]"); await pg.select_option("#teamSel", "__all"); t = await pg.inner_text("#main"); e = E["Sprint 24"]
        check("combined Dashboard: 3 teams, 13 people (the shared person once)", "3 teams · 13 people" in t, t[:120])
        check("combined Dashboard: committed with what was taken out beside it", re.search(rf"Committed\s+{e['committed']} pts\s+planned now {e['live']} pts · \d+ added · {e['out']} of the commitment taken out or cancelled", t) is not None, t[200:420])
        pods = [l.split("\t") for l in t.split("PODs across teams")[1].split("PODs with the same name")[0].split("\n") if l.count("\t") >= 7][1:]
        check("combined Dashboard: POD rows, with No POD, add up to committed and planned", sum(float(r[4]) for r in pods) == e["committed"] and sum(float(r[5]) for r in pods) == e["live"] and any(r[0] == "No POD" for r in pods), str(pods))
        check("a cancelled story isn't flagged as taken out with no reason", await pg.evaluate("S.teams.every(T=>withTeam(T,()=>S.sprints.every(sp=>remUnexplained(sp).every(c=>!remCancelled(sp,c)))))") and await pg.evaluate("S.teams.some(T=>withTeam(T,()=>S.sprints.some(sp=>(sp.changes||[]).some(c=>c.type==='removed'&&remCancelled(sp,c)))))"))
        await pg.click("nav [data-tab=stories]"); t = await pg.inner_text("#main")
        check("combined Stories lists cancelled stories as not counted", f"Stories in every team ({e['stories']})" in t and "not counted" in t)
        await pg.click("nav [data-tab=settings]"); check("Settings opens with All teams picked", "Health rules" in await pg.inner_text("#main"))
        # a team with capacity planning off
        await pg.click("nav [data-tab=dash]"); await pg.select_option("#teamSel", label="Vendor"); await pg.click("nav [data-tab=trends]"); await pg.click('#main [data-act=sub][data-k="table"]'); t = await pg.inner_text("#main")
        check("capacity planning off: Trends shows no capacity or focus factor", "Focus factor" not in t and "\toff\t" in t and "Capacity planning" in t)
        # the outlook compares the days left with the same share of velocity
        await pg.select_option("#teamSel", label="Platform"); await pg.click("nav [data-tab=team]"); t = await pg.inner_text("#main"); row = re.search(r"Sprint 24 rest of sprint[^\n]*", t).group(0)
        check("capacity outlook: the running sprint isn't shown short against a full sprint's velocity", row.strip().endswith("pts") and "\t-" not in row and "\t+" in row, row)
        # say/do can go back to counting what is left
        before = await pg.evaluate("withTeam(S.teams[1],()=>[committedPts(sprint()),sayDo(sprint())])")
        await pg.click("nav [data-tab=settings]"); await pg.select_option("select[data-k=commitBase]", "left"); await pg.wait_for_timeout(80)
        after = await pg.evaluate("withTeam(S.teams[1],()=>[committedPts(sprint()),sayDo(sprint()),committedLeft(sprint()),JSON.parse(localStorage.getItem(KEY)).settings.commitBase])")
        check("Settings can switch say/do to what is left of the commitment, and saves it", after[0] == after[2] < before[0] and after[1] > before[1] and after[3] == "left", f"{before} {after}")
        await pg.select_option("select[data-k=commitBase]", "dayone"); await pg.wait_for_timeout(80)
        check("and back", await pg.evaluate("withTeam(S.teams[1],()=>committedPts(sprint()))") == before[0])
        # an older export loaded as history leaves a moved story's record alone
        mo = await pg.evaluate("JSON.stringify(S.teams.map(T=>T.sprints.find(s=>s.id===T.current).movedOut||{}))")
        await pg.click("nav [data-tab=dash]"); await pg.select_option("#teamSel", "__all"); await pg.evaluate("tab='stories';render()")
        await pg.fill("#paste", csv([x for x in P if x[0] == "Sprint 23"][-1][2])); await pg.click("[data-act=readPaste]"); t = await pg.inner_text("#main")
        check("last sprint's export is called out before importing", "The Sprint column says Sprint 23" in t and "before Sprint 24 started" in t, t[-900:-300])
        await pg.click("[data-act=doSplit]")
        check("loading it as history changes no numbers and keeps the moved-story record", await pg.evaluate("JSON.stringify(S.teams.map(T=>T.sprints.find(s=>s.id===T.current).movedOut||{}))") == mo and (await pg.evaluate(APPNUM))["Sprint 24"] == A["Sprint 24"])
        # Excel from Leadership
        await pg.click("nav [data-tab=lead]")
        async with pg.expect_download() as d: await pg.click("#main [data-act=excel]")
        f = await d.value; names = await pg.evaluate("excelSheets().map(s=>s.name)")
        check("Leadership's Excel is named for all teams and has the POD sheets", f.suggested_filename.startswith("headroom-all-teams-") and "PODs" in names and "PODs across teams" in names, f.suggested_filename + " " + str(names))
        check("no page errors", not errors, str(errors[:3])); await b.close()
    print(f"{sum(R)} of {len(R)} passed"); sys.exit(0 if all(R) else 1)

asyncio.run(main())
