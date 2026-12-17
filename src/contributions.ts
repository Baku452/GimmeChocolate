export const CONTRIBUTION_ITEMS = [
  { id: "panettone", label: "Panetón Buon Natale (800 g)" },
  { id: "chocolate", label: "Barra de chocolate para taza" },
  { id: "milkCan", label: "Tarro de leche" },
  { id: "milkCarton", label: "Caja de leche" },
] as const;

type ContributionItem = typeof CONTRIBUTION_ITEMS[number]["id"];
export type ContributionQuantities = Partial<Record<ContributionItem, number>>;
export const MAX_ITEM_QUANTITY = 99;

export function formatContribution(quantities: ContributionQuantities) {
  return CONTRIBUTION_ITEMS.flatMap(({ id, label }) => {
    const quantity = quantities[id] ?? 0;
    return quantity > 0 ? [`${quantity} × ${label}`] : [];
  }).join(" · ");
}

export function readContribution(saved: string): ContributionQuantities | null {
  const quantities: ContributionQuantities = {};
  for (const { id, label } of CONTRIBUTION_ITEMS) {
    const entry = saved.split(" · ").find((part) => part.endsWith(` × ${label}`));
    if (entry) {
      const quantity = Number(entry.split(" × ")[0]);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) return null;
      quantities[id] = quantity;
    }
  }
  return formatContribution(quantities) === saved ? quantities : null;
}
