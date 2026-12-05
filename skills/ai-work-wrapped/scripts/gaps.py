#!/usr/bin/env python3
"""List what the story is still missing, slide by slide, so the interview asks only what the logs cannot answer.

  python3 gaps.py --project ~/ai-work-wrapped

Prints one line per slide: READY (enough data), ASK (a question from references/interview.md would fill it)
or OFF (left out, which is fine). The question ids (Q1, Q2, ...) point to references/interview.md.
"""
import argparse, glob, json, os


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--project', default='.'); a = ap.parse_args()
    P = os.path.abspath(os.path.expanduser(a.project))
    s = json.load(open(os.path.join(P, 'story.json'))) if os.path.exists(os.path.join(P, 'story.json')) else {}
    scans = sorted(glob.glob(os.path.join(P, 'data', 'claude-wrapped-*.json')))
    D = json.load(open(scans[-1])) if scans else {}
    E = json.load(open(os.path.join(P, 'data', 'extra.json'))) if os.path.exists(os.path.join(P, 'data', 'extra.json')) else {}
    prods = s.get('products') or []
    rows = [
        ('data', 'READY' if D else 'ASK', 'scan found' if D else 'no scan yet: run scripts/scan.sh', ''),
        ('data', 'READY' if E else 'ASK', f"{E.get('commits', 0)} commits, {E.get('claude', {}).get('sessionsStarted', 0)} sessions started" if E else 'no extra stats yet: run scripts/extra_stats.py', 'Q3' if not E else ''),
        ('cover', 'READY' if s.get('name') else 'ASK', 'name and tagline', 'Q1'),
        ('intro', 'READY' if (s.get('start') or {}).get('date') else 'ASK', 'start date and what came before', 'Q2'),
        ('growth', 'READY' if s.get('milestones') else 'ASK', 'milestones on the curve (optional)', 'Q4'),
        ('hours', 'READY' if s.get('hoursNote') else 'ASK', 'what runs outside these hours (optional)', 'Q5'),
        ('dictation', 'READY' if (s.get('dictation') or {}).get('tiles') else 'ASK', 'dictation tool numbers (optional)', 'Q6'),
        ('delegator', 'READY' if (s.get('delegator') or {}).get('groups') else 'ASK', 'labels for MCP servers, agents outside Claude Code', 'Q7'),
        ('builder', 'READY' if (s.get('builder') or {}).get('tiles') else 'ASK', 'repos, skills, own servers, data layer', 'Q8'),
        ('team', 'READY' if (s.get('team') or {}).get('departments') else 'ASK', 'internal agents per department (optional)', 'Q9'),
        ('value', 'READY' if (s.get('value') or {}).get('framing') else 'ASK', 'what Claude builds versus what runs the product', 'Q10'),
        ('howbuilt', 'READY' if s.get('builtWith') and prods else 'ASK', 'products and the built-with line', 'Q11'),
    ]
    for i, p in enumerate(prods):
        miss = [k for k in ('name', 'url', 'cta') if not p.get(k)] + ([] if not p.get('slide') else [k for k in ('headline', 'steps') if not p['slide'].get(k)])
        rows.append((f"product {p.get('name', i + 1)}", 'ASK' if miss else 'READY', 'missing: ' + ', '.join(miss) if miss else 'complete', 'Q11' if miss else ''))
    rows += [
        ('pattern', 'READY' if (s.get('pattern') or {}).get('steps') else 'ASK', 'what the products have in common (optional)', 'Q12'),
        ('persona', 'READY' if (s.get('persona') or {}).get('rule') else 'ASK', 'your own rule for using AI (optional)', 'Q13'),
        ('finale', 'READY' if prods and all(p.get('cta') for p in prods) else 'ASK', 'one call to action per product', 'Q14'),
        ('sources', 'READY' if s.get('sources') else 'ASK', 'where every typed-in number comes from', 'Q15'),
    ]
    w = max(len(r[0]) for r in rows)
    for name, st, what, q in rows: print(f'{name:<{w}}  {st:<5}  {what}{"  -> " + q if st == "ASK" and q else ""}')


if __name__ == '__main__':
    main()
