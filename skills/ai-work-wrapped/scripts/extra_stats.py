#!/usr/bin/env python3
"""Measure what the claude-wrapped scan does not: parallel sessions you started, tool calls per MCP server,
your own git commits and your skill files. Reads only this computer. Writes data/extra.json.

  python3 extra_stats.py --project ~/ai-work-wrapped --since 2026-05-20 \
      --repos ~/code ~/work --author you@example.com --author "Your Name" \
      --skills ~/.claude/skills ~/code

--repos   folders to search for git repositories (up to 4 levels deep)
--author  your commit email or name, as often as needed (bots and teammates are left out)
--skills  folders to search for SKILL.md files
"""
import argparse, collections, datetime as dt, glob, json, os, subprocess

SKIP = {'node_modules', '.venv', 'venv', '.next', 'dist', 'build', '.upstream'}


def claude_logs(root, since):
    started = 0; srv = collections.Counter(); seen = set()
    for f in glob.glob(os.path.join(root, 'projects', '**', '*.jsonl'), recursive=True):
        try:
            for line in open(f, errors='ignore'):
                if '"tool_use"' not in line: continue
                try: o = json.loads(line)
                except ValueError: continue
                if (o.get('timestamp') or '9')[:10] < since: continue
                c = (o.get('message') or {}).get('content') if isinstance(o.get('message'), dict) else None
                if not isinstance(c, list): continue
                for b in c:
                    if not isinstance(b, dict) or b.get('type') != 'tool_use' or b.get('id') in seen: continue
                    seen.add(b.get('id')); n = b.get('name', '')
                    if n.endswith('start_session'): started += 1
                    if n.startswith('mcp__'): srv[n.split('__')[1]] += 1
        except OSError:
            pass
    return {'sessionsStarted': started, 'mcpServers': [{'name': k, 'count': v} for k, v in srv.most_common(25)]}


def find(paths, test, depth=4):
    out = set()
    for p in paths:
        p = os.path.abspath(os.path.expanduser(p)); base = p.count(os.sep)
        for d, dirs, files in os.walk(p):
            if test(d, files): out.add(os.path.realpath(d))
            dirs[:] = [x for x in dirs if x not in SKIP and not (x.startswith('.') and x != '.claude')] if d.count(os.sep) - base < depth else []
    return sorted(out)


def commits(repos, authors, since):
    who = {a.lower() for a in authors}; rows = {}; per_repo = collections.Counter()
    for r in repos:
        res = subprocess.run(['git', '-C', r, 'log', '--all', '--no-merges', f'--since={since}', '--format=%H%x09%aI%x09%ae%x09%an'],
                             capture_output=True, text=True)
        for line in res.stdout.splitlines():
            p = line.split('\t')
            if len(p) < 4 or (p[2].lower() not in who and p[3].lower() not in who) or p[0] in rows: continue
            rows[p[0]] = p[1][:10]; per_repo[r] += 1
    return collections.Counter(rows.values()), len(per_repo)


def streak(days):
    ds = sorted(dt.date.fromisoformat(d) for d in days); best = cur = 0; end = None; prev = None
    for d in ds:
        cur = cur + 1 if prev and (d - prev).days == 1 else 1
        if cur > best: best, end = cur, d
        prev = d
    return [best, str(end) if end else None]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', default='.')
    ap.add_argument('--since', required=True, help='YYYY-MM-DD, the start date from story.json')
    ap.add_argument('--repos', nargs='*', default=[])
    ap.add_argument('--author', action='append', default=[])
    ap.add_argument('--skills', nargs='*', default=[])
    ap.add_argument('--claude-dir', default=os.environ.get('CLAUDE_CONFIG_DIR', os.path.expanduser('~/.claude')))
    a = ap.parse_args()
    P = os.path.abspath(os.path.expanduser(a.project))
    scan = json.load(open(sorted(glob.glob(os.path.join(P, 'data', 'claude-wrapped-*.json')))[-1]))
    heat = {k: v for k, v in scan.get('heat', {}).items() if k >= a.since}

    repos = find(a.repos, lambda d, f: os.path.exists(os.path.join(d, '.git'))) if a.repos else []
    daily, nrepos = commits(repos, a.author, a.since) if repos and a.author else (collections.Counter(), 0)
    skills = find(a.skills, lambda d, f: 'SKILL.md' in f, depth=6) if a.skills else []

    days = set(heat) | set(daily)
    last = max(days) if days else scan['coverage']['lastDay']
    months = collections.OrderedDict()
    for d in sorted(days):
        m = months.setdefault(d[:7], {'commits': 0, 'prompts': 0, 'activeDays': 0})
        m['commits'] += daily.get(d, 0); m['prompts'] += heat.get(d, 0); m['activeDays'] += 1
    big = max(daily.items(), key=lambda x: x[1]) if daily else None
    out = {
        'since': a.since, 'last': last,
        'days': len(days), 'streak': streak(days),
        'commits': sum(daily.values()), 'reposWithCommits': nrepos, 'reposScanned': len(repos),
        'biggestCommitDay': list(big) if big else None,
        'activity': {d: daily.get(d, 0) + heat.get(d, 0) for d in sorted(days)},
        'months': months,
        'skills': {'files': len(skills), 'names': len({os.path.basename(s) for s in skills})},
        'claude': claude_logs(a.claude_dir, a.since),
    }
    os.makedirs(os.path.join(P, 'data'), exist_ok=True)
    json.dump(out, open(os.path.join(P, 'data', 'extra.json'), 'w'), indent=1)
    show = {k: v for k, v in out.items() if k not in ('activity', 'months')}
    show['claude'] = {'sessionsStarted': out['claude']['sessionsStarted'], 'mcpServers': out['claude']['mcpServers'][:8]}
    print(json.dumps(show, indent=1))


if __name__ == '__main__':
    main()
