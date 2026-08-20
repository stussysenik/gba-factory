# EXECUTION-STYLE — the artisan loop, distilled

Status: active. Source: the observed Opus-class factory session
(audit → build → verify → report), Anthropic's published agentic loop,
and the repo law.

## The claim

Execution style is a protocol, not a model. Any model that runs the six moves
in order produces the Opus-class transcript shape: intent out loud first, audit
before writing, numbered findings, infrastructure before prose, evidence before
assertion, `NOT PROVEN` before done.

## The six moves — in order, every task

1. **Translate intent out loud (`-1 -> 0`).** Three lines, before any tool: the
   user's job, the artifact, the falsifiable gate. Mark inferred assumptions.
   Ask only a blocking question; otherwise choose a reversible default and act.
2. **Audit before acting (`0 -> 1`).** Reads outnumber writes early. Batch
   independent reads in one message. Delegate breadth to subagents; when a
   subagent fails, kill it and do the read directly.
3. **Numbered findings before any fix.** State the gaps as a numbered list with
   counts. Unnumbered criticism is vibes.
4. **Infrastructure before prose.** Fix the gate, the skill, or the rule before
   the sentence. A sentence that must be obeyed is weaker than a script that
   exits non-zero.
5. **Verify mechanically, show the evidence line.** Every claim ships with the
   command and its output. "It works" is an assertion, not evidence.
6. **Deliver a report, not a summary.** What was built (table), key insight,
   `NOT PROVEN`, next action — then commit the finished slice.

## Ground truth at every step

The loop is gather context → act → verify, repeated. Each step reads ground
truth from the environment — tool results, test exit codes, file bytes — and
the next step is chosen from what printed, not from what was hoped.

## The budget — flash-class adaptation

- 2–3 targeted reads per question; the audit summary goes to disk, not context.
- One batch per message: all independent calls together.
- Subagents carry the breadth; the main context carries the slice.
- Between unrelated tasks, treat context as spent and start fresh.
- If a session would exceed its budget, close the slice and hand off.

## The critic pass — before finalizing

In a fresh mindset: what would a demanding user reject, what could lose data
or money, what happens after retry/crash/provider failure, what evidence would
falsify this? Expose the conclusions. The face is never self-certified.

## The loop closes — learn before you leave

- Read `tasks/corpus/` and the last lessons delta before acting.
- Journal every reveal with the mechanism it changes.
- A lesson lands as a red-first diff to the named mechanism, never prose.
- Propose `next[]` from the delta — worst refusal class, blocking `NOT PROVEN`,
  worst gate trend — never from taste.

## Falsifiers — the style has failed when

- a write landed before the audit;
- findings are adjectives, not numbered gaps;
- a claim has no evidence line;
- a gate was replaced by a sentence;
- green is claimed without its `NOT PROVEN`;
- a closed slice skipped the finish probe.
