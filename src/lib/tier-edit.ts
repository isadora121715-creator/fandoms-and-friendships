import { topSize, type TierFormat, type TierItem, type TierRow } from "./tier.functions";

/** Pure list operations behind the tier list editor. */
export const TIER_LABELS = ["S", "A", "B", "C", "D"];

export const emptyRows = (format: TierFormat): TierRow[] =>
  topSize(format) ? [{ label: "", items: [] }] : TIER_LABELS.map((label) => ({ label, items: [] }));

export const allItems = (rows: TierRow[]) => rows.flatMap((r) => r.items);

export const removeItem = (rows: TierRow[], id: string): TierRow[] =>
  rows.map((r) => ({ ...r, items: r.items.filter((i) => i.id !== id) }));

/** Puts an item in a row (at `index`, or at the end), taking it out of where it was. */
export function placeItem(
  rows: TierRow[],
  item: TierItem,
  row: number,
  index = Infinity,
  max: number | null = null,
): TierRow[] {
  const without = removeItem(rows, item.id);
  if (max !== null && allItems(without).length >= max) return rows;
  return without.map((r, i) => {
    if (i !== row) return r;
    const at = Math.min(index, r.items.length);
    return { ...r, items: [...r.items.slice(0, at), item, ...r.items.slice(at)] };
  });
}

/** Moves an item one place earlier (-1) or later (1) inside its row. */
export function nudgeItem(rows: TierRow[], id: string, by: -1 | 1): TierRow[] {
  const row = rows.findIndex((r) => r.items.some((i) => i.id === id));
  if (row < 0) return rows;
  const from = rows[row]!.items.findIndex((i) => i.id === id);
  const to = from + by;
  if (to < 0 || to >= rows[row]!.items.length) return rows;
  return placeItem(rows, rows[row]!.items[from]!, row, to);
}

/** Changes the format keeping the order; what doesn't fit goes back to the options. */
export function convertRows(rows: TierRow[], format: TierFormat): TierRow[] {
  const items = allItems(rows);
  const max = topSize(format);
  if (max) return [{ label: "", items: items.slice(0, max) }];
  if (rows.length > 1) return rows;
  return emptyRows(format).map((r, i) => (i === 0 ? { ...r, items } : r));
}
