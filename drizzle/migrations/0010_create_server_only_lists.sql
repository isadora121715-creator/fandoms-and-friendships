CREATE TABLE public.lists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX lists_user_id_updated_at_idx ON public.lists (user_id, updated_at);

CREATE TABLE public.list_items (
  list_id uuid NOT NULL REFERENCES public.lists(id) ON DELETE CASCADE,
  title_id text NOT NULL REFERENCES public.titles(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (list_id, title_id)
);

ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.list_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.lists FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.list_items FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.lists TO service_role;
GRANT ALL ON public.list_items TO service_role;