#!/bin/bash
# status.sh — show the full horizon of the build

ROOT="$(cd "$(dirname "$0")" && pwd)"

echo "═══════════════════════════════════════════════════"
echo "  GBA Factory — Status"
echo "═══════════════════════════════════════════════════"
echo ""

# ── Current Phase ──────────────────────────────────────
echo "── Current Phase ──"
echo "  Phase 1: CPU Core (Foundation)"
echo ""

# ── Open Gates ─────────────────────────────────────────
echo "── Open Gates ──"
if [ -f "$ROOT/tasks/state.json" ]; then
  # Parse state.json (simple grep for now)
  python3 -c "
import json, sys
with open('$ROOT/tasks/state.json') as f:
    state = json.load(f)
print('  Next (work queue):')
for item in state.get('next', []):
    status = item.get('status', 'unknown')
    name = item.get('name', 'unnamed')
    gate = item.get('gate', 'none')
    print(f'    [{status.upper():12s}] {name} (gate: {gate})')
print()
print('  Parked:')
parked = state.get('parked', [])
if not parked:
    print('    (none)')
else:
    for item in parked:
        print(f'    {item}')
print()
print('  Gates:')
for name, info in state.get('gates', {}).items():
    status = info.get('status', 'unknown')
    last = info.get('last_run', 'never')
    print(f'    [{status.upper():8s}] {name} (last: {last})')
" 2>/dev/null || echo "  (state.json parse error — check format)"
else
  echo "  (no state.json)"
fi

echo ""

# ── Recent Sessions ────────────────────────────────────
echo "── Recent Sessions ──"
if [ -f "$ROOT/tasks/session.log" ]; then
  tail -5 "$ROOT/tasks/session.log" | while IFS= read -r line; do
    echo "  $line"
  done
else
  echo "  (no session.log)"
fi

echo ""

# ── File Counts ────────────────────────────────────────
echo "── Repository Stats ──"
KERNEL_FILES=$(find "$ROOT/kernel" -name "*.ts" 2>/dev/null | wc -l | tr -d ' ')
UI_FILES=$(find "$ROOT/ui" -name "*.ts" 2>/dev/null | wc -l | tr -d ' ')
SPEC_FILES=$(find "$ROOT/openspec" -name "*.md" 2>/dev/null | wc -l | tr -d ' ')
echo "  Kernel files: $KERNEL_FILES"
echo "  UI files: $UI_FILES"
echo "  Spec files: $SPEC_FILES"
echo ""

echo "═══════════════════════════════════════════════════"
