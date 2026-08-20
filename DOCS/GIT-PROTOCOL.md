# GIT-PROTOCOL.md — Version Control Discipline

## The Rules

1. **One commit per unit.** One closed slice, one commit — never leave the tree dirtier than you found it.
2. **Commit locally, often.** Push on review only.
3. **Commit messages are the record.** `type(scope): what was done` (subject ≤ 72 chars), body carries the falsifiable claim and `NOT PROVEN` lines.
4. **Commits are local and frequent.** One closed slice, one commit.
5. **In-flight churn is never committed.** A phase whose gates are green on a settled tree is committed by the agent so the next agent starts clean.

## Commit Types

| Type | Use |
|---|---|
| `feat` | New feature or capability |
| `fix` | Bug fix |
| `spec` | Spec change (proposal, spec, tasks) |
| `docs` | Documentation only |
| `refactor` | Code change that neither fixes nor adds |
| `test` | Adding or correcting tests |
| `chore` | Build, tooling, layout |

## Branch Convention

- `main` — stable, gate-green
- `night/YYYY-MM-DD` — unattended overnight runs
- `change/<name>` — OpenSpec changes

## The Ledger Rule

A change's `tasks.md` checkboxes MUST be ticked in the **same commit** that lands the corresponding work. A tick is a claim — grep the identifier the task's **Gate:** line names before building on any box you did not personally watch print.
