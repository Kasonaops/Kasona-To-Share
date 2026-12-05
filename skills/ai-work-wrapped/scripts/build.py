#!/usr/bin/env python3
"""Build the AI Work Wrapped page as one self-contained HTML file.

  python3 build.py --project ~/ai-work-wrapped

Reads from the project folder:
  story.json                      what the interview filled in (see example/story.json)
  data/claude-wrapped-<year>.json the claude-wrapped scan (scripts/scan.sh)
  data/extra.json                 optional, from scripts/extra_stats.py
  assets/voice/durations.json     optional, from scripts/render_voice.py
Every image path in story.json (png, jpg, svg, webp) is inlined, so the page works offline.
Writes dist/<name>-ai-work-wrapped-<year>.html.

The player, music and stylesheet come from claude-wrapped by Nate Herk (MIT), pinned in UPSTREAM.md.
"""
import argparse, base64, glob, json, mimetypes, os, re, subprocess, sys

SKILL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PIN = '83ac1a55bb032adff4013f70aed72f4f346928f4'
REPO = 'https://github.com/nateherkai/claude-wrapped'


def upstream_dir():
    d = os.path.join(SKILL, '.upstream', 'claude-wrapped')
    if not os.path.exists(os.path.join(d, 'assets', 'template.html')):
        os.makedirs(os.path.dirname(d), exist_ok=True)
        subprocess.run(['git', 'clone', '-q', REPO, d], check=True)
        subprocess.run(['git', '-C', d, 'checkout', '-q', PIN], check=True)
    return d


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', default='.', help='folder with story.json, data/ and assets/')
    a = ap.parse_args()
    P = os.path.abspath(os.path.expanduser(a.project))
    rd = lambda p: open(p, encoding='utf8').read()
    story = json.load(open(os.path.join(P, 'story.json')))
    scans = sorted(glob.glob(os.path.join(P, 'data', 'claude-wrapped-*.json')))
    if not scans: sys.exit('No scan found. Run scripts/scan.sh first (it writes data/claude-wrapped-<year>.json).')
    D = json.load(open(scans[-1]))
    extra = os.path.join(P, 'data', 'extra.json')
    D['git'] = json.load(open(extra)) if os.path.exists(extra) else {}

    # Count from the start date the person chose. Prompts and active days are trimmed with the calendar;
    # hours, tokens and value still cover the whole scan (the caveats file says so).
    start = (story.get('start') or {}).get('date')
    if start:
        early = {k: v for k, v in D.get('heat', {}).items() if k < start}
        for k in early: D['heat'].pop(k)
        D['totals']['prompts'] = D['totals'].get('prompts', 0) - sum(early.values())
        D['totals']['activeDays'] = D['totals'].get('activeDays', 0) - len(early)
        D['coverage']['firstDay'] = D['coverage']['codeFirstDay'] = start
    D['firstPrompt'] = None          # never shown: it is private
    D['projects'] = []               # folder names stay on this computer
    D['name'] = story.get('name') or D.get('name')

    def inline(o):
        if isinstance(o, dict): return {k: inline(v) for k, v in o.items()}
        if isinstance(o, list): return [inline(v) for v in o]
        if isinstance(o, str) and re.search(r'\.(png|jpe?g|svg|webp)$', o, re.I):
            f = os.path.join(P, o)
            if os.path.exists(f):
                m = mimetypes.guess_type(f)[0] or 'image/png'
                return f'data:{m};base64,' + base64.b64encode(open(f, 'rb').read()).decode()
            print('warning: image not found, left out:', o)
            return ''
        return o
    D['story'] = inline(story)

    L = rd(os.path.join(upstream_dir(), 'assets', 'template.html')).split('\n')
    seg = lambda x, y: '\n'.join(L[x - 1:y])   # 1-based, inclusive, line numbers of the pinned template
    name = story.get('name') or 'My'
    esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;')
    head = seg(1, 5) + f"\n<title>{esc(name)}'s AI Work Wrapped {D.get('year', '')}</title>\n" + seg(8, 10) + '\n'
    css = '<style>\n' + seg(12, 138) + '\n' + rd(os.path.join(SKILL, 'template', 'extra.css')) + '\n</style>\n</head>\n'
    body = seg(141, 160).replace('<span id="brandline">Claude Wrapped</span>', f'<span id="brandline">{esc(story.get("brandline") or "AI Work Wrapped")}</span>')
    voice = os.path.join(P, 'assets', 'voice', 'durations.json')
    js_head = seg(161, 161) + '''
<script>
"use strict";
const raw = document.getElementById('wrapped-data').textContent.trim();
const D = JSON.parse(raw);
const params = new URLSearchParams(location.search);
const MUTED_START = params.has('mute');
const VOICE = ''' + (rd(voice) if os.path.exists(voice) else '{}') + ''';   // narration length per slide in seconds
const G = D.git || {};
''' + seg(175, 208)
    player = seg(744, 825).replace("e.target.closest('button') || !started", "e.target.closest('button, a') || !started")
    player = player.replace("  show(0);\n  document.getElementById('startBtn')",
        "  show(0);\n  if (params.has('reel')) { document.body.classList.add('reel'); window.__reelStart = () => { started = true; show(0); }; if (params.get('reel') !== 'hold') window.__reelStart(); }\n  document.getElementById('startBtn')")
    assert "params.has('reel')" in player, 'upstream template changed: check the pin in UPSTREAM.md'
    tpl = '\n'.join([head, css, body, js_head, seg(209, 287), rd(os.path.join(SKILL, 'template', 'slides.js')), rd(os.path.join(SKILL, 'template', 'card.js')), player])
    html = tpl.replace('/*__WRAPPED_DATA__*/null', json.dumps(D).replace('<', '\\u003c'))
    os.makedirs(os.path.join(P, 'dist'), exist_ok=True)
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-') or 'my'
    out = os.path.join(P, 'dist', f"{slug}-ai-work-wrapped-{D.get('year', '')}.html")
    open(out, 'w', encoding='utf8').write(html)
    print(out, len(html) // 1024, 'KB')


if __name__ == '__main__':
    main()
