#!/usr/bin/env python3
"""Render-check a built cinematic deck headlessly.

Screenshots every beat of every scene (settled), the midpoint of every
transition, collects console/page errors, and writes a contact sheet.

  python3 check.py path/to/dist/index.html --out shots
  python3 check.py dist/index.html --scene growth --after 1.0 --after 4.0
  python3 check.py dist/index.html --size 1920x1080 --no-transitions

Exit code 1 if the page threw, logged errors, or a frame came out blank.
Needs: playwright (python) with chromium; Pillow for the contact sheet.
"""
import argparse
import json
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist",
        "--enable-webgl", "--disable-gpu-sandbox"]


def blank(png_path):
    """True if the frame is (almost) a single flat colour."""
    try:
        from PIL import Image, ImageStat
    except ImportError:
        return False
    im = Image.open(png_path).convert("L").resize((160, 90))
    return ImageStat.Stat(im).stddev[0] < 1.0


def contact_sheet(paths, out, cols=4):
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        print("  (Pillow missing: no contact sheet)")
        return
    if not paths:
        return
    tw, th, pad, lab = 480, 270, 8, 22
    rows = (len(paths) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + lab + pad) + pad), (24, 24, 24))
    d = ImageDraw.Draw(sheet)
    for n, p in enumerate(paths):
        im = Image.open(p).convert("RGB").resize((tw, th))
        x = pad + (n % cols) * (tw + pad)
        y = pad + (n // cols) * (th + lab + pad)
        sheet.paste(im, (x, y + lab))
        d.text((x, y + 4), pathlib.Path(p).stem, fill=(200, 200, 200))
    sheet.save(out)
    print(f"  contact sheet -> {out}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("html")
    ap.add_argument("--out", default="shots")
    ap.add_argument("--size", default="1280x720")
    ap.add_argument("--scene", action="append", help="scene id or 1-based index (repeatable)")
    ap.add_argument("--after", type=float, action="append",
                    help="seconds after the beat started (repeatable, default 3.0)")
    ap.add_argument("--no-transitions", action="store_true")
    ap.add_argument("--timeout", type=int, default=120)
    a = ap.parse_args()

    html = pathlib.Path(a.html).resolve()
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    w, h = (int(v) for v in a.size.lower().split("x"))
    afters = a.after or [3.0]

    errors, shots, blanks = [], [], []
    with sync_playwright() as p:
        b = p.chromium.launch(channel=os.environ.get('CHECK_CHANNEL') or None, args=ARGS)  # CHECK_CHANNEL=chrome uses the installed Google Chrome
        page = b.new_page(viewport={"width": w, "height": h})
        page.on("console", lambda m: m.type in ("error",) and errors.append(f"console: {m.text}"))
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.goto(f"{html.as_uri()}?headless&w={w}&h={h}")
        try:
            page.wait_for_function("(window.deck && window.deck.ready === true) || !!window.__deckError", timeout=a.timeout * 1000)
            if page.evaluate("!!window.__deckError"):
                raise RuntimeError(page.evaluate("window.__deckError"))
        except Exception as ex:
            print(f"Deck never became ready: {ex}")
            for e in errors:
                print("  ", e)
            page.screenshot(path=str(out / "failed-load.png"))
            sys.exit(1)

        scenes = page.evaluate("window.deck.scenes()")
        print(f"{len(scenes)} scenes: " + ", ".join(f"{s['id']}({s['beats']})" for s in scenes))
        wanted = range(len(scenes))
        if a.scene:
            sel = set()
            for s in a.scene:
                if s.isdigit():
                    sel.add(int(s) - 1)
                else:
                    sel |= {k for k, sc in enumerate(scenes) if sc["id"] == s}
            wanted = sorted(sel)

        for k in wanted:
            sc = scenes[k]
            if k > 0 and not a.no_transitions:
                page.evaluate(f"window.deck.seekTransition({k}, 0.5)")
                f = out / f"{k + 1:02d}-{sc['id']}-transition.png"
                page.screenshot(path=str(f))
                shots.append(f)
            for bt in range(sc["beats"]):
                for t in afters:
                    page.evaluate(f"window.deck.seek({k}, {bt}, {t})")
                    suffix = f"-t{t:g}" if len(afters) > 1 else ""
                    f = out / f"{k + 1:02d}-{sc['id']}-b{bt + 1}{suffix}.png"
                    page.screenshot(path=str(f))
                    shots.append(f)
                    if blank(f):
                        blanks.append(f.name)
            print(f"  ok  {sc['id']}")
        b.close()

    contact_sheet([str(s) for s in shots], out / "contact.png")
    report = {"shots": len(shots), "errors": errors, "blank": blanks}
    (out / "report.json").write_text(json.dumps(report, indent=2))
    if errors:
        print("\nERRORS:")
        for e in errors:
            print("  ", e)
    if blanks:
        print("\nBLANK FRAMES (flat colour — check the scene renders):")
        for f in blanks:
            print("  ", f)
    print(f"\n{len(shots)} screenshots in {out}/")
    sys.exit(1 if errors or blanks else 0)


if __name__ == "__main__":
    main()
