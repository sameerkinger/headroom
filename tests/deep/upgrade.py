"""Upgrade path: data saved by each released version opens in the new build with nothing lost.
Two routes: (a) a backup file restored in the new build, (b) the same browser storage, as when someone
replaces Headroom.html with the new release and opens it again."""
import asyncio, json, subprocess, shutil, pathlib, tempfile
from playwright.async_api import async_playwright
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT

TAGS = ["v2.8.0", "v2.9.0", "v2.10.0", "v2.10.1", "v2.11.0", "v2.12.0", "v2.13.0", "v2.14.0", "v2.15.0", "v2.16.0", "v2.17.0", "v2.18.0", "v2.19.0", "v2.20.0", "v2.20.1", "v2.20.2", "v2.20.3", "v2.20.4", "v2.20.5"]
NEW = str(PAGE_FILE)
COUNT = """(()=>{const t=S.teams;return {teams:t.length,people:t.reduce((a,T)=>a+(T.team||[]).length,0),sprints:t.reduce((a,T)=>a+(T.sprints||[]).length,0),
 stories:t.reduce((a,T)=>a+(T.sprints||[]).reduce((b,s)=>b+(s.stories||[]).length,0),0),actions:t.reduce((a,T)=>a+(T.actions||[]).length,0),blockers:t.reduce((a,T)=>a+(T.blockers||[]).length,0),
 leave:t.reduce((a,T)=>a+(T.sprints||[]).reduce((b,s)=>b+Object.values(s.att||{}).reduce((c,x)=>c+Object.keys(x||{}).length,0),0),0),
 approvals:t.reduce((a,T)=>a+(T.sprints||[]).reduce((b,s)=>b+Object.keys(s.approvals||{}).length,0),0),names:t.map(T=>T.name).join('|')}})()"""
EDIT = """(()=>{const T=S.teams[0];T.name='Renamed by old version';const sp=T.sprints[T.sprints.length-1];const m=T.team[0];sp.att=sp.att||{};sp.att[m.id]=sp.att[m.id]||{};sp.att[m.id][sp.start]='P';
 (T.actions=T.actions||[]).push({id:'oldact',text:'Action from the old version',owner:'team',sprint:sp.id,status:'open',createdAt:sp.start});save();})()"""
RENDER = """(()=>{const bad=[];for(const T of S.teams){S.active=T.id;for(const t of ['dash','sprint','stories','team','trends','lead','settings']){tab=t;try{render();}catch(e){bad.push(t+': '+e);}
 const x=document.querySelector('#main').innerText;if(/\\bNaN\\b|\\bundefined\\b/.test(x))bad.push(t+' shows NaN/undefined');}}return bad;})()"""

async def main():
    tmp = pathlib.Path(tempfile.mkdtemp())
    results = []
    async with async_playwright() as p:
        for tag in TAGS:
            d = tmp / tag; d.mkdir()
            (d / "old.html").write_bytes(subprocess.run(["git", "-C", str(ROOT), "show", f"{tag}:Headroom.html"], capture_output=True, check=True).stdout)
            shutil.copy(NEW, d / "new.html")
            prof = d / "profile"
            ctx = await p.chromium.launch_persistent_context(str(prof), **LAUNCH, accept_downloads=True)
            pg = ctx.pages[0] if ctx.pages else await ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
            await pg.goto((d / "old.html").as_uri()); await pg.click("[data-act=setupDemo]")
            await pg.evaluate(EDIT); await pg.wait_for_timeout(800)
            before = await pg.evaluate(COUNT)
            await pg.evaluate("tab='settings';render()")
            async with pg.expect_download() as dl:
                await pg.click("[data-act=backup]")
            bpath = d / "backup.json"; await (await dl.value).save_as(bpath)
            # route b: same browser storage, new file
            await pg.goto((d / "new.html").as_uri()); await pg.wait_for_timeout(1500)
            after_b = await pg.evaluate(COUNT); bad_b = await pg.evaluate(RENDER)
            await ctx.close()
            # route a: fresh browser, restore the backup
            b = await p.chromium.launch(**LAUNCH); pg2 = await b.new_page(); errs2 = []
            pg2.on("pageerror", lambda e: errs2.append(str(e)[:200]))
            await pg2.goto((d / "new.html").as_uri()); await pg2.click("[data-act=setupDemo]")
            await pg2.evaluate("tab='settings';render()")
            pg2.on("dialog", lambda dlg: asyncio.ensure_future(dlg.accept()))
            await pg2.set_input_files("#restore", str(bpath)); await pg2.wait_for_timeout(1500)
            # some versions ask to confirm in-page
            for sel in ["[data-act=restoreGo]", "[data-act=confirmRestore]", "[data-act=restoreYes]"]:
                if await pg2.locator(sel).count(): await pg2.click(sel); await pg2.wait_for_timeout(800)
            after_a = await pg2.evaluate(COUNT); bad_a = await pg2.evaluate(RENDER)
            await b.close()
            ok = before == after_a == after_b and not (errs or errs2 or bad_a or bad_b)
            results.append({"tag": tag, "ok": ok, "before": before, "restore": after_a, "storage": after_b, "errors": errs + errs2, "render": bad_a + bad_b})
            print(("PASS " if ok else "FAIL ") + tag, json.dumps({"before": before, "restore": after_a if after_a != before else "same", "storage": after_b if after_b != before else "same", "errors": errs + errs2, "render": bad_a + bad_b})[:900], flush=True)
    json.dump(results, open(str(OUT / "upgrade.json"), "w"), indent=1)
    sys.exit(0 if all(r["ok"] for r in results) else 1)

if __name__=="__main__": asyncio.run(main())
