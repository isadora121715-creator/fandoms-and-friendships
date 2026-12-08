CREATE TABLE public.groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  hue int NOT NULL DEFAULT 270,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE public.groups FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.groups TO service_role;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.group_members (
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  added_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
REVOKE ALL ON TABLE public.group_members FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.group_members TO service_role;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.group_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  title_id text REFERENCES public.titles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE public.group_messages FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.group_messages TO service_role;
ALTER TABLE public.group_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX group_messages_group_id_created_at_idx ON public.group_messages (group_id, created_at);
