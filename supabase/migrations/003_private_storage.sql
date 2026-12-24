-- Dedicated Supabase project only. Buckets are created through Storage,
-- never by editing storage metadata. Reject a missing or public bucket.
CREATE FUNCTION alc.storage_ready() RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT count(*) = 2 FROM storage.buckets
 WHERE id IN ('alc-private','alc-ledger') AND public IS FALSE
$$;
REVOKE ALL ON FUNCTION alc.storage_ready() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION alc.storage_ready() TO alc_app;
DO $$ BEGIN
 IF NOT alc.storage_ready() THEN RAISE EXCEPTION 'Create private application buckets first'; END IF;
END $$;
-- Block client-role object access even if another permissive policy is added.
CREATE POLICY alc_no_browser_objects ON storage.objects AS RESTRICTIVE FOR ALL TO anon, authenticated
 USING (bucket_id NOT IN ('alc-private','alc-ledger'))
 WITH CHECK (bucket_id NOT IN ('alc-private','alc-ledger'));
