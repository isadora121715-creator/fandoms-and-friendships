DROP POLICY IF EXISTS "episode comments readable" ON public.episode_comments;

CREATE POLICY "episode comments readable"
ON public.episode_comments
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);