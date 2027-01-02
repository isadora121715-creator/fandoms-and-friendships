<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

- Group and list tables (`groups`, `group_members`, `group_messages`, `lists`, `list_items`) are server-only: keep RLS enabled, no client-role policies or grants, and verify membership or ownership (and list visibility) in server handlers before privileged access; this prevents direct browser access to private conversations and private lists.
- The phone app lives in `expo/` and reaches data only through operations declared under `src/routes/api/public/` and called via the generated `expo/lib/api.gen.ts`; installed builds depend on those schemas, so change them additively.
- Club tables (`club_*`, docs/banco/9-clubes.sql) belong to `groups` and are server-only as well: every function in `src/lib/clubs.functions.ts` goes through `openGroup`, which requires membership, and checks that the row belongs to that group. Their people columns point at `auth.users`, not `profiles`, so PostgREST keeps a single path between the group tables and `profiles`.
- Diary tables (`diaries`, `diary_chapters`, `diary_followers`, docs/banco/10-diarios.sql) are server-only: private diaries only go to their owner, `notes` never goes to anyone else, and captures are stored as paths in the closed bucket (`src/lib/diary-db.ts`), handed out only as links that expire. `diary_followers` points at `auth.users` so PostgREST keeps a single path to `profiles`.
- Safety tables (`privacy_settings`, `moderators`, `conversations`, `direct_messages`, `birth_dates`, `dating_profiles`, `dating_choices`), the tier list tables (`tier_lists`, `tier_list_comments`), `profile_styles`, the Arcade tables (`arcade_rounds`, `arcade_duels`; rounds hold the answers, send them only through `viewRound`) the competition tables (`list_votes`, `competition_settings`, `competition_periods`, `competition_champions`, `event_medals`, `personal_goals`; goals only ever go to their owner, and anything shown to the whole site also leaves out `outOfPublic` from `src/lib/competition-db.ts`) and the activity feed tables (`activities`, `activity_likes`, `activity_saves`, `activity_comments`, `activity_settings`) are server-only too. Any server function that returns one person's content to another must filter it with `blockedWith` or `hiddenFrom` from `src/lib/people-db.ts`, because the service role bypasses the RLS rules that hide blocked and restricted profiles. Activities must go through `visibleActivity` in `src/lib/activity.ts`: episode ratings are private unless the owner turned them on. Birth dates never leave the server (only the age, inside the 18+ area) and are self-declared: do not call them verified.
- `notifications` (docs/banco/11-notificacoes-e-catalogo.sql) is server-only and filled by the `*_notify` triggers: each person reads only their own, through `src/lib/notifications.functions.ts`, without whoever blocked or was blocked. `titles.external_id` (`wikidata:Q...`) is unique: anything that adds titles must go through `findSame` in `src/lib/same-title.ts` first. To join two entries, run `select private.merge_titles('old', 'kept')` and add the pair to `MERGED` in that file.
- Books (docs/banco/12-livros.sql): the work is a `titles` row of kind `livro` (ids end in `-livro`, `info` holds the authors) plus a `books` row; printings are `book_editions`. Both are readable by signed-in users and written only by `src/lib/books.functions.ts`, which re-reads Open Library (or Google Books, with the optional `GOOGLE_BOOKS_API_KEY` secret) instead of trusting the browser and looks for the same work by key, ISBN and name + author before adding. `book_reading` and `book_finishes` are server-only and only ever go to their owner; their dates follow the library status through the `library_books` and `reading_finish` triggers. Lookups on Wikipedia/TVMaze and competitions use `ScreenKind`, which leaves books out.
