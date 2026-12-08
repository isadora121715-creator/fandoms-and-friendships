REVOKE ALL ON public.episode_comments FROM anon;
REVOKE ALL ON public.episode_comments FROM authenticated;
GRANT SELECT, INSERT, DELETE ON public.episode_comments TO authenticated;
GRANT ALL ON public.episode_comments TO service_role;