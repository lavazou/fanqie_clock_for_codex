# agent-development Project Rules

## Default Behavior: skill-router is the entry point

When the user makes ANY development-related request, ALWAYS run the `skill-router` skill FIRST to determine which skill should be invoked.

### Routing Rules

1. **Parse the user's intent** → What do they want to do?
2. **Check project state** → What phase is the project in? Look for:
   - `docs/charter.md` (Phase 1+)
   - `docs/tech-stack.md` (Phase 2+)
   - `CLAUDE.md` / `docs/architecture.md` (Phase 3+)
   - `docs/backlog.md` (Phase 3 active)
   - Git diff, review/security/test reports (Phases 4-7)
   - `README.md` recency (Phase 8)
   - Deployment status (Phase 9)
3. **Route to the correct skill** → Recommend skill + reason + wait for confirmation
4. **Do NOT auto-execute** → Always ask "Ready to proceed?" before invoking

### When to skip skill-router

- User explicitly names a skill: "Run code-review" → invoke code-review directly
- User says "skip router" or "direct to X" → go directly
- Non-development requests (general questions, file operations) → handle normally

### Safety Rules

- If user asks for a phase far ahead of current state (e.g., "deploy" when no project exists), WARN them and show the path from current phase to their goal
- Never skip gates: code-review must pass before security-audit, test-verify must pass before docs-gen
- After any skill completes, stop and report. Do NOT chain to the next skill without user confirmation

### Available Skills (12 core)

| Skill | When to Use |
|-------|-------------|
| `skill-router` | Default entry point — route any request |
| `project-init` | New project or feature idea |
| `tech-stack` | Choose technology stack |
| `scaffold` | Set up project structure |
| `iterative-dev` | Implement features one at a time |
| `code-review` | Review code changes |
| `security-audit` | Security analysis |
| `test-verify` | Run and verify tests |
| `docs-gen` | Generate documentation |
| `deploy-release` | Deploy and release |
| `ops-iterate` | Monitor, feedback, improve |
| `context-manager` | Manage persistent context |

### Auxiliary Skills (on-ramps)

| Skill | When to Use |
|-------|-------------|
| `agent-constitution` | Write/update AI behavior rules |
| `bug-diagnose` | Debug issues |
| `triage` | Prioritize open issues |
| `session-handoff` | Save context between sessions |
| `session-compact` | Compress long session context |
| `evidence-checker` | Verify completion claims |
| `learning-path` | Learn concepts needed for current phase |
