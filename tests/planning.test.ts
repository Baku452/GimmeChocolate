import assert from "node:assert/strict";
import test from "node:test";
import { countChocolateBars, displayContribution, formatContribution, MAX_ITEM_QUANTITY, readContribution } from "../src/contributions";
import { createDemo } from "../src/demo";
import {
  calculateShopping, changeGuestAvatar, DEFAULT_PLAN, emailKey, MAX_CONTRIBUTION, parsePrice, summarizeConsumption, toRoomMember,
} from "../src/domain";

test("cambiar el avatar en la demo conserva la ficha y el lugar en la sala", () => {
  const { guests } = createDemo();
  const guest = guests.find((candidate) => candidate.sprite === 2)!;
  const original = toRoomMember(guest);
  for (const sprite of [0, 1]) {
    const updated = changeGuestAvatar(guest, sprite);
    assert.deepEqual(updated, { ...guest, sprite });
    assert.deepEqual(toRoomMember(updated), { ...original, sprite });
  }
  assert.throws(() => changeGuestAvatar(guest, 3));
  assert.throws(() => changeGuestAvatar({ ...guest, active: false }, 1));
  assert.throws(() => changeGuestAvatar({ ...guest, joinedAt: null }, 1));
});

test("recupera las cantidades guardadas y conserva compatibilidad con los aportes anteriores", () => {
  const quantities = { panettone: MAX_ITEM_QUANTITY, chocolate: MAX_ITEM_QUANTITY, milkCan: MAX_ITEM_QUANTITY, milkCarton: MAX_ITEM_QUANTITY };
  const saved = formatContribution(quantities);
  assert.ok(saved.length <= MAX_CONTRIBUTION);
  assert.deepEqual(readContribution(saved), { quantities, companion: "" });
  assert.deepEqual(readContribution(formatContribution({ milkCan: 0 })), { quantities: {}, companion: "" });
  const legacy = "1 × Panetón Buon Natale (800 g) · 2 × Tarro de leche";
  assert.equal(displayContribution(legacy), "1 × Panetón · 2 × Tarro de leche");
  assert.deepEqual(readContribution(legacy), { quantities: { panettone: 1, milkCan: 2 }, companion: "" });
  assert.equal(readContribution("Llevo panetón"), null);
});

test("guarda un panetón compartido junto a otros aportes y permite quitarlo", () => {
  const quantities = { chocolate: 2 };
  const draft = formatContribution(quantities, " Ana · María ");
  assert.equal(draft, "2 × Barra de chocolate para taza · Llevaré 1 panetón con Ana · María");
  assert.deepEqual(readContribution(draft), { quantities, companion: "Ana · María" });
  assert.equal(formatContribution({}, "Ana"), "Llevaré 1 panetón con Ana");
  assert.equal(formatContribution({}, " "), "");
});

test("separa el cero explícito de una respuesta pendiente y excluye accesos retirados", () => {
  const base = createDemo().guests;
  const roster = base.map((guest) => {
    if (guest.name === "Diego") return { ...guest, consumption: { slices: 0, cups: 0 } };
    if (guest.name === "Ana") return { ...guest, active: false };
    return guest;
  });
  assert.deepEqual(summarizeConsumption(base), { slices: 12, cups: 10, responses: 4, pending: 1 });
  assert.deepEqual(summarizeConsumption(roster), { slices: 9, cups: 8, responses: 4, pending: 0 });
});

test("redondea los envases enteros y calcula el presupuesto con céntimos", () => {
  const purchase = calculateShopping({ slices: 28, cups: 10 }, DEFAULT_PLAN);
  assert.deepEqual(purchase.items, {
    panettone: { packs: 4, unitCents: 1190 },
    milk: { packs: 3, unitCents: 400 },
    chocolate: { packs: 2, unitCents: 630 },
  });
  assert.equal(purchase.totalCents, 7220);
  assert.equal(purchase.drinkMl, 2000);
  assert.equal(calculateShopping({ slices: 0, cups: 0 }, DEFAULT_PLAN).totalCents, 0);
  assert.equal(parsePrice("6,30"), 630);
  assert.equal(parsePrice("6.30"), 630);
  assert.equal(parsePrice("-1"), null);
});

test("12 tazas usan un solo chocolate y se suman las barras ofrecidas una sola vez", () => {
  const usage = { slices: 0, cups: 12 };
  const shopping = calculateShopping(usage, DEFAULT_PLAN);
  assert.equal(shopping.milkMl, 1200);
  assert.equal(shopping.chocolateG, 180);
  assert.equal(shopping.items.chocolate.packs, 2);
  const contributions = [
    formatContribution({ chocolate: 1, panettone: 2 }),
    formatContribution({ chocolate: 1 }, "Ana"),
    "1 × Panetón Buon Natale (800 g)",
    "",
  ];
  assert.equal(countChocolateBars(contributions.map((contribution) => ({ contribution }))), 2);
  const custom = calculateShopping(usage, { ...DEFAULT_PLAN, chocolatePackG: 80, milkPerCupMl: 200 });
  assert.equal(custom.items.chocolate.packs, 3);
  assert.equal(custom.milkMl, 2400);
});

test("la sala proyecta el aporte y conserva privada la estimación de consumo", () => {
  const entry = createDemo().guests[0]!;
  assert.deepEqual(toRoomMember(entry), {
    id: entry.avatarId, name: entry.name, sprite: entry.sprite,
    joinedAt: entry.joinedAt, contribution: entry.contribution,
  });
  assert.equal(toRoomMember({ ...entry, active: false }), null);
  assert.equal(toRoomMember({ ...entry, joinedAt: null }), null);
  assert.equal(emailKey(" A/B%2F@example.test "), "a%2Fb%252f@example.test");
});
