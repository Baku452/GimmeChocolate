import {
  DEFAULT_PLAN, emailKey, type Event, type Guest,
} from "./domain";
import { formatContribution } from "./contributions";

export const DEMO_OWNER = "valeria@example.test";
export const DEMO_KEY = "gimmechocolate.demo.v1";

type DemoData = { event: Event; guests: Guest[]; actorId: string };

function demoGuest(
  name: string, email: string, sprite: number, contribution: string,
  joinedAt: number | null, consumption: Guest["consumption"],
): Guest {
  return {
    id: emailKey(email), email, name, sprite, contribution, joinedAt, consumption,
    active: true, avatarId: "avatar-demo-" + email.split("@")[0],
  };
}

export function createDemo(): DemoData {
  return {
    actorId: emailKey(DEMO_OWNER),
    event: {
      ownerUid: DEMO_OWNER,
      title: "Sala de Navidad",
      dateLabel: "Jueves 24 de diciembre",
      timeLabel: "8:00 p. m.",
      location: "Casa de la abuela",
      notes: "Escríbenos en el grupo familiar si necesitas la dirección.",
      plan: { ...DEFAULT_PLAN },
    },
    guests: [
      demoGuest("Ana", "ana@example.test", 0, formatContribution({ panettone: 1 }), 1, { slices: 3, cups: 2 }),
      demoGuest("Luis", "luis@example.test", 1, formatContribution({ chocolate: 2 }), 2, { slices: 2, cups: 3 }),
      demoGuest("Carla", "carla@example.test", 2, formatContribution({ milkCarton: 1 }), 3, { slices: 3, cups: 2 }),
      demoGuest("Valeria", DEMO_OWNER, 3, "", 4, { slices: 4, cups: 3 }),
      demoGuest("Diego", "diego@example.test", 0, "", null, null),
    ],
  };
}

export type { DemoData };
