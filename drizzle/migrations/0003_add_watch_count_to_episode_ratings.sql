ALTER TABLE public.episode_ratings
  ADD COLUMN watch_count integer NOT NULL DEFAULT 0
    CHECK (watch_count >= 0 AND watch_count <= 999);
