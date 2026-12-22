CREATE INDEX user_blocks_blocked_id_idx ON public.user_blocks (blocked_id);
CREATE INDEX content_reports_reporter_id_idx ON public.content_reports (reporter_id);
CREATE INDEX content_reports_post_id_idx ON public.content_reports (post_id);
CREATE INDEX content_reports_reported_user_id_idx ON public.content_reports (reported_user_id);