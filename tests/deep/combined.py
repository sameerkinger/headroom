"""All teams, combined: the team picker's first option shows every team's current sprint added up on the Dashboard.

    python3 tests/deep/combined.py
"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parents[2] / "Headroom.html").as_uri()
R = []
def check(name, ok, detail=""):
    R.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

SETUP = """(()=>{const d=new Date(),f=n=>{const x=new Date(d);x.setDate(d.getDate()+n);return iso(x);};
 const st=(id,pid,pts,s,extra)=>Object.assign({id,title:'Story '+id,assignee:'',pid,points:pts,unpointed:false,state:s,closed:s==='Complete'?f(-1):'',updated:'',created:'',firstSeen:f(-3)},extra||{});
 const mk=(n,ppl,stories,o)=>{const T=newTeam(n);T.team=ppl.map((p,i)=>({id:n[5]+i,name:p[0],role:'Developer',pct:100,aliases:[],pod:p[1]||''}));T.pods=(o&&o.pods)||[];T.noCap=!!(o&&o.noCap);
  T.sprints=[{id:n[5]+'s',name:'Sprint 7',start:f(-3),end:f(10),goal:'',att:{},events:[],pct:{},committed:stories.map(s=>s.id),stories}];T.current=n[5]+'s';S.teams.push(T);return T;};
 mk('Team A',[['Ananya','pa'],['Karan','pa'],['Liu','pb']],[st('A1','A0',5,'Complete'),st('A2','A1',8,'Work in progress',{blocked:true}),st('A3','A2',3,'Ready')],{pods:[{id:'pa',name:'ITSM'},{id:'pb',name:'ITOM'}]});
 mk('Team B',[['Sam','qa'],['Tara','']],[st('B1','B0',2,'Complete'),st('B2','B1',5,'Ready')],{pods:[{id:'qa',name:'itsm'}],noCap:true});
 S.active=S.teams[0].id;S.settings.features=cleanFeatures(Object.assign({},S.settings.features,{multiTeam:true}));S.settings.privacy.names=true;save();tab='dash';render();})()"""

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); errors = []
        pg = await b.new_page(viewport={"width": 1280, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e)))
        await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await pg.reload()
        await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
        await pg.evaluate(SETUP)
        opts = await pg.evaluate("[...document.querySelectorAll('#teamSel option')].map(o=>o.textContent)")
        check("team picker offers All teams first", opts[0] == "All teams (combined)" and "Team A" in opts and "Team B" in opts, str(opts))
        await pg.select_option("#teamSel", "__all")
        body = await pg.inner_text("#main")
        check("Dashboard shows the combined view", "All teams, combined" in body)
        cap = await pg.evaluate("fmt(Math.round(sum(S.teams.filter(T=>!T.noCap),T=>withTeam(T,()=>sum(activeTeam(),m=>capPts(liveSprint(),m))))))")  # holidays in the sprint change it
        check("points are added across teams", "23 pts" in body and "7 pts" in body and (cap + " pts") in body, body[:600])
        nums = await pg.evaluate("(()=>{const R=liveTeams().map(T=>teamStats(T));return {c:sum(R,r=>r.committed),p:sum(R,r=>r.planned),d:sum(R,r=>r.done),cap:sum(R.filter(r=>!r.noCap),r=>r.cap)}})()")
        check("totals match the teams", nums["c"] == 23 and nums["p"] == 23 and nums["d"] == 7, str(nums))
        check("a team with capacity planning off is left out of capacity", "1 with capacity planning off" in body)
        check("one burndown for teams on the same sprint", "Burndown, Sprint 7 · Team A, Team B" in body)
        check("same-named PODs add up across teams", "PODs across teams" in body and "Team A, Team B" in body)
        check("blocked story listed under Needs attention", "Blocked" in body and "A2" in body)
        check("sprint picker is hidden in the combined view", await pg.evaluate("document.querySelector('#sprintSel').hidden"))
        # Stories works in the combined view: paste once, split across teams, every team's stories listed
        await pg.evaluate("tab='stories';render()")
        body = await pg.inner_text("#main")
        check("Stories in the combined view offers the program paste", "split across your teams" in body and "Pick a team" not in body, body[:300])
        check("Stories lists every team's stories with team and POD", "Stories in every team (5)" in body and "ITSM" in body, body[-800:])
        await pg.select_option("select[data-act=allTeamF]", label="Team B")
        check("the list can be filtered to one team", "Stories in every team (2)" in await pg.inner_text("#main"))
        await pg.select_option("select[data-act=allTeamF]", "")
        csv = "\n".join(['"Number","Short description","Assigned to","Points","State"','"A1","Story A1","Ananya","5","Complete"','"A2","Story A2","Karan","8","Work in progress"','"A3","Story A3","Liu","3","Ready"','"B1","Story B1","Sam","2","Complete"','"B2","Story B2","Tara","5","Ready"','"N1","New one","Tara","1","Ready"'])
        await pg.evaluate("t=>{const e=document.querySelector('#paste');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));}", csv)
        await pg.click("[data-act=readPaste]")
        check("the paste goes straight to the split plan", await pg.is_checked("input[data-act=splitMode][value=split]"))
        await pg.click("[data-act=doSplit]")
        nb = await pg.evaluate("S.teams.find(t=>t.name==='Team B').sprints[0].stories.map(s=>s.id).sort().join()")
        check("the split lands each story in its team", nb == "B1,B2,N1", nb)
        check("after the split you're back on the combined Dashboard", await pg.evaluate("combinedOn()&&tab==='dash'"))
        await pg.evaluate("tab='team';render()")
        check("team-only tabs ask to pick a team", "Pick a team" in await pg.inner_text("#main"))
        await pg.click("#main [data-act=pickTeam]")
        check("picking a team leaves the combined view", await pg.evaluate("!combinedOn()&&document.querySelector('#teamSel').value===S.active"))
        await pg.select_option("#teamSel", "__all"); await pg.reload(); await pg.wait_for_function("typeof S==='object'&&S&&S.teams.length===2")
        check("the choice is kept in this browser", await pg.evaluate("combinedOn()&&document.querySelector('#teamSel').value==='__all'"))
        await pg.evaluate("tab='lead';render()")
        check("Leadership still works", "Teams on track" in await pg.inner_text("#main"))
        await pg.evaluate("S.teams[1].archived=true;save();render()")
        check("with one team left, the combined option goes away", await pg.evaluate("![...document.querySelectorAll('#teamSel option')].some(o=>o.value==='__all')&&!combinedOn()"))
        # opening a team from Leadership leaves the combined view; Settings while combined asks for a team
        await pg.evaluate("S.teams[1].archived=false;save();setCombined(true);tab='settings';render()")
        check("Settings opens while combined", "Health rules" in await pg.inner_text("#main"))
        await pg.evaluate("tab='lead';sub.lead='overview';render()")
        ob = pg.locator("[data-act=openTeam]").first
        if await ob.count():
            await ob.click()
            check("opening a team from Leadership leaves the combined view", await pg.evaluate("!combinedOn()&&tab!=='lead'&&!/All teams, combined/.test(document.querySelector('#main').innerText)"))
        # a team on an upcoming sprint is named, not silently added as running
        await pg.evaluate("""(()=>{const B=S.teams[1],d=new Date(),f=n=>{const x=new Date(d);x.setDate(d.getDate()+n);return iso(x);};B.sprints[0].start=f(20);B.sprints[0].end=f(33);setCombined(true);tab='dash';save();render();})()""")
        check("teams not running today are named", "Not running today" in await pg.inner_text("#main") and "starts" in await pg.inner_text("#main"))
        # Trends with All teams picked; stories by state
        await pg.evaluate("S.teams.forEach(T=>T.archived=false);setCombined(true);tab='trends';render()")
        tb = await pg.inner_text("#main")
        check("Trends has a combined view", "Trends, all teams" in tb and "Velocity by team" in tb and "Per program sprint" in tb and await pg.locator("#main h2:has-text('Pick a team')").count() == 0, tb[:300])
        await pg.evaluate("tab='dash';render()")
        db = await pg.inner_text("#main")
        check("combined Dashboard counts stories by state per team", "By state, all teams" in db and "Work in progress" in db, db[-1200:])
        await pg.evaluate("tab='stories';render()")
        await pg.select_option("select[data-act=allStateF]", label="Complete (2)")
        check("Stories filters by state", "Stories in every team (2)" in await pg.inner_text("#main"))
        await pg.select_option("select[data-act=allStateF]", "")
        names = ['Ready for testing','Awaiting Release','Draft','Closed Complete','Awaiting approval','Released','Not Done','Closed Incomplete','Dev Complete','Testing Done','Ready for Development','Reopened','Under evaluation','Inactive','Unplanned','On Hold - Awaiting Info']
        st = await pg.evaluate("n=>n.map(stateRank)", names)
        check("states sort in workflow order", st == [4, 5, 0, 6, 2.5, 6, 2, 7, 3, 5, 1, 2, 0, 3.5, 3.5, 2.5], str(list(zip(names, st))))
        # a saved state filter that no longer matches shows every story
        await pg.evaluate("localStorage.setItem(KEY+'.allStateF','gone');tab='stories';render()")
        check("an old state filter is dropped", "Stories in every team (0)" not in await pg.inner_text("#main"))
        await pg.evaluate("localStorage.removeItem(KEY+'.allStateF')")
        # sprints a day apart are one program sprint; each team counts once
        g = await pg.evaluate("""()=>{const T=S.teams[1],sp=T.sprints[T.sprints.length-1],o=sp.start;const d=new Date(o+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+1);sp.start=d.toISOString().slice(0,10);
          const G=programSprints(),r=G.map(g=>g.per.length);sp.start=o;return {r,teams:liveTeams().length,n:G.length,G2:programSprints().length};}""")
        check("sprints a day apart group together", g["n"] == g["G2"] and all(x <= g["teams"] for x in g["r"]), str(g))
        await pg.evaluate("setCombined(false);S.active=S.teams[0].id;tab='dash';sub.dash='today';render()")
        check("a team's Dashboard shows By state", "By state" in await pg.inner_text("#main"))
        check("no page errors", not errors, "; ".join(errors[:3]))
        await b.close()
    print(f"{sum(R)} of {len(R)} passed"); sys.exit(0 if all(R) else 1)

asyncio.run(main())
