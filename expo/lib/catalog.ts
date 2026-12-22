export type Kind = "jogo" | "serie" | "filme";

export const kindOptions: { label: string; value: Kind }[] = [
  { label: "Séries", value: "serie" },
  { label: "Filmes", value: "filme" },
  { label: "Jogos", value: "jogo" },
];

const kindLabels: Record<string, string> = { jogo: "Jogo", serie: "Série", filme: "Filme" };

/** A kind this version of the app does not know still gets a neutral label. */
export function kindLabel(kind: string): string {
  return kindLabels[kind] ?? "Título";
}

export const fonts = { semibold: "Sora_600SemiBold", bold: "Sora_700Bold", heavy: "Sora_800ExtraBold" } as const;
