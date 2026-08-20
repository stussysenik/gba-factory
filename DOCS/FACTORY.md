# The Factory

How GBA-Factory is built. Read this to operate the system, audit it, or pick it up cold.

`CLAUDE.md` is the law — what must be true. This file is the mechanism — how the law
is executed and how to verify it was. Where the two disagree, `CLAUDE.md` wins and this
file is the bug.

## The one-paragraph version

GBA-Factory is built by a loop of four roles working from disk, not from memory. A **scholar**
reads sources and writes evidence. A **teacher** turns evidence into one spec. A **student**
implements exactly one approved spec. The **user** holds every creative and one-way-door
decision and is the only one who promotes a decision to `agreed`. Each pass writes its
result to disk before it ends, so the next pass — human or agent, hours or weeks later —
resumes from files alone. Nothing important lives in a conversation.

## The records

Six files carry the whole story. Each answers a different question, and they interlock —
that interlock is the provenance system.

| Record | Answers | Written by |
|---|---|---|
| `DOCS/PRODUCT.mdx` | What are we building and why | teacher, from user direction |
| `DOCS/DECISIONS.md` | Who decided what, when, at what confidence | any role; **only the user** promotes to `agreed` |
| `DOCS/READINGS.md` | What evidence a claim rests on | scholar |
| `openspec/changes/*/` | What exactly gets built | teacher |
| `tasks/state.json` | Where the build stands right now | every pass |
| `tasks/session.log` | What happened, in order | every pass |

Plus git: one commit per completed unit, and the diff is the proof.

### The trace

Any line of code answers "why do you exist?" by walking backwards:

```
line of code
  → the task in openspec/changes/<change>/tasks.md that required it
  → the requirement in that change's spec/
  → the proposal that framed it
  → the DECISIONS.md entry the proposal cites
  → the READINGS.md entry that decision rests on
  → the source itself
```

**A claim with no reachable source is a defect**, not a style problem.

## The roles

Never mixed in one session. Mixing them is how specs acquire implementation bias and
implementations acquire scope.

**Scholar** — reads literature and reference docs, writes `READINGS.md` entries: source,
mechanism-level takeaway, spec-impact line. No opinions without a source. No spec text.
Dispatched whenever a spec would otherwise rest on confident vibes.

**Teacher** — brainstorm → converge → write ONE spec. Zero implementation code. Every
non-obvious claim cites a `READINGS.md` entry. Output is a change under
`openspec/changes/`: proposal, spec deltas, tasks.

**Student** — implements exactly one approved spec. If the spec is ambiguous, stop and
flag it. Never improvise around a spec — ambiguity is a bug in the spec, fixed there.

**User** — holds product shape, GUI look and feel, pricing, brand, legal, and every
one-way door. Promotes decisions to `agreed`. Runs the live visual review. Merges.

## The loop

### Unattended (overnight)

```sh
git checkout -b night/$(date +%F)
MODEL=opus UNITS=40 tasks/night.sh
```

One headless process per unit — fresh context every time, disk is the only memory.

### Attended

`CLAUDE.md` applies unchanged. The loop's commit permission is scoped to unattended runs only.

### Reading the result

```sh
tasks/dispatcher.sh   # what's next
status.sh             # the full horizon
timeline.sh           # the whole story
git log --oneline main..HEAD
```

## Gates

A gate is a script that exits non-zero, not a sentence that says "done". `verify.sh`
runs the cumulative suite; each change carries its own. Results are recorded in
`state.json.gates` with the number that proved them.

Two rules that keep gates honest:

- **A gate that only passes because a sentence exists is a defective gate.** Fix the
  gate before the surface.
- **Gates print what they did *not* prove.** A green gate with an unproven claim beside
  it is worth more than a green gate that implies more than it tested.

### The ranked tiebreaker

When two legal implementations compete, the decision is settled by rank:

1. **Accuracy** — cycle-correct emulation over fast-but-wrong.
2. **Portability** — one kernel, every target row.
3. **Atomicity** — small, reversible, provable alone.
4. **Performance** — the frame loop is throughput, ≤16.6ms per frame is law.

A design that improves term 3 by regressing term 1 is rejected without a vote.

### The queue and the sittings

`state.json` carries two lists:

- **`next`** is the work queue: only units an agent can actually close.
- **`parked`** is what is open to the user, filed by **sitting**: `DEVICE` (the built binary), `REVIEW` (eyes on a served surface), `DECIDE` (a `DECISIONS.md` promotion), `SCHOLAR` (sources a human must consume).

**No visual gate is ever self-certified.** The face is judged by the user looking at it.

## Where the other roles attach

| Role | Home | Unlocked when |
|---|---|---|
| Product designer / interaction | `openspec/changes/*/design.md` | now |
| Design system | `ds/tokens.json` | now |
| Design research | `DOCS/READINGS.md` | now |
| Mod system | `mods/` | kernel is functional |
| Store/community | `store/` | mod system ships |

## Standing bars

- **Professional tool, not a hobbyist toy.** The destination, never the thing people outgrow.
- **Face Law** (`CLAUDE.md`) governs every surface string, density value, and palette choice.
- **Surgical minimalism.** Every line justified or absent.
- **Determinism.** The emulator is deterministic — same ROM, same input, same output. Always.

## Failure modes this system is built against

| Failure | The mechanism that prevents it |
|---|---|
| Work lost when a session ends | Every unit is resumable from disk alone |
| A decision quietly reversed | `DECISIONS.md` status + binding veto, user-only promotion |
| A confident claim with no source | `READINGS.md` citation requirement |
| A spec that only its author can implement | Specs must be self-contained |
| A green board that doesn't match reality | `status.sh` reads `state.json` |
| A 200-file diff nobody can review | One commit per unit |
| An agent asserting the face looks right | No visual gate is self-certifiable |
| The same verdict re-derived every session | Verdicts written to disk with a date |
| Non-deterministic emulation | Determinism gate — same input, same output |
