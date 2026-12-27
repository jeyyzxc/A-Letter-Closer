-- Lightweight database guardrail bounding serialized letter JSON size and field lengths
-- consistent with shared/model.mjs limits (4,000-char body, 300-char P.S., 80/100-char metadata).
ALTER TABLE alc.letters
  DROP CONSTRAINT IF EXISTS letters_body_size_check,
  ADD CONSTRAINT letters_body_size_check
    CHECK (octet_length(body) <= 49152);
