#!/usr/bin/env bash
# Integration test for drizzle/migrations/0034 (per-user daily limit on paid AI endpoints).
# Throwaway local PostgreSQL, real migration, stubbed Supabase roles/auth. Never touches a live database.
set -uo pipefail
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"; WORK="$(mktemp -d)"; PORT="${PGPORT_TEST:-54332}"; DB=ailimit_test
RUNAS=(); if [ "$(id -u)" = "0" ]; then RUNAS=(runuser -u postgres --); chown postgres "$WORK"; fi
FAILS=0
q()  { "${RUNAS[@]}" "$PGBIN/psql" -X -q -At -h "$WORK" -p "$PORT" -d "$DB" "$@" 2>&1; }
svc(){ q -c "SET ROLE service_role; $*" | grep -v '^SET$'; }
as() { local uid="$1"; shift; q -c "SET ROLE authenticated; SET app.uid='$uid'; $*" | grep -v '^SET$'; }
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1 (expected '$2', got '$3')"; FAILS=$((FAILS+1)); fi; }
cleanup() { "${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$WORK/data" -m immediate stop >/dev/null 2>&1; rm -rf "$WORK"; }; trap cleanup EXIT
"${RUNAS[@]}" "$PGBIN/initdb" -D "$WORK/data" -A trust >/dev/null || exit 2
"${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$WORK/data" -o "-p $PORT -k $WORK -c listen_addresses='' -c max_connections=100" -w -l "$WORK/pg.log" start >/dev/null || exit 2
"${RUNAS[@]}" "$PGBIN/createdb" -h "$WORK" -p "$PORT" "$DB"
U1=11111111-1111-1111-1111-111111111111; U2=22222222-2222-2222-2222-222222222222; U3=33333333-3333-3333-3333-333333333333
q -v ON_ERROR_STOP=1 <<SQL >/dev/null || exit 2
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE TABLE auth.users (id uuid PRIMARY KEY);
GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
INSERT INTO auth.users VALUES ('$U1'),('$U2'),('$U3');
SQL
MIG="$REPO/drizzle/migrations/0034_ai_endpoint_daily_limit.sql"
q -v ON_ERROR_STOP=1 -f "$MIG" >/dev/null || { echo "FAIL  0034 did not apply"; exit 1; }
q -v ON_ERROR_STOP=1 -f "$MIG" >/dev/null || { echo "FAIL  0034 not re-runnable"; FAILS=$((FAILS+1)); }
A() { svc "SELECT public.consume_ai_call('$1','$2',$3)->>'allowed'" | sed 's/^true$/t/;s/^false$/f/'; }

echo "== limit holds =="
r=""; for i in 1 2 3 4 5; do r="$r$(A $U1 generate-motivation 3)"; done
check "limit 3: first three allowed, then blocked" "tttff" "$r"
echo "== separate budgets =="
check "other endpoint has its own budget" t "$(A $U1 athlete-matcher 3)"
check "other user has their own budget" t "$(A $U2 generate-motivation 3)"
echo "== day rollover =="
q -c "UPDATE public.ai_usage SET usage_date = usage_date - 1 WHERE user_id='$U1'" >/dev/null
check "a new UTC day starts a fresh budget" t "$(A $U1 generate-motivation 3)"
echo "== concurrency: 30 parallel calls, limit 6 =="
for i in $(seq 1 30); do ( svc "SELECT public.consume_ai_call('$U3','music-recommendations',6)->>'allowed'" > "$WORK/r$i" ) & done; wait
check "exactly 6 allowed" 6 "$(cat "$WORK"/r* | grep -c '^true$')"
check "counter never exceeds the limit" 6 "$(q -At -c "SELECT calls FROM public.ai_usage WHERE user_id='$U3' AND endpoint='music-recommendations'")"
echo "== validation =="
check "limit 0 always blocks" f "$(A $U2 other 0)"
case "$(svc "SELECT public.consume_ai_call('$U2','x',-1)")" in *AI_LIMIT_BAD_ARGUMENTS*) check "negative limit rejected" ok ok;; *) check "negative limit rejected" ok bad;; esac
case "$(svc "SELECT public.consume_ai_call(NULL,'x',5)")" in *AI_LIMIT_BAD_ARGUMENTS*) check "NULL user rejected" ok ok;; *) check "NULL user rejected" ok bad;; esac
echo "== privileges =="
for who in "anon" "authenticated"; do
  case "$(q -c "SET ROLE $who; SELECT public.consume_ai_call('$U1','x',999)")" in *"permission denied"*) check "$who cannot call consume_ai_call" ok ok;; *) check "$who cannot call consume_ai_call" ok bad;; esac
  case "$(q -c "SET ROLE $who; SELECT * FROM public.ai_usage")" in *"permission denied"*) check "$who cannot read ai_usage" ok ok;; *) check "$who cannot read ai_usage" ok bad;; esac
  case "$(q -c "SET ROLE $who; UPDATE public.ai_usage SET calls=0")" in *"permission denied"*) check "$who cannot reset counters" ok ok;; *) check "$who cannot reset counters" ok bad;; esac
done
echo "== housekeeping =="
q -c "INSERT INTO public.ai_usage VALUES ('$U2','old',(now() AT TIME ZONE 'utc')::date - 60, 3)" >/dev/null
check "purge removes only rows older than 35 days" "1" "$(svc "SELECT public.purge_old_ai_usage()")"
check "recent rows survive purge" t "$(q -At -c "SELECT count(*) > 0 FROM public.ai_usage" | sed 's/^t$/t/')"
echo; if [ "$FAILS" -eq 0 ]; then echo "ALL CHECKS PASSED"; else echo "$FAILS CHECK(S) FAILED"; exit 1; fi
