CREATE TABLE public.user_blocks (
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_blocks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
CREATE POLICY "blocks read own" ON public.user_blocks FOR SELECT TO authenticated USING ((select auth.uid()) = blocker_id);
CREATE POLICY "blocks insert own" ON public.user_blocks FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = blocker_id);
CREATE POLICY "blocks delete own" ON public.user_blocks FOR DELETE TO authenticated USING ((select auth.uid()) = blocker_id);

CREATE TABLE public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NULL REFERENCES public.posts(id) ON DELETE SET NULL,
  reported_user_id uuid NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX content_reports_created_at_idx ON public.content_reports (created_at DESC);
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.content_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.content_reports TO authenticated;
GRANT ALL ON public.content_reports TO service_role;
CREATE POLICY "reports read own" ON public.content_reports FOR SELECT TO authenticated USING ((select auth.uid()) = reporter_id);
CREATE POLICY "reports insert own" ON public.content_reports FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = reporter_id);