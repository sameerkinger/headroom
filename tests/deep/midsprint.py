"""Sameer's case (8 Dec): one team pasted daily from the sprint start, stories were added mid-sprint, then a second team
was made, a person moved to it and the export was split. Added-mid-sprint counts, first-seen dates, removals and paste
days must stay right.

    python3 tests/deep/midsprint.py
"""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

APP = (pathlib.Path(__file__).resolve().parents[2] / "Headroom.html").as_uri()
R = []
def check(name, ok, detail=""):
    R.append(bool(ok)); print(("PASS " if ok else "FAIL ") + name + (f"  ({detail})" if detail and not ok else ""))

HEAD = '"Number","Short description","Assigned to","Points","State","Sprint"'
def row(i, who, st="Ready"): return f'"{i}","Story {i}","{who}","3","{st}","Sprint 7"'
DAY1 = [row("A1", "Ananya Rao"), row("A2", "Karan Mehta"), row("B1", "Liu Wei")]
DAY3 = DAY1 + [row("A3", "Karan Mehta"), row("B2", "Liu Wei")]

async def paste(pg, rows, asof=None, split=None):
    await pg.evaluate("tab='stories';render()")
    await pg.evaluate("t=>{const e=document.querySelector('#paste');e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));}", "\n".join([HEAD] + rows))
    if asof: await pg.fill("#asof", asof)
    await pg.click("[data-act=readPaste]")
    if split is not None and await pg.locator("input[data-act=splitMode]").count():
        await pg.check(f"input[data-act=splitMode][value={'split' if split else 'one'}]")
    await pg.click("[data-act=doSplit]" if split else "[data-act=doImport]")

STATE = """(()=>{const g=n=>S.teams.find(t=>t.name===n);const o={};for(const n of ['Team A','Team B']){const T=g(n);if(!T)continue;const sp=T.sprints.find(x=>x.start===S.teams[0].sprints[0].start);
  o[n]={added:withTeam(T,()=>added(sp).map(s=>s.id).sort()),com:(sp.committed||[]).slice().sort(),seen:Object.fromEntries(sp.stories.map(s=>[s.id,s.firstSeen])),
   removed:(sp.changes||[]).filter(c=>c.type==='removed').map(c=>c.id),missed:withTeam(T,()=>{const pd=pasteDays(sp);return workingDays(sp).filter(d=>d<today()&&!pd[d]).length})};}return o;})()"""

async def main():
    async with async_playwright() as p:
        kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
        b = await p.chromium.launch(**kw); errors = []
        pg = await b.new_page(viewport={"width": 1280, "height": 900})
        pg.on("pageerror", lambda e: errors.append(str(e))); pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(APP); await pg.evaluate("localStorage.clear()"); await pg.reload()
        await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
        days = await pg.evaluate("""(()=>{const T=newTeam('Team A');T.team=['Ananya Rao','Karan Mehta','Liu Wei'].map((n,i)=>({id:'a'+i,name:n,role:'Developer',pct:100,aliases:[]}));
          S.teams.push(T);S.active=T.id;const d=new Date();const st=new Date(d);st.setDate(d.getDate()-14);const sp={id:'s7',name:'Sprint 7',start:iso(st),end:'',goal:'',att:{},events:[],pct:{},committed:null,stories:[]};
          sp.end=endFromLength(sp.start,20);T.sprints=[sp];T.current='s7';S.settings.features=cleanFeatures(Object.assign({},S.settings.features,{multiTeam:true}));save();render();
          return workingDays(sp).filter(x=>x<today());})()""")
        for i, d in enumerate(days):
            await paste(pg, DAY1 if i < 2 else DAY3, d)
        before = await pg.evaluate(STATE)
        check("one team: two stories added mid-sprint", before["Team A"]["added"] == ["A3", "B2"], str(before))
        check("one team: no day missed", before["Team A"]["missed"] == 0, str(before))
        # a second team, Liu moves to it, then the daily paste is split
        await pg.evaluate("tab='team';render()"); await pg.fill("#newTeam", "Team B"); await pg.click("[data-act=addTeam]")
        aid = await pg.evaluate("S.teams.find(t=>t.name==='Team A').id")
        await pg.evaluate(f"S.active={aid!r};tab='team';render()")
        await pg.select_option("#mv-a2", label="Team B"); await pg.click("[data-act=movePerson][data-id='a2']")
        await paste(pg, DAY3, None, split=True)
        after = await pg.evaluate(STATE)
        A, B = after["Team A"], after["Team B"]
        check("Team A keeps its own added story", A["added"] == ["A3"], str(A))
        check("Team B: the story added mid-sprint elsewhere is still added, not committed", B["added"] == ["B2"] and B["com"] == ["B1"], str(B))
        check("added stories keep the day they first appeared", B["seen"].get("B2") == before["Team A"]["seen"]["B2"], str(B["seen"]))
        check("all teams together: still two added mid-sprint", len(A["added"]) + len(B["added"]) == 2, str(after))
        check("a story that moved team isn't logged as taken out", "B1" not in A["removed"] and "B2" not in A["removed"], str(A["removed"]))
        check("the new team doesn't show earlier days as missed", B["missed"] == 0, str(B))
        # data already counted wrongly by 2.20.x is corrected from the dashboard
        await pg.evaluate("""(()=>{const B=S.teams.find(t=>t.name==='Team B'),sp=B.sprints[0];sp.committed=sp.stories.map(s=>s.id);S.active=B.id;tab='dash';sub.dash='today';save();render();})()""")
        check("wrong counts from before the fix are spotted", "came from another team's sprint" in await pg.inner_text("#main"))
        await pg.click("[data-act=repairInh]")
        fixed = await pg.evaluate(STATE)
        check("one click puts them back", fixed["Team B"]["added"] == ["B2"], str(fixed["Team B"]))
        # the other way: Team B built by hand (Liu added there, taken off Team A), then the daily paste is split
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_function("typeof S==='object'&&S&&Array.isArray(S.teams)")
        await pg.evaluate("""(()=>{S.teams=[];const T=newTeam('Team A');T.team=['Ananya Rao','Karan Mehta','Liu Wei'].map((n,i)=>({id:'a'+i,name:n,role:'Developer',pct:100,aliases:[]}));
          S.teams.push(T);S.active=T.id;const d=new Date();const st=new Date(d);st.setDate(d.getDate()-14);const sp={id:'s7',name:'Sprint 7',start:iso(st),end:'',goal:'',att:{},events:[],pct:{},committed:null,stories:[]};
          sp.end=endFromLength(sp.start,20);T.sprints=[sp];T.current='s7';S.settings.features=cleanFeatures(Object.assign({},S.settings.features,{multiTeam:true}));save();render();})()""")
        for i, d in enumerate(days):
            await paste(pg, DAY1 if i < 2 else DAY3, d)
        before2 = await pg.evaluate(STATE)
        await pg.evaluate("tab='team';render()"); await pg.fill("#newTeam", "Team B"); await pg.click("[data-act=addTeam]")
        await pg.evaluate("""(()=>{const A=S.teams.find(t=>t.name==='Team A'),B=S.teams.find(t=>t.name==='Team B');A.team=A.team.filter(m=>m.name!=='Liu Wei');
          B.team.push({id:'b1',name:'Liu Wei',role:'Developer',pct:100,aliases:[]});S.active=A.id;save();})()""")
        await paste(pg, DAY3, None, split=True)
        a2 = await pg.evaluate(STATE)
        check("built by hand: Team B's mid-sprint story is still added", a2["Team B"]["added"] == ["B2"] and a2["Team B"]["com"] == ["B1"], str(a2["Team B"]))
        check("built by hand: first-seen dates kept", a2["Team B"]["seen"].get("B2") == before2["Team A"]["seen"]["B2"], str(a2))
        check("built by hand: Team A doesn't log them as taken out", not a2["Team A"]["removed"], str(a2["Team A"]))
        check("built by hand: still two added in all", len(a2["Team A"]["added"]) + len(a2["Team B"]["added"]) == 2, str(a2))
        check("built by hand: no missed days in either team", a2["Team A"]["missed"] == 0 and a2["Team B"]["missed"] == 0, str(a2))
        # data imported by 2.20.0-2.20.3: the old team logged the moved stories as taken out; one click corrects it
        await pg.evaluate("""(()=>{const A=S.teams.find(t=>t.name==='Team A'),sp=A.sprints[0];sp.changes=(sp.changes||[]).concat([{type:'removed',id:'B1',title:'Story B1',points:3,owner:null,by:'',date:today()},{type:'removed',id:'B2',title:'Story B2',points:3,owner:null,by:'',date:today()}]);
          S.active=A.id;tab='dash';sub.dash='today';save();render();})()""")
        check("old removal logs for moved stories are spotted", "moved to another team" in await pg.inner_text("#main"))
        await pg.click("[data-act=repairInh]")
        a3 = await pg.evaluate(STATE)
        check("one click takes them off the taken-out log", not a3["Team A"]["removed"], str(a3["Team A"]))
        # guard rails from the review: a team's own decisions are never rewritten as moves
        g = await pg.evaluate("""(()=>{const A=S.teams.find(t=>t.name==='Team A'),B=S.teams.find(t=>t.name==='Team B'),a=A.sprints[0],b=B.sprints[0];
          const st=(id)=>({id,title:'S '+id,assignee:'',pid:null,points:2,unpointed:false,state:'Ready',firstSeen:a.start});
          /* both teams hold Z1: A committed it itself, B added it later on its own */
          a.stories.push(st('Z1'));a.committed.push('Z1');b.stories.push(Object.assign(st('Z1'),{firstSeen:today()}));
          /* A removed Z2 days before B picked it up, with a reason */
          const d=new Date();d.setDate(d.getDate()-3);const dd=iso(d);a.changes.push({type:'removed',id:'Z2',title:'S Z2',points:2,owner:null,by:'',date:dd});a.remWhy=a.remWhy||{};a.remWhy[remKey(a.changes[a.changes.length-1])]={why:'priority',note:'',po:true};
          b.stories.push(Object.assign(st('Z2'),{firstSeen:today()}));MEMO=new WeakMap();
          return {repA:repairInherited(a,A,true),moveA:fixMovedRemovals(a,A,true)};})()""")
        check("a story a team committed itself isn't flipped because another team also has it", g["repA"] == 0, str(g))
        check("a removal with a reason, days before another team took the story, stays logged", g["moveA"] == 0, str(g))
        # a split's move record never hides the story from the team it comes back to
        back = await pg.evaluate("""(()=>{const A=S.teams.find(t=>t.name==='Team A'),a=A.sprints[0];a.movedOut=a.movedOut||{};a.movedOut['B9']={t:'x',c:false};
          S.active=A.id;importDraft={table:{headers:['Number','Short description','Assigned to','Points','State','Sprint'],rows:a.stories.map(s=>[s.id,s.title,'','3','Ready','Sprint 7']).concat([['B9','Back again','Ananya Rao','3','Ready','Sprint 7']])},
           map:guessMap(['Number','Short description','Assigned to','Points','State','Sprint'],'servicenow'),preset:'servicenow',sprintVal:'',moduleVal:''};doImport();return a.stories.some(s=>s.id==='B9')&&!a.movedOut['B9'];})()""")
        check("a story a split moved away comes back when the team's own paste has it", back)
        # planning isn't final before the sprint starts: a story dropped then leaves the commitment and isn't a removal
        await pg.evaluate("""(()=>{const T=newTeam('Plan');T.team=[{id:'p0',name:'Pat Planner',role:'Developer',pct:100,aliases:[]}];S.teams.push(T);S.active=T.id;setCombined(false);
          const d=new Date();d.setDate(d.getDate()+7);const sp={id:'s9',name:'Sprint 7',start:iso(d),end:'',goal:'',att:{},events:[],pct:{},committed:null,stories:[]};sp.end=endFromLength(sp.start,10);T.sprints=[sp];T.current='s9';save();render();})()""")
        await paste(pg, [row("P1", "Pat Planner"), row("P2", "Pat Planner"), row("P3", "Pat Planner")], split=False)
        await pg.evaluate("S.active=S.teams.find(t=>t.name==='Plan').id;render()")
        await paste(pg, [row("P1", "Pat Planner"), row("P2", "Pat Planner")], split=False)
        res = await pg.evaluate("withTeam(S.teams.find(t=>t.name==='Plan'),()=>{const sp=sprint();return [(sp.committed||[]).slice().sort().join(),(sp.changes||[]).filter(c=>c.type==='removed').length,committedPts(sp),takenOut(sp).length];})")
        check("a story dropped before the sprint starts leaves the commitment and isn't logged as taken out", res == ["P1,P2", 0, 6, 0], str(res))
        check("no page errors", not errors, "; ".join(errors[:3]))
        await b.close()
    print(f"{sum(R)} of {len(R)} passed"); sys.exit(0 if all(R) else 1)

asyncio.run(main())
