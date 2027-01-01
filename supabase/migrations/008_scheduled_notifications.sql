-- Scheduled self-letter email notification dispatch helpers.
-- SECURITY DEFINER lets /api/maintenance claim due un-notified self-letters
-- without bypassing RLS for user sessions and without ever exposing letter contents.

CREATE OR REPLACE FUNCTION alc.claim_due_reminders(now_ms bigint, batch_limit integer DEFAULT 25)
RETURNS TABLE(
  id text,
  owner text,
  created bigint,
  opens_at bigint,
  notify_origin text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  stale_cutoff bigint := now_ms - 300000;
  rec record;
  payload jsonb;
BEGIN
  FOR rec IN
    SELECT l.id, l.owner, l.body, l.created
    FROM alc.letters l
    WHERE l.status = 'private'
      AND (l.body::jsonb ->> 'kind') = 'self'
      AND (l.body::jsonb ->> 'opensAt') IS NOT NULL
      AND (l.body::jsonb ->> 'opensAt')::bigint <= now_ms
      AND (l.body::jsonb ->> 'openedAt') IS NULL
      AND (l.body::jsonb ->> 'reminderSentAt') IS NULL
      AND COALESCE((l.body::jsonb ->> 'reminderAttempts')::integer, 0) < 5
      AND COALESCE((l.body::jsonb ->> 'reminderNextTryAt')::bigint, 0) <= now_ms
      AND COALESCE((l.body::jsonb ->> 'reminderClaimedAt')::bigint, 0) <= stale_cutoff
    ORDER BY (l.body::jsonb ->> 'opensAt')::bigint ASC
    LIMIT GREATEST(1, LEAST(batch_limit, 100))
    FOR UPDATE SKIP LOCKED
  LOOP
    payload := rec.body::jsonb || jsonb_build_object('reminderClaimedAt', now_ms);
    UPDATE alc.letters SET body = payload::text WHERE alc.letters.id = rec.id;
    id := rec.id;
    owner := rec.owner;
    created := rec.created;
    opens_at := (payload ->> 'opensAt')::bigint;
    notify_origin := COALESCE(payload ->> 'notifyOrigin', '');
    RETURN NEXT;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION alc.finish_due_reminder(
  letter_id text,
  sent_ms bigint DEFAULT NULL,
  next_try_ms bigint DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog
AS $$
DECLARE
  cur text;
  payload jsonb;
  attempts integer;
BEGIN
  SELECT body INTO cur FROM alc.letters WHERE id = letter_id AND status = 'private' FOR UPDATE;
  IF cur IS NULL THEN
    RETURN;
  END IF;
  payload := (cur::jsonb) - 'reminderClaimedAt';
  IF sent_ms IS NOT NULL THEN
    payload := (payload - 'reminderNextTryAt') || jsonb_build_object('reminderSentAt', sent_ms);
  ELSIF next_try_ms IS NOT NULL THEN
    attempts := COALESCE((payload ->> 'reminderAttempts')::integer, 0) + 1;
    payload := payload || jsonb_build_object(
      'reminderAttempts', attempts,
      'reminderNextTryAt', next_try_ms
    );
  END IF;
  UPDATE alc.letters SET body = payload::text WHERE id = letter_id;
END;
$$;

REVOKE ALL ON FUNCTION alc.claim_due_reminders(bigint, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION alc.finish_due_reminder(text, bigint, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION alc.claim_due_reminders(bigint, integer) TO alc_app;
GRANT EXECUTE ON FUNCTION alc.finish_due_reminder(text, bigint, bigint) TO alc_app;
