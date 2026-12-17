import assert from "node:assert/strict";
import test from "node:test";
import { formatContribution, MAX_ITEM_QUANTITY, readContribution } from "../src/contributions";
import { createDemo } from "../src/demo";
import {
  calculateShopping, DEFAULT_PLAN, emailKey, MAX_CONTRIBUTION, parsePrice, summarizeConsumption, toRoomMember,
} from "../src/domain";

test("recupera las cantidades guardadas y conserva compatibilidad con los aportes anteriores", () => {
  const quantities = { panettone: MAX_ITEM_QUANTITY, chocolate: MAX_ITEM_QUANTITY, milkCan: MAX_ITEM_QUANTITY, milkCarton: MAX_ITEM_QUANTITY };
  const saved = formatContribution(quantities);
  assert.ok(saved.length <= MAX_CONTRIBUTION);
  assert.deepEqual(readContribution(saved), quantities);
  assert.deepEqual(readContribution(formatContribution({ milkCan: 0 })), {});
  assert.equal(readContribution("Llevo panetón"), null);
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
    milk: { packs: 3, unitCents: 590 },
    chocolate: { packs: 2, unitCents: 630 },
  });
  assert.equal(purchase.totalCents, 7790);
  assert.equal(purchase.drinkMl, 2000);
  assert.equal(calculateShopping({ slices: 0, cups: 0 }, DEFAULT_PLAN).totalCents, 0);
  assert.equal(parsePrice("6,30"), 630);
  assert.equal(parsePrice("6.30"), 630);
  assert.equal(parsePrice("-1"), null);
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
