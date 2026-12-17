export const CONTRIBUTION_ITEMS = [
  { id: "panettone", label: "Panetón" },
  { id: "chocolate", label: "Barra de chocolate para taza" },
  { id: "milkCan", label: "Tarro de leche" },
  { id: "milkCarton", label: "Caja de leche" },
] as const;

type ContributionItem = typeof CONTRIBUTION_ITEMS[number]["id"];
export type ContributionQuantities = Partial<Record<ContributionItem, number>>;
export const MAX_ITEM_QUANTITY = 99;

export const NO_CONTRIBUTION = "Sin aporte seleccionado";

const separator = " · ";
const sharedPrefix = "Llevaré 1 panetón con ";

export function displayContribution(saved: string) {
  return saved.replace(/^(\d+ × )Panetón Buon Natale \(800 g\)(?= · |$)/, "$1Panetón");
}

export function formatContribution(quantities: ContributionQuantities, companion = "") {
  const items = CONTRIBUTION_ITEMS.flatMap(({ id, label }) => {
    const quantity = quantities[id] ?? 0;
    return quantity > 0 ? [`${quantity} × ${label}`] : [];
  });
  const name = companion.trim();
  if (name) items.push(sharedPrefix + name);
  return items.join(separator);
}

export function readContribution(saved: string) {
  const normalized = displayContribution(saved);
  const entries = normalized.split(separator);
  const sharedIndex = entries.findIndex((entry) => entry.startsWith(sharedPrefix));
  const companion = sharedIndex < 0 ? "" : entries.splice(sharedIndex).join(separator).slice(sharedPrefix.length);
  const quantities: ContributionQuantities = {};
  for (const { id, label } of CONTRIBUTION_ITEMS) {
    const entry = entries.find((part) => part.endsWith(` × ${label}`));
    if (entry) {
      const quantity = Number(entry.split(" × ")[0]);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) return null;
      quantities[id] = quantity;
    }
  }
  return formatContribution(quantities, companion) === normalized ? { quantities, companion } : null;
}

export function countChocolateBars(members: readonly { contribution: string }[]) {
  return members.reduce((total, member) => {
    const saved = readContribution(member.contribution);
    return total + (saved?.quantities.chocolate ?? 0);
  }, 0);
}
