#!/usr/bin/env bash
# Applies every migration, in order, to an empty PostgreSQL database, then
# runs the SQL checks in tests/db. Usage: PGURL=postgres://... tests/db/run.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${PGURL:?set PGURL to an empty database}"
psql="psql $PGURL -v ON_ERROR_STOP=1 -q"
$psql -f tests/db/00_supabase_stub.sql
for f in supabase/migrations/*.sql; do
  echo "migration: $f"
  $psql -f "$f"
done
for t in tests/db/*.sql; do
  case "$t" in */00_*) continue ;; esac
  echo "check: $t"
  $psql -f "$t"
done
