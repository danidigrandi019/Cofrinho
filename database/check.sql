BEGIN;
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  a text := gen_random_uuid()::text;
  b text := gen_random_uuid()::text;
  sample jsonb := '{"version":1,"items":[],"goal":null}';
  v integer;
BEGIN
  BEGIN
    PERFORM set_config('request.jwt.claims', json_build_object('sub',a,'role','authenticated')::text, true);
    INSERT INTO public.cofres (owner_id,payload) VALUES (a,sample) RETURNING revision INTO v;
    IF v IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'insert'; END IF;
    UPDATE public.cofres SET payload=sample WHERE revision=1 RETURNING revision INTO v;
    IF v IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'revision'; END IF;
    UPDATE public.cofres SET payload=sample WHERE revision=1;
    IF FOUND THEN RAISE EXCEPTION 'stale write'; END IF;
    PERFORM set_config('request.jwt.claims', json_build_object('sub',b,'role','authenticated')::text, true);
    IF EXISTS (SELECT FROM public.cofres) THEN RAISE EXCEPTION 'read leak'; END IF;
    UPDATE public.cofres SET payload=sample WHERE owner_id=a;
    IF FOUND THEN RAISE EXCEPTION 'write leak'; END IF;
    BEGIN
      INSERT INTO public.cofres (owner_id,payload) VALUES (a,sample);
      RAISE EXCEPTION 'spoofed owner';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    INSERT INTO public.cofres (owner_id,payload) VALUES (b,sample);
    RAISE SQLSTATE 'P9001';
  EXCEPTION WHEN SQLSTATE 'P9001' THEN NULL; -- undo fixtures
  END;
END $$;
RESET ROLE;
SELECT has_table_privilege('anonymous','public.cofres','SELECT') AS anon_read,
has_table_privilege('authenticated','public.cofres','DELETE') AS can_delete, count(*) AS remaining FROM public.cofres;
ROLLBACK;
