#!/usr/bin/env python3
"""Record the ?reel=1 cut of the page as a 1080x1920 MP4, with the voiceover from assets/voice if there is one.

  python3 render_reel.py --project ~/ai-work-wrapped

Needs Google Chrome, Playwright for Python (pip install playwright) and ffmpeg. Writes dist/<page>-reel.mp4.
"""
import argparse, asyncio, glob, os, shutil, subprocess, time
from playwright.async_api import async_playwright

ap = argparse.ArgumentParser(); ap.add_argument('--project', default='.'); a = ap.parse_args()
P = os.path.abspath(os.path.expanduser(a.project))
PAGE = sorted(glob.glob(os.path.join(P, 'dist', '*-ai-work-wrapped-*.html')))[-1]
TMP = os.path.join(P, 'dist', '_rec'); shutil.rmtree(TMP, ignore_errors=True); os.makedirs(TMP)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome')
        # Chrome's screencast drops the bottom ~80 px of the viewport, so record 100 px taller with a fixed 1920 px stage and crop
        ctx = await b.new_context(viewport={'width': 1080, 'height': 2020}, record_video_dir=TMP, record_video_size={'width': 1080, 'height': 2020})
        t0 = time.time(); pg = await ctx.new_page()
        await pg.goto('file://' + PAGE + '?reel=hold&mute=1')
        await pg.add_style_tag(content='body.reel .stage{height:1920px!important}'); await pg.wait_for_timeout(2500)
        total = await pg.evaluate('window.__reelTotal'); print('reel length', total / 1000, 's')
        plan = await pg.evaluate('S.map(s=>[s.id,s.dur])')
        off = time.time() - t0; await pg.evaluate('window.__reelStart()')
        await pg.wait_for_timeout(total + 800)
        await ctx.close(); await b.close()
    webm = glob.glob(TMP + '/*.webm')[0]
    out = PAGE[:-5] + '-reel.mp4'
    V = os.path.join(P, 'assets', 'voice'); ins = []; fl = []; t = 0
    for sid, d in plan:   # each line starts 0.4 s after its slide appears
        w = os.path.join(V, sid + '.wav')
        if os.path.exists(w): ins += ['-i', w]; fl.append(f'[{len(fl)+1}:a]adelay={t+400}:all=1[a{len(fl)}]')
        t += d
    aud = (['-filter_complex', ';'.join(fl) + ';' + ''.join(f'[a{i}]' for i in range(len(fl))) + f'amix=inputs={len(fl)}:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aout]',
            '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '160k'] if fl else ['-an'])
    subprocess.run(['ffmpeg', '-y', '-ss', f'{off:.2f}', '-i', webm] + ins + ['-t', f'{total/1000+.4:.2f}', '-vf', 'crop=1080:1920:0:0,fps=30,format=yuv420p',
                    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart'] + aud + [out], check=True, capture_output=True)
    shutil.rmtree(TMP); print(out)

asyncio.run(main())
