"""Build Headroom.html from the source in src/.

Headroom ships as one offline HTML file, but the source lives in small files:

    src/shell.html     the page around the code, with @@CSS@@ and @@JS@@ where the code goes
    src/css/*.css      styles, joined in file-name order
    src/js/*.js        the script, joined in order of the leading number in each file name into one classic script

The JS files share one scope, exactly as before the split, so a file can use anything
defined in an earlier one. The numbers in the file names set the order.

    python3 tools/build.py          # write Headroom.html (with its CSP hash) and CHANGELOG.md
    python3 tools/build.py --check  # exit 1 if either doesn't match src/ (used by tests and CI)

Edit src/, never Headroom.html directly: the next build overwrites it.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
PAGE = ROOT / "Headroom.html"
CHANGELOG = ROOT / "CHANGELOG.md"
sys.path.insert(0, str(ROOT / "tools"))
import csp  # noqa: E402


def read(p):
    with open(p, encoding="utf-8", newline="") as f:
        return f.read()


def ordered(folder, ext):
    """Files sorted by their leading number (2 before 10), then by name."""
    def key(p):
        head = p.name.split("-", 1)[0]
        return (int(head) if head.isdigit() else 10**9, p.name)
    return sorted(folder.glob("*." + ext), key=key)


def build():
    shell = read(SRC / "shell.html")
    css = "".join(read(p) for p in ordered(SRC / "css", "css"))
    js = "".join(read(p) for p in ordered(SRC / "js", "js"))
    for name in ("CSS", "JS"):
        if shell.count("@@" + name + "@@") != 1:
            sys.exit("src/shell.html must contain @@" + name + "@@ exactly once")
    if "</style" in css.lower():
        sys.exit("a CSS file contains </style, which would end the page's styles early")
    if "</script" in js.lower():
        sys.exit("a JS file contains </script, which would end the page's script early")
    if "@@JS@@" in css or "@@CSS@@" in js:
        sys.exit("a source file contains a build marker (@@CSS@@ or @@JS@@)")
    i, j = shell.index("@@CSS@@"), shell.index("@@JS@@")
    if i > j:
        sys.exit("src/shell.html must have @@CSS@@ before @@JS@@")
    html = shell[:i] + css + shell[i + 7:j] + js + shell[j + 6:]
    return csp.stamp(html)


def changelog():
    """CHANGELOG.md, written from the release notes in src/js/01-core.js so they are kept in one place."""
    import json
    core = read(SRC / "js" / "01-core.js")
    i = core.index("const CHANGES = [") + len("const CHANGES = ")
    notes = json.loads(core[i:core.index("]];", i) + 2])
    out = ["# Changelog", "",
           "What changed in each release of Headroom. The same notes show inside the app after an update.",
           "This file is written by `tools/build.py` from `src/js/01-core.js`; edit the notes there.",
           "Downloads and checksums are on the [releases page](https://github.com/sameerkinger/headroom/releases).", ""]
    for version, items in notes:
        out.append("## " + version)
        out.append("")
        out.extend("- " + x for x in items)
        out.append("")
    return "\n".join(out)


def write(path, text):
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def main():
    html, log = build(), changelog()
    if "--check" in sys.argv:
        bad = [p.name for p, t in ((PAGE, html), (CHANGELOG, log)) if not p.exists() or read(p) != t]
        print("Headroom.html and CHANGELOG.md match src/" if not bad else ", ".join(bad) + " out of date: run python3 tools/build.py")
        sys.exit(0 if not bad else 1)
    write(PAGE, html)
    write(CHANGELOG, log)
    print("Built Headroom.html:", len(html.encode("utf-8")), "bytes,", csp.script_hash(html), "and CHANGELOG.md")


if __name__ == "__main__":
    main()
