import asyncio, subprocess, pathlib, tempfile, shutil
from playwright.async_api import async_playwright
from upgrade import COUNT, RENDER
import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from common import PAGE, PAGE_FILE, LAUNCH, OUT, ROOT
async def main():
  d=pathlib.Path(tempfile.mkdtemp());(d/"old.html").write_bytes(subprocess.run(["git","-C",str(ROOT),"show","v2.20.5:Headroom.html"],capture_output=True,check=True).stdout);shutil.copy(str(PAGE_FILE),d/"new.html")
  async with async_playwright() as p:
    ctx=await p.chromium.launch_persistent_context(str(d/"prof"),**LAUNCH);pg=ctx.pages[0];errs=[];pg.on("pageerror",lambda e:errs.append(str(e)[:200]))
    await pg.goto((d/"new.html").as_uri());await pg.click("[data-act=setupDemo]");await pg.evaluate("S.settings.rules=cleanRules({sdWarn:80,sdBad:60});save()");await pg.wait_for_timeout(800);a=await pg.evaluate(COUNT)
    await pg.goto((d/"old.html").as_uri());await pg.wait_for_timeout(1500);b=await pg.evaluate(COUNT);bad=await pg.evaluate(RENDER);await pg.evaluate("save()");await pg.wait_for_timeout(800)
    await pg.goto((d/"new.html").as_uri());await pg.wait_for_timeout(1500);r=await pg.evaluate("JSON.stringify(S.settings.rules)")
    print("PASS" if a==b and not errs and not bad and '"sdWarn":80' in r else "FAIL", a==b, errs, bad, r)
    await ctx.close()
asyncio.run(main())
