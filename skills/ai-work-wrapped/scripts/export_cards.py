#!/usr/bin/env python3
"""Export the four 1080x1920 share-card colourways to dist/share-cards/.

  python3 export_cards.py --project ~/ai-work-wrapped

Needs Google Chrome and Playwright for Python (pip install playwright).
"""
import argparse, asyncio, base64, glob, json, os
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser(); ap.add_argument('--project', default='.'); a = ap.parse_args()
P = os.path.abspath(os.path.expanduser(a.project))
PAGE = sorted(glob.glob(os.path.join(P, 'dist', '*-ai-work-wrapped-*.html')))[-1]
OUT = os.path.join(P, 'dist', 'share-cards'); os.makedirs(OUT, exist_ok=True)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome'); pg = await b.new_page(viewport={'width': 540, 'height': 960})
        await pg.goto('file://' + PAGE + '?export=1&mute=1')
        await pg.wait_for_selector('#exp', state='attached', timeout=60000)
        stem = os.path.basename(PAGE)[:-5]
        for name, url in json.loads(await pg.eval_on_selector('#exp', 'e=>e.textContent')):
            open(os.path.join(OUT, f'{stem}-{name}.png'), 'wb').write(base64.b64decode(url.split(',')[1]))
        await b.close(); print(sorted(os.listdir(OUT)))

asyncio.run(main())
