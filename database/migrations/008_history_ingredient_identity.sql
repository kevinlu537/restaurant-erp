-- LOCAL CANDIDATE ONLY. PostgreSQL 17; requires effective M1-M7 and separate execution approval.
BEGIN ISOLATION LEVEL READ COMMITTED;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
SET LOCAL search_path = pg_catalog, pg_temp;
DO $m8_environment$
BEGIN
  IF current_setting('server_version_num')::integer / 10000 <> 17
    OR session_user <> 'postgres' OR current_user <> 'postgres' THEN
    RAISE EXCEPTION 'M8 requires approved PostgreSQL 17 postgres session';
  END IF;
  IF (SELECT count(*) FROM pg_catalog.pg_roles WHERE rolname IN
      ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')) <> 4
    OR EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname IN
      ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')
      AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls
        OR rolcanlogin <> (rolname='erp_admin_caller'))) THEN
    RAISE EXCEPTION 'M8 ERP role attributes differ from approved baseline';
  END IF;
END;
$m8_environment$;
-- Exact P5-I1 administrator exception; no inferred platform grantor.
DO $m8_memberships$
DECLARE v_platform oid;
BEGIN
  IF session_user <> 'postgres' OR current_user <> 'postgres' THEN
    RAISE EXCEPTION 'P5-I1 requires session_user and current_user postgres at stage entry';
  END IF;
  SELECT oid INTO v_platform FROM pg_catalog.pg_roles
    WHERE rolname = NULLIF(pg_catalog.current_setting('erp_migration.platform_grantor', true), '');
  IF v_platform IS NULL OR v_platform = 'postgres'::regrole
    OR v_platform IN (SELECT oid FROM pg_catalog.pg_roles WHERE rolname IN ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')) THEN
    RAISE EXCEPTION 'Supply the independently verified exact platform grantor in erp_migration.platform_grantor; do not infer or guess it';
  END IF;
  IF (SELECT count(*) FROM pg_catalog.pg_roles WHERE rolname IN ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')) <> 4 THEN
    RAISE EXCEPTION 'All four ERP roles must exist for membership verification';
  END IF;
  IF EXISTS (
    WITH expected AS (
      SELECT oid AS roleid, 'postgres'::regrole::oid AS member, v_platform AS grantor,
        true AS admin_option, false AS inherit_option, false AS set_option
      FROM pg_catalog.pg_roles WHERE rolname IN ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')
      UNION ALL
      SELECT oid, 'postgres'::regrole::oid, 'postgres'::regrole::oid, false, false, true
      FROM pg_catalog.pg_roles WHERE rolname IN ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')
    ), actual AS (
      SELECT roleid, member, grantor, admin_option, inherit_option, set_option
      FROM pg_catalog.pg_auth_members
      WHERE roleid IN (SELECT oid FROM pg_catalog.pg_roles WHERE rolname IN ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller'))
        OR member IN (SELECT oid FROM pg_catalog.pg_roles WHERE rolname IN ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller'))
    )
    SELECT FROM expected e FULL JOIN actual a
      ON a.roleid=e.roleid AND a.member=e.member AND a.grantor=e.grantor
      AND a.admin_option=e.admin_option AND a.inherit_option=e.inherit_option AND a.set_option=e.set_option
    WHERE e.roleid IS NULL OR a.roleid IS NULL
  ) THEN
    RAISE EXCEPTION 'P5-I1 membership mismatch: stop and review exact member, role, grantor and ADMIN/INHERIT/SET; no automatic cleanup or alternative shape';
  END IF;
END;
$m8_memberships$;

-- No persistent privilege changes: M2 already grants ingredient_id SELECT.
DO $m8_preflight$
DECLARE v_shape text[]; v_identity oid;
BEGIN
  IF current_setting('server_version_num')::integer / 10000 <> 17 THEN
    RAISE EXCEPTION 'M8 requires PostgreSQL 17';
  END IF;
  SELECT c.oid INTO STRICT v_identity FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history' AND c.relkind='v';
  SELECT c.oid INTO STRICT v_identity FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_private' AND c.relname='inventory_transactions' AND c.relkind='r';
  SELECT array_agg(attname || ':' || pg_catalog.format_type(atttypid,atttypmod) ORDER BY attnum)
    INTO v_shape FROM pg_catalog.pg_attribute
    WHERE attrelid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history') AND attnum>0 AND NOT attisdropped;
  IF v_shape IS DISTINCT FROM ARRAY[
    'ledger_sequence:bigint','ingredient_name:text','transaction_type:text','quantity:numeric(12,2)',
    'unit_code:text','transaction_date:date','created_at:timestamp with time zone','waste_reason:text']
    OR NOT EXISTS (SELECT FROM pg_catalog.pg_class WHERE oid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history')
      AND relkind='v' AND relowner='erp_view_owner'::regrole
      AND reloptions=ARRAY['security_barrier=true'])
    OR NOT pg_catalog.has_column_privilege('erp_view_owner',(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_private' AND c.relname='inventory_transactions'),'ingredient_id','SELECT')
    OR NOT pg_catalog.has_table_privilege('anon',(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history'),'SELECT')
    OR pg_catalog.has_schema_privilege('erp_view_owner','erp_api','CREATE') THEN
    RAISE EXCEPTION 'M8 baseline mismatch; stop for review, do not broaden privileges';
  END IF;
END;
$m8_preflight$;
-- This is not a self-authenticating fingerprint. The trusted executor must load
-- the reviewed reference manifest via its approved session-input procedure.
-- Capture it from known-good isolated M1-M7, never auto-bless the target.
-- Locks cover the view and its referenced relations until transaction end.
-- Freeze concurrent maintenance separately: role/catalog changes need not honor
-- these relation locks. See the Phase 4C runbook before any execution.
-- Explicit owner contexts; all locks must succeed or the transaction aborts.
-- PostgreSQL 17.12 P22 proof: same-owner DDL takes a non-recursive exclusive
-- view lock without changing the definition/ACL/options/dependencies. Do not
-- replace the definition or normalize options before the locked manifest gate.
SET LOCAL ROLE erp_table_owner;
LOCK TABLE erp_private.inventory_transactions, erp_private.ingredients, erp_private.units IN ACCESS EXCLUSIVE MODE;
SET LOCAL ROLE erp_view_owner;
ALTER VIEW erp_api.inventory_history OWNER TO CURRENT_USER;
SET LOCAL ROLE postgres;
DO $m8_drift_gate$
DECLARE v_expected jsonb; v_actual jsonb;
BEGIN
  v_expected := NULLIF(pg_catalog.current_setting('erp_migration.history_baseline', true), '')::jsonb;
  IF v_expected IS NULL OR pg_catalog.jsonb_typeof(v_expected) <> 'object' THEN
    RAISE EXCEPTION 'M8 requires independently reviewed M1-M7 history manifest; stop';
  END IF;
  SELECT pg_catalog.jsonb_build_object(
    'definition', pg_catalog.pg_get_viewdef(c.oid, false),
    'owner', pg_catalog.pg_get_userbyid(c.relowner),
    'options', c.reloptions,
    'relation_acl', (SELECT pg_catalog.jsonb_agg(x::text ORDER BY x::text)
      FROM pg_catalog.unnest(c.relacl) x),
    'columns', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'position',a.attnum,'name',a.attname,'type',pg_catalog.format_type(a.atttypid,a.atttypmod),
      'typmod',a.atttypmod,'acl',(SELECT pg_catalog.jsonb_agg(x::text ORDER BY x::text)
        FROM pg_catalog.unnest(a.attacl) x)) ORDER BY a.attnum)
      FROM pg_catalog.pg_attribute a WHERE a.attrelid=c.oid AND a.attnum>0 AND NOT a.attisdropped),
    'dependencies', (SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
      'kind',d.deptype,'object',pg_catalog.pg_describe_object(d.refclassid,d.refobjid,d.refobjsubid))
      ORDER BY d.deptype,pg_catalog.pg_describe_object(d.refclassid,d.refobjid,d.refobjsubid))
      FROM pg_catalog.pg_rewrite r JOIN pg_catalog.pg_depend d
        ON d.classid='pg_catalog.pg_rewrite'::regclass AND d.objid=r.oid
      WHERE r.ev_class=c.oid AND r.rulename='_RETURN')
  ) INTO STRICT v_actual FROM pg_catalog.pg_class c WHERE c.oid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history');
  IF v_actual IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'M8 history definition, dependencies or ACL manifest mismatch; stop without replacement';
  END IF;
END;
$m8_drift_gate$;
-- Same temporary schema permission pattern as M4/M6, revoked before commit.
SET LOCAL ROLE erp_table_owner;
GRANT CREATE ON SCHEMA erp_api TO erp_view_owner;
SET LOCAL ROLE erp_view_owner;
DO $m8_replace$
DECLARE v_before pg_catalog.pg_class%ROWTYPE; v_after pg_catalog.pg_class%ROWTYPE;
  v_column_acl_before jsonb; v_column_acl_after jsonb;
BEGIN
  SELECT * INTO STRICT v_before FROM pg_catalog.pg_class WHERE oid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history');
  SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(attnum,attacl::text) ORDER BY attnum)
    INTO v_column_acl_before FROM pg_catalog.pg_attribute
    WHERE attrelid=v_before.oid AND attnum BETWEEN 1 AND 8 AND NOT attisdropped;
  EXECUTE $view$
    CREATE OR REPLACE VIEW erp_api.inventory_history WITH (security_barrier=true) AS
    SELECT t.ledger_sequence, i.name AS ingredient_name, t.transaction_type, t.quantity,
      u.code AS unit_code, t.transaction_date, t.created_at, t.waste_reason, t.ingredient_id
    FROM erp_private.inventory_transactions t
    JOIN erp_private.ingredients i ON i.id=t.ingredient_id
    JOIN erp_private.units u ON u.id=i.unit_id
  $view$;
  SELECT * INTO STRICT v_after FROM pg_catalog.pg_class WHERE oid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history');
  SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_array(attnum,attacl::text) ORDER BY attnum)
    INTO v_column_acl_after FROM pg_catalog.pg_attribute
    WHERE attrelid=v_after.oid AND attnum BETWEEN 1 AND 8 AND NOT attisdropped;
  IF v_after.oid <> v_before.oid OR v_after.relowner <> v_before.relowner
    OR v_after.relacl IS DISTINCT FROM v_before.relacl
    OR v_after.reloptions IS DISTINCT FROM v_before.reloptions
    OR v_column_acl_after IS DISTINCT FROM v_column_acl_before THEN
    RAISE EXCEPTION 'M8 view identity, owner, ACL or security options changed';
  END IF;
END;
$m8_replace$;
SET LOCAL ROLE erp_table_owner;
REVOKE CREATE ON SCHEMA erp_api FROM erp_view_owner;
SET LOCAL ROLE postgres;
DO $m8_cleanup$
BEGIN
  IF pg_catalog.has_schema_privilege('erp_view_owner','erp_api','CREATE')
    OR NOT pg_catalog.has_column_privilege('anon',(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history'),'ingredient_id','SELECT')
    OR (SELECT count(*) FROM pg_catalog.pg_attribute
      WHERE attrelid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history') AND attnum>0 AND NOT attisdropped) <> 9
    OR NOT EXISTS (SELECT FROM pg_catalog.pg_attribute
      WHERE attrelid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history') AND attnum=9 AND attname='ingredient_id'
        AND atttypid='uuid'::regtype AND NOT attisdropped) THEN
    RAISE EXCEPTION 'M8 final shape/access/temporary privilege check failed';
  END IF;
END;
$m8_cleanup$;
COMMIT;

