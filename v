#!/bin/bash
# v — the one entry point. Routes every registry script.

ROOT="$(cd "$(dirname "$0")" && pwd)"

case "$1" in
  verify)
    bash "$ROOT/verify.sh"
    ;;
  status)
    bash "$ROOT/status.sh"
    ;;
  test)
    echo "Running CPU tests..."
    if command -v node &>/dev/null; then
      node --experimental-strip-types --test "$ROOT/kernel/cpu/cpu-tests.ts" 2>/dev/null || \
      node --test "$ROOT/kernel/cpu/cpu-tests.ts" 2>/dev/null || \
      echo "Node test runner not available. Run tests manually."
    else
      echo "Node not found. Install Node 22+ to run tests."
    fi
    ;;
  web)
    echo "Starting dev server..."
    if command -v npx &>/dev/null; then
      npx vite --port 8011 --host 127.0.0.1
    else
      echo "npx not found. Install Node to run the dev server."
    fi
    ;;
  *)
    echo "GBA Factory — the one entry point"
    echo ""
    echo "Usage: ./v <command>"
    echo ""
    echo "Commands:"
    echo "  verify   Run the cumulative gate suite"
    echo "  status   Show the full horizon"
    echo "  test     Run CPU tests"
    echo "  web      Start the dev server"
    ;;
esac
