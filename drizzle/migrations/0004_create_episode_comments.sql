CREATE TABLE public.episode_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title_id text not null references public.titles(id) on delete cascade,
  season int not null check (season > 0),
  episode int not null check (episode > 0),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

CREATE INDEX episode_comments_title_season_episode_idx
  ON public.episode_comments (title_id, season, episode);

GRANT SELECT, INSERT, DELETE ON public.episode_comments TO authenticated;
GRANT ALL ON public.episode_comments TO service_role;

ALTER TABLE public.episode_comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "episode comments readable"
  ON public.episode_comments
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "episode comments insert own"
  ON public.episode_comments
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "episode comments delete own"
  ON public.episode_comments
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);