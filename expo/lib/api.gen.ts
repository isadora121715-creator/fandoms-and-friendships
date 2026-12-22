// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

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
