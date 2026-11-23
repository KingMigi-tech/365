# Project skills — Seed pack

Installed from [Jakeschincariol/seed-skill](https://github.com/Jakeschincariol/seed-skill) (MIT), project-local under `.cursor/skills/` (not global `~/.cursor/skills` or `~/.claude/skills`).

Upstream install options reviewed: Claude Code plugin marketplace, or `cp -r seed-*` into skills. This project used the folder-copy method into Cursor’s project skills directory.

Runtime artifacts write to `./seed/` (gitignored). Optional config: copy `seed-plan/config.example.json` → `seed/config.json` and set your own `sec_user_agent` / founder fields — do not commit secrets.
