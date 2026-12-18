BEGIN;

CREATE TABLE public.cofres (
  owner_id text PRIMARY KEY,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  payload jsonb NOT NULL,
  recovery jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (jsonb_typeof(payload) = 'object' AND payload ?& ARRAY['version','items','goal']
    AND payload->'version' = '1'::jsonb AND jsonb_typeof(payload->'items') = 'array'
    AND jsonb_array_length(payload->'items') <= 30000 AND octet_length(payload::text) <= 12000000),
  CHECK (recovery IS NULL OR octet_length(recovery::text) <= 12000000)
);

ALTER TABLE public.cofres ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.cofres FROM PUBLIC, anonymous, authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT (owner_id, payload), UPDATE (payload, recovery) ON public.cofres TO authenticated;

CREATE POLICY cofre_pessoal ON public.cofres FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.user_id()))
  WITH CHECK (owner_id = (SELECT auth.user_id()));

CREATE FUNCTION public.advance_revision() RETURNS trigger
  LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  NEW.revision := OLD.revision + 1;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.advance_revision() FROM PUBLIC;

CREATE TRIGGER cofre_revision BEFORE UPDATE ON public.cofres
  FOR EACH ROW EXECUTE FUNCTION public.advance_revision();

NOTIFY pgrst, 'reload schema';

COMMIT;
