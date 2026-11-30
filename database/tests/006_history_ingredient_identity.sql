-- PLANNED / NOT TESTED. PostgreSQL 17, post-M8 contract assertions only.
-- Never execute in production. Separate isolated-target authorization required.
-- Before/after catalog and data comparisons are mandatory; see Phase 3A report.
-- Prepare synthetic fixtures separately: all three transaction types plus history
-- for an inactive ingredient. This file creates no fixtures and calls no writers.
-- Missing fixture coverage is a failure, not a vacuous pass.
-- Use stop-on-error; explicitly roll back on any error. No sequence calls occur.
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
SET LOCAL search_path = pg_catalog, pg_temp;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';
-- Complete acceptance file: session must be the qualified local synthetic coordinator.
DO $coordinator$ BEGIN
 IF session_user<>'w5_synthetic_platform' OR current_user<>session_user THEN RAISE EXCEPTION 'Qualified local coordinator required'; END IF;
END $coordinator$;
SET LOCAL ROLE postgres;
DO $history_contract$
DECLARE v_shape text[]; v_role text; v_table text; v_column record; v_oid oid;
BEGIN
  IF session_user <> 'w5_synthetic_platform' OR current_user <> 'postgres'
    OR current_setting('server_version_num')::integer / 10000 <> 17 THEN
    RAISE EXCEPTION 'Requires separately approved isolated PostgreSQL 17 administrator';
  END IF;
  SELECT c.oid INTO STRICT v_oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history' AND c.relkind='v';
  SELECT array_agg(attname || ':' || pg_catalog.format_type(atttypid,atttypmod) ORDER BY attnum)
    INTO v_shape FROM pg_catalog.pg_attribute
    WHERE attrelid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history') AND attnum>0 AND NOT attisdropped;
  IF v_shape IS DISTINCT FROM ARRAY[
    'ledger_sequence:bigint','ingredient_name:text','transaction_type:text','quantity:numeric(12,2)',
    'unit_code:text','transaction_date:date','created_at:timestamp with time zone','waste_reason:text','ingredient_id:uuid'] THEN
    RAISE EXCEPTION 'FAIL: exact ordered history contract';
  END IF;
  IF NOT EXISTS (SELECT FROM pg_catalog.pg_class WHERE oid=(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history')
      AND relkind='v' AND relowner='erp_view_owner'::regrole AND reloptions=ARRAY['security_barrier=true']) THEN
    RAISE EXCEPTION 'FAIL: owner/security options';
  END IF;
  FOREACH v_role IN ARRAY ARRAY['anon','authenticated','erp_admin_caller'] LOOP
    IF pg_catalog.has_table_privilege(v_role,(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history'),'SELECT') <> (v_role='anon')
      OR pg_catalog.has_table_privilege(v_role,(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_api' AND c.relname='inventory_history'),'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') THEN
      RAISE EXCEPTION 'FAIL: intended view access %',v_role;
    END IF;
    FOREACH v_table IN ARRAY ARRAY['units','ingredients','suppliers','inventory_transactions'] LOOP
      SELECT c.oid INTO STRICT v_oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_private' AND c.relname=v_table AND c.relkind='r';
      IF pg_catalog.has_table_privilege(v_role,(SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_private' AND c.relname=v_table AND c.relkind='r'),'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') THEN
        RAISE EXCEPTION 'FAIL: direct table access % %',v_role,v_table;
      END IF;
      FOR v_column IN SELECT attnum FROM pg_catalog.pg_attribute
        WHERE attrelid=((SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_private' AND c.relname=v_table AND c.relkind='r')) AND attnum>0 AND NOT attisdropped LOOP
        IF pg_catalog.has_column_privilege(v_role,((SELECT c.oid FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='erp_private' AND c.relname=v_table AND c.relkind='r')),v_column.attnum,'SELECT,INSERT,UPDATE,REFERENCES') THEN
          RAISE EXCEPTION 'FAIL: direct column access % %',v_role,v_table;
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
  IF (SELECT count(*) FROM pg_catalog.pg_roles WHERE rolname IN
      ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')) <> 4
    OR EXISTS (SELECT FROM pg_catalog.pg_roles WHERE rolname IN
      ('erp_table_owner','erp_view_owner','erp_function_owner','erp_admin_caller')
      AND (rolsuper OR rolcreatedb OR rolcreaterole OR rolinherit OR rolreplication OR rolbypassrls
        OR rolcanlogin <> (rolname='erp_admin_caller'))) THEN
    RAISE EXCEPTION 'FAIL: role attributes';
  END IF;
  IF (SELECT count(*) FROM pg_catalog.pg_class WHERE relnamespace='erp_private'::regnamespace
      AND relname IN ('units','ingredients','suppliers','inventory_transactions') AND relkind='r'
      AND relowner='erp_table_owner'::regrole AND relrowsecurity AND relforcerowsecurity) <> 4 THEN
    RAISE EXCEPTION 'FAIL: private ownership and forced RLS';
  END IF;
  IF pg_catalog.has_schema_privilege('erp_view_owner','erp_api','CREATE') THEN
    RAISE EXCEPTION 'FAIL: retained temporary schema permission';
  END IF;
END;
$history_contract$;
RESET ROLE;
-- Trusted expectations remain in this invoker DO's local variables, not in an
-- API-editable GUC/table. No persistent helper, privilege or fixture is created.
-- SET ROLE inside this invoker block needs controlled PostgreSQL verification.
-- SQL JSONB retains exact NUMERIC/BIGINT values; no JavaScript conversion occurs.
DO $anonymous_population$
DECLARE v_expected jsonb; v_actual jsonb; v_count bigint; v_nonnull bigint; v_field text;
BEGIN
  IF session_user <> 'w5_synthetic_platform' OR current_user <> 'w5_synthetic_platform' THEN
    RAISE EXCEPTION 'Trusted fixture capture requires approved administrator';
  END IF;
  EXECUTE 'SET LOCAL ROLE erp_table_owner';
  IF EXISTS (SELECT FROM (VALUES ('INCOMING'),('CONSUMPTION'),('WASTE')) required(kind) WHERE NOT EXISTS (SELECT FROM erp_private.inventory_transactions t WHERE t.transaction_type=required.kind)) OR NOT EXISTS (SELECT FROM erp_private.inventory_transactions t JOIN erp_private.ingredients i ON i.id=t.ingredient_id WHERE NOT i.is_active) THEN RAISE EXCEPTION 'Missing type/inactive fixture coverage'; END IF;
  SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(expected) ORDER BY expected.ledger_sequence)
    INTO v_expected FROM (
      SELECT t.ledger_sequence,i.name AS ingredient_name,t.transaction_type,t.quantity,
        u.code AS unit_code,t.transaction_date,t.created_at,t.waste_reason,t.ingredient_id
      FROM erp_private.inventory_transactions t
      JOIN erp_private.ingredients i ON i.id=t.ingredient_id
      JOIN erp_private.units u ON u.id=i.unit_id
    ) expected;
  IF v_expected IS NULL OR pg_catalog.jsonb_array_length(v_expected)=0 THEN
    RAISE EXCEPTION 'FAIL: expected synthetic population absent';
  END IF;
  EXECUTE 'SET LOCAL ROLE erp_view_owner';
  SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(h) ORDER BY h.ledger_sequence) INTO v_actual FROM erp_api.inventory_history h;
  IF v_actual IS DISTINCT FROM v_expected THEN RAISE EXCEPTION 'View-owner exact population mismatch'; END IF;
  EXECUTE 'RESET ROLE';
  EXECUTE 'SET LOCAL ROLE anon';
  IF current_user <> 'anon' THEN RAISE EXCEPTION 'FAIL: anonymous role switch'; END IF;
  SELECT pg_catalog.jsonb_agg(pg_catalog.to_jsonb(h) ORDER BY h.ledger_sequence),count(*),count(h.ingredient_id)
    INTO v_actual,v_count,v_nonnull FROM erp_api.inventory_history h;
  IF v_actual IS DISTINCT FROM v_expected OR v_count <> pg_catalog.jsonb_array_length(v_expected)
    OR v_nonnull <> v_count THEN
    RAISE EXCEPTION 'FAIL: anonymous expected population, values or non-null UUIDs';
  END IF;
  PERFORM ledger_sequence,ingredient_name,transaction_type,quantity,unit_code,
    transaction_date,created_at,waste_reason FROM erp_api.inventory_history ORDER BY ledger_sequence;
  PERFORM ingredient_id FROM erp_api.inventory_history;
  BEGIN
    PERFORM ingredient_id FROM erp_private.inventory_transactions LIMIT 0;
    RAISE EXCEPTION 'FAIL: anonymous direct private read unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  FOREACH v_field IN ARRAY ARRAY['supplier_id','recorded_by','expires_on','contact_email','phone'] LOOP
    BEGIN
      EXECUTE pg_catalog.format('SELECT %I FROM erp_api.inventory_history LIMIT 0',v_field);
      RAISE EXCEPTION 'FAIL: unrelated private field exposed';
    EXCEPTION WHEN undefined_column THEN NULL;
    END;
  END LOOP;
  EXECUTE 'RESET ROLE';
  IF current_user <> 'w5_synthetic_platform' THEN RAISE EXCEPTION 'FAIL: coordinator role restoration'; END IF;
END;
$anonymous_population$;
ROLLBACK;
-- This post-state test cannot prove unchanged pre-state policies/ACLs/dependencies.
-- Compare the separately captured before/after evidence in the report's test plan.
