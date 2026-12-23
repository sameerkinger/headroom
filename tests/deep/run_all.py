"""Run every deep test and print one line each. Exit 1 if any fails.
    python3 tests/deep/run_all.py           # about 10 minutes
    python3 tests/deep/run_all.py --quick   # fewer random programs"""
import subprocess, sys, pathlib, time
HERE = pathlib.Path(__file__).resolve().parent
quick = "--quick" in sys.argv
RUNS = [["fuzz.py", "40" if quick else "300"], ["imports.py"], ["upgrade.py"], ["rollback.py"], ["scale.py"], ["visual.py"], ["contrast.py"], ["tabs.py"], ["empty.py"], ["e2e.py"], ["split.py"], ["history.py"], ["negative.py"], ["combined.py"], ["midsprint.py"], ["program.py"]]
failed = []
for cmd in RUNS:
    t = time.time()
    r = subprocess.run([sys.executable, str(HERE / cmd[0])] + cmd[1:], capture_output=True, text=True)
    text = (r.stdout + r.stderr)
    bad = r.returncode != 0 or "Traceback" in text or any(l.startswith("FAIL ") for l in text.splitlines())
    tail = [l for l in text.splitlines() if l.strip() and "proxy" not in l.lower()][-1:] or [""]
    print(f"{'FAIL' if bad else 'ok  '} {cmd[0]:12s} {time.time()-t:5.0f}s  {tail[0][:110]}", flush=True)
    if bad: failed.append(cmd[0])
sys.exit(1 if failed else 0)
