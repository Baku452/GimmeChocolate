export type Consumption = { slices: number; cups: number };
export type Guest = {
  id: string;
  email: string;
  name: string;
  active: boolean;
  avatarId: string;
  sprite: number;
  joinedAt: number | null;
  contribution: string;
  consumption: Consumption | null;
};

export type RoomMember = {
  id: string;
  name: string;
  sprite: number;
  joinedAt: number;
  contribution: string;
};

export type Plan = {
  slicesPerPanettone: number;
  cupMl: number;
  milkPerCupMl: number;
  chocolatePerCupG: number;
  milkPackMl: number;
  chocolatePackG: number;
  milkPriceCents: number;
  chocolatePriceCents: number;
  panettonePriceCents: number;
  priceSource: string;
  priceDate: string;
};

export type EventDetails = {
  title: string;
  dateLabel: string;
  timeLabel: string;
  location: string;
  notes: string;
};

export type Event = EventDetails & { ownerUid: string; plan: Plan | null };

export const MAX_CONSUMPTION = 99;
export const MAX_CONTRIBUTION = 120;

export const REFERENCE_PRICES = {
  milk: "https://www.superdia.pe/products/leche-gloria-evaporada-entera-lata-390ml",
  chocolate: "https://www.tottus.com.pe/tottus-pe/articulo/117116432/chocolate-para-taza-soldelcusco-90-g",
  panettone: "https://www.tottus.com.pe/tottus-pe/lista/CATG56141/Navidad-Supermercado",
};

export const DEFAULT_PLAN: Plan = {
  slicesPerPanettone: 8,
  cupMl: 200,
  milkPerCupMl: 100,
  chocolatePerCupG: 15,
  milkPackMl: 390,
  chocolatePackG: 90,
  milkPriceCents: 400,
  chocolatePriceCents: 630,
  panettonePriceCents: 1190,
  priceSource: "Tottus y Super día",
  priceDate: "",
};

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function emailKey(email: string) {
  return normalizeEmail(email).replaceAll("%", "%25").replaceAll("/", "%2F");
}

export function validateInvitation(name: string, email: string) {
  const cleanName = name.trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length > 36) throw new Error("Ingresa un nombre de hasta 36 caracteres.");
  if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Ingresa un correo válido para la invitación.");
  }
  return { name: cleanName, email: cleanEmail, id: emailKey(cleanEmail) };
}

export function spriteFor(email: string) {
  let hash = 0;
  for (const letter of email) hash = (hash * 31 + letter.charCodeAt(0)) >>> 0;
  return hash % 4;
}

export function changeGuestAvatar(guest: Guest, sprite: number): Guest {
  if (!guest.active || guest.joinedAt === null) throw new Error("Primero entra a la sala.");
  if (sprite !== 0 && sprite !== 1) throw new Error("Elige un avatar disponible.");
  return { ...guest, sprite };
}

export function toRoomMember(guest: Guest): RoomMember | null {
  if (!guest.active || guest.joinedAt === null) return null;
  return {
    id: guest.avatarId,
    name: guest.name,
    sprite: guest.sprite,
    joinedAt: guest.joinedAt,
    contribution: guest.contribution,
  };
}

export function summarizeConsumption(guests: Guest[]) {
  let slices = 0;
  let cups = 0;
  let responses = 0;
  let pending = 0;
  for (const guest of guests) {
    if (!guest.active) continue;
    if (guest.consumption === null) {
      pending += 1;
      continue;
    }
    responses += 1;
    slices += guest.consumption.slices;
    cups += guest.consumption.cups;
  }
  return { slices, cups, responses, pending };
}

export function calculateShopping(usage: Consumption, plan: Plan) {
  const milkMl = usage.cups * plan.milkPerCupMl;
  const chocolateG = usage.cups * plan.chocolatePerCupG;
  const drinkMl = usage.cups * plan.cupMl;
  const items = {
    panettone: {
      packs: Math.ceil(usage.slices / plan.slicesPerPanettone),
      unitCents: plan.panettonePriceCents,
    },
    milk: { packs: Math.ceil(milkMl / plan.milkPackMl), unitCents: plan.milkPriceCents },
    chocolate: {
      packs: Math.ceil(chocolateG / plan.chocolatePackG),
      unitCents: plan.chocolatePriceCents,
    },
  };
  const totalCents = Object.values(items).reduce((total, item) => total + item.packs * item.unitCents, 0);
  return { items, milkMl, chocolateG, drinkMl, totalCents };
}

const numberFormat = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });
const priceFormat = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatNumber(value: number) {
  return numberFormat.format(value);
}

export function soles(cents: number) {
  return "S/ " + priceFormat.format(cents / 100);
}

export function parsePrice(input: string) {
  const normalized = input.trim().replace(",", ".");
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}

export function errorMessage(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  switch (code) {
    case "auth/network-request-failed":
    case "unavailable":
      return "Revisa tu conexión e inténtalo de nuevo.";
    case "auth/weak-password":
      return "Usa una contraseña de al menos 6 caracteres.";
    case "auth/invalid-email":
      return "Revisa el formato de tu correo.";
    case "auth/email-already-in-use":
      return "Ya hay una cuenta para ese correo. Inicia sesión o recupera tu contraseña.";
    case "auth/too-many-requests":
      return "Hubo demasiados intentos. Espera unos minutos.";
    case "auth/invalid-credential":
    case "auth/user-not-found":
    case "auth/wrong-password":
      return "El correo o la contraseña no coinciden.";
    case "permission-denied":
      return "Tu cuenta no tiene acceso a esta acción.";
    case "resource-exhausted":
      return "Se alcanzó la cuota temporal del servicio. Intenta más tarde.";
    default:
      return code ? "No pudimos completar la acción. Inténtalo de nuevo." :
        error instanceof Error ? error.message : "No pudimos completar la acción. Inténtalo de nuevo.";
  }
}
