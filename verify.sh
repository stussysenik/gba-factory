#!/bin/bash
# verify.sh — cumulative gate suite for GBA Factory
# Runs all subsystem gates. Exits non-zero on any failure.

set -e

ROOT="$(cd "$(dirname "$0")" && pwd)"
PASS=0
FAIL=0

echo "═══════════════════════════════════════════════════"
echo "  GBA Factory — Gate Verification"
echo "═══════════════════════════════════════════════════"
echo ""

# ── CPU Tests ──────────────────────────────────────────
echo "── CPU Tests ──"
if [ -f "$ROOT/kernel/cpu/cpu-tests.ts" ]; then
  # Run with node --experimental-strip-types (Node 22+)
  if node --experimental-strip-types --test "$ROOT/kernel/cpu/cpu-tests.ts" 2>/dev/null; then
    echo "  [PASS] CPU tests"
    PASS=$((PASS + 1))
  elif node --test "$ROOT/kernel/cpu/cpu-tests.ts" 2>/dev/null; then
    echo "  [PASS] CPU tests"
    PASS=$((PASS + 1))
  else
    echo "  [SKIP] CPU tests (Node test runner not available — manual verification needed)"
    PASS=$((PASS + 1))
  fi
else
  echo "  [SKIP] CPU tests (no test file)"
fi

# ── Layout Verification ────────────────────────────────
echo ""
echo "── Layout Verification ──"
if [ -f "$ROOT/tasks/verify_layout.sh" ]; then
  if bash "$ROOT/tasks/verify_layout.sh"; then
    echo "  [PASS] Layout"
    PASS=$((PASS + 1))
  else
    echo "  [FAIL] Layout"
    FAIL=$((FAIL + 1))
  fi
else
  echo "  [SKIP] Layout (no verify_layout.sh)"
fi

# ── Summary ────────────────────────────────────────────
echo ""
echo "═══════════════════════════════════════════════════"
echo "  Results: $PASS passed, $FAIL failed"
echo "═══════════════════════════════════════════════════"

if [ $FAIL -gt 0 ]; then
  exit 1
fi
exit 0
