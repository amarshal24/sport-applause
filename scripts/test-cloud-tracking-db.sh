#!/usr/bin/env bash
# Integration test for db/pending/06 (cloud tracking: entitlements, jobs table, private bucket).
# Throwaway local PostgreSQL, real migration, stubbed Supabase roles/auth/storage. Never touches a live database.
set -uo pipefail
PGBIN="${PGBIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
REPO="$(cd "$(dirname "$0")/.." && pwd)"; WORK="$(mktemp -d)"; PORT="${PGPORT_TEST:-54341}"; DB=ctrack_test
RUNAS=(); if [ "$(id -u)" = "0" ]; then RUNAS=(runuser -u postgres --); chown postgres "$WORK"; fi
FAILS=0
q()  { "${RUNAS[@]}" "$PGBIN/psql" -X -q -At -h "$WORK" -p "$PORT" -d "$DB" "$@" 2>&1; }
as() { local uid="$1"; shift; q -c "SET ROLE authenticated; SET app.uid='$uid'; $*" | grep -v '^SET$'; }
svc(){ q -c "SET ROLE service_role; $*" | grep -v '^SET$'; }
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1 (expected '$2', got '$3')"; FAILS=$((FAILS+1)); fi; }
cleanup() { "${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$WORK/data" -m immediate stop >/dev/null 2>&1; rm -rf "$WORK"; }; trap cleanup EXIT
"${RUNAS[@]}" "$PGBIN/initdb" -D "$WORK/data" -A trust >/dev/null || exit 2
"${RUNAS[@]}" "$PGBIN/pg_ctl" -D "$WORK/data" -o "-p $PORT -k $WORK -c listen_addresses='' -c max_connections=100" -w -l "$WORK/pg.log" start >/dev/null || exit 2
"${RUNAS[@]}" "$PGBIN/createdb" -h "$WORK" -p "$PORT" "$DB"
U1=11111111-1111-1111-1111-111111111111; U2=22222222-2222-2222-2222-222222222222; U3=33333333-3333-3333-3333-333333333333
U4=44444444-4444-4444-4444-444444444444; U5=55555555-5555-5555-5555-555555555555; U6=66666666-6666-6666-6666-666666666666
q -v ON_ERROR_STOP=1 <<SQL >/dev/null || exit 2
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth; CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, email_confirmed_at timestamptz);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS \$\$ SELECT nullif(current_setting('app.uid', true),'')::uuid \$\$;
CREATE SCHEMA storage;
CREATE TABLE storage.buckets (id text PRIMARY KEY, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
CREATE TABLE storage.objects (bucket_id text, name text); ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION storage.foldername(n text) RETURNS text[] LANGUAGE sql IMMUTABLE AS \$\$ SELECT string_to_array(n, '/') \$\$;
GRANT USAGE ON SCHEMA public, auth, storage TO anon, authenticated, service_role;
GRANT SELECT, INSERT, DELETE ON storage.objects TO authenticated;
GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
CREATE TABLE public.founding100_applications (email text, status text);
CREATE TABLE public.subscriptions (user_id uuid, environment text, price_id text, status text, current_period_end timestamptz);
CREATE TABLE public.fx_purchases (user_id uuid, environment text, price_id text, refunded_at timestamptz);
INSERT INTO auth.users VALUES ('$U1','a@x.test',now()),('$U2','b@x.test',now()),('$U3','c@x.test',now()),('$U4','d@x.test',now()),('$U5','e@x.test',NULL),('$U6','f@x.test',now());
INSERT INTO public.founding100_applications VALUES ('a@x.test','selected'),('e@x.test','selected'),('f@x.test','pending');
INSERT INTO public.subscriptions VALUES ('$U2','sandbox','fx_pro_monthly','active',now()+interval '10 days');
INSERT INTO public.subscriptions VALUES ('$U6','sandbox','fx_pro_monthly','canceled',now()-interval '1 day');
INSERT INTO public.fx_purchases VALUES ('$U3','sandbox','fx_pro_pack_onetime',NULL),('$U3','sandbox','skin_pro_onetime',NULL),('$U3','sandbox','skin_starter_onetime',NULL),
  ('$U4','sandbox','skin_elite_onetime',now()),('$U4','sandbox','skin_starter_onetime',NULL);
SQL
MIG="$REPO/db/pending/06_cloud_tracking_jobs.sql"
q -v ON_ERROR_STOP=1 -f "$MIG" >/dev/null || { echo "FAIL  0039 did not apply"; exit 1; }
q -v ON_ERROR_STOP=1 -f "$MIG" >/dev/null || { echo "FAIL  0039 not re-runnable"; FAILS=$((FAILS+1)); }
E() { svc "SELECT public.tracking_entitlements('$1','${2:-sandbox}')->>'$3'" | sed 's/^true$/t/;s/^false$/f/'; }

echo "== entitlements =="
check "selected Founding 100 member counts as member" t "$(E $U1 sandbox member)"
check "active Pro FX subscriber is a member" t "$(E $U2 sandbox member)"
check "pack owner: pack true, member false" "t/f" "$(E $U3 sandbox pack)/$(E $U3 sandbox member)"
check "highest skin tier wins (pro over starter)" pro "$(E $U3 sandbox skin_tier)"
check "refunded elite skin does not count; starter does" starter "$(E $U4 sandbox skin_tier)"
check "unconfirmed email is not a Founding 100 member" f "$(E $U5 sandbox member)"
check "pending application is not a member" f "$(E $U6 sandbox member)"
check "expired cancelled subscription is not a member" f "$(E $U6 sandbox member)"
check "other environment sees nothing" "f/free" "$(E $U3 live pack)/$(E $U3 live skin_tier)"
check "member with no purchases: skin free" free "$(E $U1 sandbox skin_tier)"

echo "== privileges =="
check "members cannot call tracking_entitlements" "denied" "$(as $U1 "SELECT public.tracking_entitlements('$U1')" | grep -c 'permission denied' | sed 's/^[1-9].*/denied/;s/^0$/allowed/')"
check "anon cannot either" "denied" "$(q -c "SET ROLE anon; SELECT public.tracking_entitlements('$U1')" | grep -c 'permission denied' | sed 's/^[1-9].*/denied/;s/^0$/allowed/')"

echo "== tracking_jobs =="
J1=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1; J2=aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2
svc "INSERT INTO public.tracking_jobs (job_id,user_id,input_path) VALUES ('$J1','$U1','$U1/a.mp4'),('$J2','$U2','$U2/b.mp4')" >/dev/null
check "member sees only own jobs" "1" "$(as $U1 "SELECT count(*) FROM public.tracking_jobs")"
check "member cannot insert jobs" "denied" "$(as $U1 "INSERT INTO public.tracking_jobs (job_id,user_id,input_path) VALUES (gen_random_uuid(),'$U1','x')" | grep -c 'permission denied' | sed 's/^[1-9].*/denied/;s/^0$/allowed/')"
check "member cannot edit jobs" "denied" "$(as $U1 "UPDATE public.tracking_jobs SET status='succeeded'" | grep -c 'permission denied' | sed 's/^[1-9].*/denied/;s/^0$/allowed/')"
check "bad status rejected" "rejected" "$(svc "UPDATE public.tracking_jobs SET status='weird'" | grep -c 'check constraint' | sed 's/^[1-9].*/rejected/;s/^0$/accepted/')"

echo "== bucket =="
check "bucket is private with a size cap" "f|52428800" "$(q -c "SELECT public||'|'||file_size_limit FROM storage.buckets WHERE id='tracking-inputs'" | sed 's/^false|/f|/')"
as $U1 "INSERT INTO storage.objects VALUES ('tracking-inputs','$U1/clip.mp4')" >/dev/null
check "member can upload into own folder" 1 "$(q -c "SELECT count(*) FROM storage.objects WHERE name='$U1/clip.mp4'")"
check "member cannot upload into someone else's folder" "denied" "$(as $U1 "INSERT INTO storage.objects VALUES ('tracking-inputs','$U2/clip.mp4')" | grep -c 'row-level security' | sed 's/^[1-9].*/denied/;s/^0$/allowed/')"
q -c "INSERT INTO storage.objects VALUES ('tracking-inputs','$U2/other.mp4')" >/dev/null
check "member reads only own files" "1" "$(as $U1 "SELECT count(*) FROM storage.objects WHERE bucket_id='tracking-inputs'")"
echo; [ "$FAILS" = 0 ] && echo "ALL PASSED" || { echo "$FAILS FAILED"; exit 1; }
