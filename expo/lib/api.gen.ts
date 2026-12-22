// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface BlockUserInput {
  userId: string;
}
export interface BlockUserOutput {
  blocked: boolean;
}
export function blockUser(input: BlockUserInput): Promise<BlockUserOutput> {
  return api.post<BlockUserOutput>(`/api/public/blocks`, input);
}

export interface CreatePostInput {
  body: string;
  titleId?: string;
  spoiler?: boolean;
}
export interface CreatePostOutput {
  id: string;
  body: string;
  rating: number | null;
  spoiler: boolean;
  isReview: boolean;
  createdAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarHue: number;
  };
  title: {
    id: string;
    name: string;
    kind: string;
    year: number | null;
    genres: string[];
    hue: number;
    coverUrl: string | null;
  } | null;
  likes: number;
  liked: boolean;
  comments: number;
  mine: boolean;
}
export function createPost(input: CreatePostInput): Promise<CreatePostOutput> {
  return api.post<CreatePostOutput>(`/api/public/feed`, input);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
}

export interface DeletePostInput {
  id: string;
}
export interface DeletePostOutput {
  deleted: boolean;
}
export function deletePost(input: DeletePostInput): Promise<DeletePostOutput> {
  const { id, ...rest } = input;
  return api.delete<DeletePostOutput>(`/api/public/posts/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetLibraryEntryInput {
  titleId: string;
}
export interface GetLibraryEntryOutput {
  entry: {
    status: string | null;
    rating: number | null;
    favorite: boolean;
    updatedAt: string;
  } | null;
  statusOptions: string[];
}
export function getLibraryEntry(input: GetLibraryEntryInput): Promise<GetLibraryEntryOutput> {
  const { titleId, ...rest } = input;
  return api.get<GetLibraryEntryOutput>(`/api/public/library/${encodeURIComponent(String(titleId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetMeOutput {
  id: string;
  username: string;
  displayName: string;
  avatarHue: number;
  bio: string;
  genres: string[];
  counts: {
    library: number;
    posts: number;
    followers: number;
    following: number;
  };
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetTitleInput {
  id: string;
}
export interface GetTitleOutput {
  id: string;
  name: string;
  kind: string;
  year: number | null;
  genres: string[];
  hue: number;
  coverUrl: string | null;
  synopsis: string;
  info: string;
}
export function getTitle(input: GetTitleInput): Promise<GetTitleOutput> {
  const { id, ...rest } = input;
  return api.get<GetTitleOutput>(`/api/public/titles/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListBlockedUsersOutput {
  users: {
    id: string;
    username: string;
    displayName: string;
    avatarHue: number;
  }[];
}
export function listBlockedUsers(): Promise<ListBlockedUsersOutput> {
  return api.get<ListBlockedUsersOutput>(`/api/public/blocks`);
}

export interface ListFeedInput {
  scope: "todos" | "seguindo";
}
export interface ListFeedOutput {
  posts: {
    id: string;
    body: string;
    rating: number | null;
    spoiler: boolean;
    isReview: boolean;
    createdAt: string;
    author: {
      id: string;
      username: string;
      displayName: string;
      avatarHue: number;
    };
    title: {
      id: string;
      name: string;
      kind: string;
      year: number | null;
      genres: string[];
      hue: number;
      coverUrl: string | null;
    } | null;
    likes: number;
    liked: boolean;
    comments: number;
    mine: boolean;
  }[];
}
export function listFeed(input: ListFeedInput): Promise<ListFeedOutput> {
  return api.get<ListFeedOutput>(`/api/public/feed` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListLibraryOutput {
  items: {
    status: string | null;
    rating: number | null;
    favorite: boolean;
    updatedAt: string;
    title: {
      id: string;
      name: string;
      kind: string;
      year: number | null;
      genres: string[];
      hue: number;
      coverUrl: string | null;
    };
  }[];
}
export function listLibrary(): Promise<ListLibraryOutput> {
  return api.get<ListLibraryOutput>(`/api/public/library`);
}

export interface ListTitlesInput {
  kind: "jogo" | "serie" | "filme";
  q?: string;
}
export interface ListTitlesOutput {
  titles: {
    id: string;
    name: string;
    kind: string;
    year: number | null;
    genres: string[];
    hue: number;
    coverUrl: string | null;
  }[];
}
export function listTitles(input: ListTitlesInput): Promise<ListTitlesOutput> {
  return api.get<ListTitlesOutput>(`/api/public/titles` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RemoveLibraryEntryInput {
  titleId: string;
}
export interface RemoveLibraryEntryOutput {
  removed: boolean;
}
export function removeLibraryEntry(input: RemoveLibraryEntryInput): Promise<RemoveLibraryEntryOutput> {
  const { titleId, ...rest } = input;
  return api.delete<RemoveLibraryEntryOutput>(`/api/public/library/${encodeURIComponent(String(titleId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ReportPostInput {
  id: string;
  reason: string;
}
export interface ReportPostOutput {
  reported: boolean;
}
export function reportPost(input: ReportPostInput): Promise<ReportPostOutput> {
  const { id, ...rest } = input;
  return api.post<ReportPostOutput>(`/api/public/posts/${encodeURIComponent(String(id))}/report`, rest);
}

export interface SaveLibraryEntryInput {
  titleId: string;
  status?: string | null;
  rating?: number | null;
  favorite?: boolean;
}
export interface SaveLibraryEntryOutput {
  entry: {
    status: string | null;
    rating: number | null;
    favorite: boolean;
    updatedAt: string;
  } | null;
  statusOptions: string[];
}
export function saveLibraryEntry(input: SaveLibraryEntryInput): Promise<SaveLibraryEntryOutput> {
  const { titleId, ...rest } = input;
  return api.put<SaveLibraryEntryOutput>(`/api/public/library/${encodeURIComponent(String(titleId))}`, rest);
}

export interface SetPostLikeInput {
  id: string;
  liked: boolean;
}
export interface SetPostLikeOutput {
  liked: boolean;
  likes: number;
}
export function setPostLike(input: SetPostLikeInput): Promise<SetPostLikeOutput> {
  const { id, ...rest } = input;
  return api.put<SetPostLikeOutput>(`/api/public/posts/${encodeURIComponent(String(id))}/like`, rest);
}

export interface UnblockUserInput {
  userId: string;
}
export interface UnblockUserOutput {
  blocked: boolean;
}
export function unblockUser(input: UnblockUserInput): Promise<UnblockUserOutput> {
  const { userId, ...rest } = input;
  return api.delete<UnblockUserOutput>(`/api/public/blocks/${encodeURIComponent(String(userId))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface UpdateMeInput {
  displayName?: string;
  bio?: string;
}
export interface UpdateMeOutput {
  id: string;
  username: string;
  displayName: string;
  avatarHue: number;
  bio: string;
  genres: string[];
  counts: {
    library: number;
    posts: number;
    followers: number;
    following: number;
  };
}
export function updateMe(input: UpdateMeInput = {}): Promise<UpdateMeOutput> {
  return api.patch<UpdateMeOutput>(`/api/public/me`, input);
}
