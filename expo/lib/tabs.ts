import type { AndroidSymbol, SFSymbol } from "expo-symbols";

export type AppTab = {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
};

/** The app's sections, in bar order. Both tab layouts map over this list. */
export const tabs: AppTab[] = [
  {
    name: "index",
    title: "Catálogo",
    sf: { default: "square.grid.2x2", selected: "square.grid.2x2.fill" },
    md: "grid_view",
    web: "grid_view",
  },
  {
    name: "feed",
    title: "Feed",
    sf: { default: "bubble.left.and.bubble.right", selected: "bubble.left.and.bubble.right.fill" },
    md: "forum",
    web: "forum",
  },
  {
    name: "biblioteca",
    title: "Biblioteca",
    sf: { default: "books.vertical", selected: "books.vertical.fill" },
    md: "bookmarks",
    web: "bookmarks",
  },
  {
    name: "perfil",
    title: "Perfil",
    sf: { default: "person", selected: "person.fill" },
    md: "person",
    web: "person",
  },
];

// The marquee yellow of lib/theme.ts, and a dark tint of it for Android's selected-tab pill.
export const accent = "#f4ce2a";
export const accentTint = "#3a3310";
