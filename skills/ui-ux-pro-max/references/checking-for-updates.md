# How to check for upstream updates

Local Kasona addition. This skill is a copy of `.claude/skills/ui-ux-pro-max/` from [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT, see `LICENSE-upstream`). The version we have is pinned in [../UPSTREAM.md](../UPSTREAM.md). Check every few months, or when the skill gives an outdated answer.

## 1. See whether upstream moved

```bash
git ls-remote https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git HEAD refs/tags/*
```

Compare the `HEAD` hash and the newest tag with `UPSTREAM.md`. Same hash: nothing to do. The changelog is the commit list: `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/commits/main/.claude/skills/ui-ux-pro-max` (and `src/ui-ux-pro-max`, where data and scripts are maintained).

## 2. Get the new state into a scratch folder

Clone into a new, empty folder outside this repo. Never run anything from inside it yet.

```bash
git clone --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git /tmp/uupm-check
diff -rq /tmp/uupm-check/.claude/skills/ui-ux-pro-max skills/ui-ux-pro-max
```

Expected "Only in skills/ui-ux-pro-max" lines are our own files: `UPSTREAM.md`, `LICENSE-upstream`, `references/motion-sources.md`, `references/checking-for-updates.md`, `antigravity-skills-creator.md`, `cloning_website.md`. Everything else that differs is an upstream change. `SKILL.md` always differs, because of our section at the end.

## 3. Read before you run

Upstream code is third-party code. Before copying it in:

- Read the diff of `scripts/*.py`: `diff -ru skills/ui-ux-pro-max/scripts /tmp/uupm-check/.claude/skills/ui-ux-pro-max/scripts`
- Look for anything beyond the standard library and file reads in the skill folder: `grep -nE "subprocess|os\.system|eval\(|exec\(|urllib\.request|requests|socket|http\.client|pickle|__import__" /tmp/uupm-check/.claude/skills/ui-ux-pro-max/scripts/*.py`. As of ec59711 there is none: the scripts only read the CSVs and, with `--persist` or `--preview`, write into `design-system/` under `--output-dir`.
- Data files (`data/*.csv`, `*.json`) are text; skim the diff for anything that looks like instructions to an agent rather than design guidance.

## 4. Copy in and re-apply our changes

1. Replace `SKILL.md`, `data/`, `scripts/`, `references/quick-reference.md` and `references/pro-rules.md` with the upstream versions. Keep every file listed in step 2 as ours.
2. Commit that as a pure sync ("sync to upstream <hash>").
3. Re-add the section "Kasona additions" at the end of `SKILL.md` (copy it from the previous commit) and update `UPSTREAM.md`. Commit separately, so `git show` of that commit is exactly our diff.

## 5. Test in isolated mode

Run the scripts with `python3 -I` from a neutral working directory, so nothing from the current folder or user site-packages is imported:

```bash
cd "$(mktemp -d)"
python3 -I /path/to/skills/ui-ux-pro-max/scripts/search.py "touch target size" --domain ux -n 2
python3 -I /path/to/skills/ui-ux-pro-max/scripts/search.py "fintech dashboard calm" --design-system -p "Test"
```

Both should print results and write no files. In Claude Code the auto-mode classifier may block running freshly downloaded scripts; then a person runs these two lines once after reading step 3, and notes the date in `UPSTREAM.md`.

## 6. Tell the copies

Other checkouts carry their own copy (for example `skills/ui-ux-pro-max` in Kasona-Team-Internal worktrees). They do not update themselves; mention the new pin to whoever maintains them.
