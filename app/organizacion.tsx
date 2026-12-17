import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, Pressable, Share, StyleSheet, View, useWindowDimensions } from "react-native";
import {
  calculateShopping, DEFAULT_PLAN, formatNumber, parsePrice, REFERENCE_PRICES, soles, summarizeConsumption,
  type EventDetails, type Guest, type Plan,
} from "../src/domain";
import { Coverage, Metric } from "../src/planning";
import { Page } from "../src/shell";
import { useApp } from "../src/state";
import {
  Avatar, Badge, Busy, Button, colors, Dialog, Feedback, Field, fonts, PageTitle, PixelIcon, Type, ui, useSubmission,
} from "../src/ui";

const installUrl = process.env.EXPO_PUBLIC_INSTALL_URL?.trim() ?? "";

export default function OrganizationScreen() {
  const app = useApp();
  const router = useRouter();
  const params = useLocalSearchParams<{ invitar?: string }>();
  const { width } = useWindowDimensions();
  const compact = width < 720;
  const [dialog, setDialog] = useState<"invite" | "plan" | "event" | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    if (params.invitar === "1" && app.isOrganizer) {
      setDialog("invite");
      router.setParams({ invitar: undefined });
    }
  }, [params.invitar, app.isOrganizer, router]);

  if (!app.isOrganizer || !app.event) return <Page>
    <PageTitle title="Organización" compact={compact} />
    <View style={ui.panel}>
      <Type>El plan de compras está disponible para quien organiza la reunión.</Type>
      <Button title="Volver a la sala" onPress={() => router.navigate("/")} />
    </View>
  </Page>;
  const { event, roster } = app;
  const totals = summarizeConsumption(roster);
  const plan = event.plan;
  const shopping = plan && calculateShopping(totals, plan);
  const guest = roster.find((entry) => entry.id === selected);

  return <Page>
    <PageTitle title="Organización" compact={compact} subtitle="Plan de compras e invitados de la reunión."
      action={<Button title="Invitar" icon="plus" onPress={() => setDialog("invite")} />} />
    <View style={[styles.columns, width >= 985 && styles.columnsWide]}>
      <View style={[ui.panel, styles.planning]}>
        <View style={styles.sectionHeader}>
          <Type tone="section">Plan de compras</Type>
          <Button title="Editar precios y receta" variant="secondary" icon="edit" onPress={() => setDialog("plan")} />
        </View>
        {app.connectionIssue && <Badge warm>Datos desactualizados</Badge>}
        {!app.rosterReady ? <Busy label="Cargando respuestas…" /> : <>
          <View style={[styles.stats, compact && { flexDirection: "column" }]}>
            <Metric icon="bread" label="Panetón" value={totals.slices + " pedazos"} warm />
            <Metric icon="cup" label="Chocolate caliente" value={totals.cups + " tazas"}
              detail={shopping ? formatNumber(shopping.drinkMl / 1000) + " litros" : undefined} />
          </View>
          <Coverage responses={totals.responses} pending={totals.pending} />
          {plan && shopping ? <>
            <View style={ui.divider} />
            <Purchase label="Panetón" unit={plan.slicesPerPanettone + " pedazos por panetón"}
              packs={shopping.items.panettone.packs} unitCents={plan.panettonePriceCents} />
            <Purchase label="Leche" unit={shopping.milkMl + " ml requeridos · " + plan.milkPackMl + " ml por envase"}
              packs={shopping.items.milk.packs} unitCents={plan.milkPriceCents} />
            <Purchase label="Chocolate para taza" unit={shopping.chocolateG + " g requeridos · " + plan.chocolatePackG + " g por tableta"}
              packs={shopping.items.chocolate.packs} unitCents={plan.chocolatePriceCents} />
            <View style={styles.total}>
              <View style={{ flexShrink: 1 }}>
                <Type tone="card" color={colors.white}>Presupuesto {totals.pending > 0 ? "parcial" : "estimado"}</Type>
                <Type tone="small" color="#D9E3CD">{plan.priceSource || "Precio ingresado"}{plan.priceDate ? " · " + plan.priceDate : ""}</Type>
              </View>
              <Type tone="section" color={colors.white}>{soles(shopping.totalCents)}</Type>
            </View>
          </> : <Type tone="small" color={colors.muted}>Agrega la receta, los tamaños de envase y los precios para estimar la compra.</Type>}
        </>}
      </View>
      <View style={[ui.panel, styles.guests]}>
        <View style={styles.sectionHeader}>
          <Type tone="section">Invitados</Type>
          <Button title="Editar reunión" variant="secondary" icon="calendar" onPress={() => setDialog("event")} />
        </View>
        {!app.rosterReady ? <Busy /> : roster.length === 0 ? <Type color={colors.muted}>Todavía no hay invitaciones.</Type> :
          [...roster].sort((a, b) => Number(b.active) - Number(a.active) || a.name.localeCompare(b.name, "es")).map((entry) =>
            <Pressable key={entry.id} accessibilityRole="button" accessibilityLabel={"Ver invitación de " + entry.name}
              onPress={() => setSelected(entry.id)} style={({ pressed }) => [styles.guestRow, pressed && { backgroundColor: colors.biscuit }]}>
              <Avatar sprite={entry.sprite} size={38} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Type tone="card" numberOfLines={1}>{entry.name}</Type>
                <Type tone="small" color={colors.muted} numberOfLines={1}>
                  {!entry.active ? "Acceso retirado" : entry.consumption ?
                    entry.consumption.slices + " pedazos · " + entry.consumption.cups + " tazas" : "Consumo pendiente"}
                </Type>
              </View>
              <PixelIcon name="arrow" size={14} />
            </Pressable>,
          )}
      </View>
    </View>
    {dialog === "invite" && <InviteDialog close={() => setDialog(null)} />}
    {dialog === "plan" && <PlanDialog initial={event.plan} close={() => setDialog(null)} />}
    {dialog === "event" && <EventDialog initial={event} close={() => setDialog(null)} />}
    {guest && <GuestDialog guest={guest} close={() => setSelected(null)} />}
  </Page>;
}

function Purchase({ label, unit, packs, unitCents }: {
  label: string; unit: string; packs: number; unitCents: number;
}) {
  return <View style={styles.purchase}>
    <View style={{ flex: 1, gap: 2 }}>
      <Type tone="card">{label}</Type>
      <Type tone="small" color={colors.muted}>{unit}</Type>
    </View>
    <View style={{ alignItems: "flex-end" }}>
      <Type tone="card">{soles(packs * unitCents)}</Type>
      <Type tone="small" color={colors.muted}>{packs} × {soles(unitCents)}</Type>
    </View>
  </View>;
}

function InviteDialog({ close }: { close: () => void }) {
  const app = useApp();
  const form = useSubmission();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  return <Dialog title="Invitar a la reunión" subtitle={app.mode === "demo" ?
    "Luego podrás entrar como invitado desde Mi perfil." : "El invitado usará este correo para acceder a la sala."} onClose={close}>
    <Field label="Nombre visible" placeholder="Por ejemplo, Lucía" value={name} onChangeText={setName} maxLength={36} />
    <Field label="Correo electrónico" placeholder="nombre@correo.com" value={email} onChangeText={setEmail}
      autoCapitalize="none" keyboardType="email-address" autoComplete="email" maxLength={254} />
    <Feedback message={form.message} />
    <Button title={form.busy ? "Guardando…" : "Agregar invitación"} icon="plus"
      disabled={form.busy || !name.trim() || !email.trim() || app.connectionIssue}
      onPress={() => void (async () => { if (await form.run(() => app.actions.invite(name, email))) close(); })()} />
  </Dialog>;
}

function GuestDialog({ guest, close }: { guest: Guest; close: () => void }) {
  const app = useApp();
  const change = useSubmission();
  const [confirm, setConfirm] = useState(false);
  const canChange = guest.email !== app.email && !app.connectionIssue;

  async function shareInvitation() {
    if (app.mode === "demo") return;
    const message = "¡Hola, " + guest.name + "! Te invité a la reunión de Navidad. Entra a GimmeChocolate con el correo "
      + guest.email + "." + (installUrl ? " Descarga la app aquí: " + installUrl : "");
    await change.run(async () => {
      if (Platform.OS === "web") {
        if (navigator.share) await navigator.share({ title: "Invitación de GimmeChocolate", text: message });
        else if (navigator.clipboard) await navigator.clipboard.writeText(message);
        else await Linking.openURL("https://wa.me/?text=" + encodeURIComponent(message));
      } else {
        await Share.share({ message });
      }
    }, "Invitación lista para compartir.");
  }

  return <Dialog title={guest.name} subtitle={guest.email} onClose={close}>
    <View style={{ alignItems: "center" }}><Avatar sprite={guest.sprite} size={82} /></View>
    <Badge warm={!guest.active}>{guest.active ? "Acceso activo" : "Acceso retirado"}</Badge>
    <Type tone="small" color={colors.muted}>{guest.contribution || "Aporte por definir"}</Type>
    <Type tone="small" color={colors.muted}>{guest.consumption
      ? guest.consumption.slices + " pedazos de panetón · " + guest.consumption.cups + " tazas"
      : "Consumo pendiente"}</Type>
    {guest.active && app.mode === "cloud" &&
      <Button title="Compartir invitación" icon="arrow" variant="secondary" onPress={() => void shareInvitation()} disabled={change.busy} />}
    {canChange && !confirm && <Button title={guest.active ? "Retirar acceso" : "Restaurar acceso"}
      variant={guest.active ? "danger" : "secondary"} disabled={change.busy}
      onPress={() => guest.active ? setConfirm(true) : void change.run(() => app.actions.setAccess(guest.id, true), "Acceso restaurado.")} />}
    {confirm && <View style={{ gap: 9 }}>
      <Type tone="small">El avatar y el consumo de esta persona saldrán de la planificación.</Type>
      <Button title="Confirmar retiro" variant="danger" disabled={change.busy || app.connectionIssue}
        onPress={() => void (async () => {
          if (await change.run(() => app.actions.setAccess(guest.id, false), "Acceso retirado.")) setConfirm(false);
        })()} />
      <Button title="Cancelar" variant="quiet" onPress={() => setConfirm(false)} />
    </View>}
    <Feedback message={change.message} success={change.success} />
  </Dialog>;
}

function EventDialog({ initial, close }: { initial: EventDetails; close: () => void }) {
  const app = useApp();
  const form = useSubmission();
  const [draft, setDraft] = useState<EventDetails>({
    title: initial.title, dateLabel: initial.dateLabel, timeLabel: initial.timeLabel,
    location: initial.location, notes: initial.notes,
  });
  const fields = [
    ["title", "Nombre de la sala", 45], ["dateLabel", "Fecha", 60], ["timeLabel", "Hora", 40],
    ["location", "Lugar", 160], ["notes", "Indicaciones", 260],
  ] as const;
  return <Dialog title="Editar reunión" onClose={close}>
    {fields.map(([key, label, limit]) => <Field key={key} label={label} maxLength={limit}
      value={draft[key]} multiline={key === "notes"} onChangeText={(value) => setDraft({ ...draft, [key]: value })} />)}
    <Feedback message={form.message} />
    <Button title={form.busy ? "Guardando…" : "Guardar reunión"} icon="check"
      disabled={form.busy || !draft.title.trim() || app.connectionIssue}
      onPress={() => void (async () => {
        if (await form.run(() => app.actions.saveEvent({ ...draft, title: draft.title.trim() }))) close();
      })()} />
  </Dialog>;
}

const quantities = [
  ["slicesPerPanettone", "Pedazos por panetón"],
  ["cupMl", "Mililitros por taza"],
  ["milkPerCupMl", "Mililitros de leche por taza"],
  ["chocolatePerCupG", "Gramos de chocolate por taza"],
  ["milkPackMl", "Mililitros por envase de leche"],
  ["chocolatePackG", "Gramos por tableta"],
] as const;
const prices = [
  ["panettonePriceCents", "Precio por panetón (S/)"],
  ["milkPriceCents", "Precio por envase de leche (S/)"],
  ["chocolatePriceCents", "Precio por tableta (S/)"],
] as const;
type Draft = Record<keyof Plan, string>;

function makeDraft(plan: Plan): Draft {
  return {
    ...Object.fromEntries(quantities.map(([key]) => [key, String(plan[key])])),
    ...Object.fromEntries(prices.map(([key]) => [key, (plan[key] / 100).toFixed(2)])),
    priceSource: plan.priceSource,
    priceDate: plan.priceDate,
  } as Draft;
}

function PlanDialog({ initial, close }: { initial: Plan | null; close: () => void }) {
  const app = useApp();
  const form = useSubmission();
  const [draft, setDraft] = useState(() => makeDraft(initial ?? DEFAULT_PLAN));
  const edit = (key: keyof Plan, value: string) => setDraft((previous) => ({ ...previous, [key]: value }));

  async function submit() {
    const source = draft.priceSource.trim();
    const date = draft.priceDate.trim();
    const plan = { priceSource: source, priceDate: date } as Plan;
    for (const [key, label] of quantities) {
      const amount = Number(draft[key]);
      if (!/^\d{1,5}$/.test(draft[key]) || amount <= 0) { form.setMessage(label + " debe ser un entero mayor que cero."); return; }
      plan[key] = amount;
    }
    for (const [key, label] of prices) {
      const amount = parsePrice(draft[key]);
      if (amount === null) { form.setMessage("Revisa el valor de «" + label + "»."); return; }
      plan[key] = amount;
    }
    if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date)) {
      form.setMessage("Ingresa una fecha válida con el formato AAAA-MM-DD."); return;
    }
    if (await form.run(() => app.actions.savePlan(plan))) close();
  }

  return <Dialog title="Receta y precios" subtitle="Ajusta el rendimiento y los precios a tu tienda." onClose={close}>
    <Type tone="card">Receta y presentaciones</Type>
    <View style={styles.fieldGrid}>
      {quantities.map(([key, label]) => <View key={key} style={styles.fieldCell}>
        <Field label={label} keyboardType="number-pad" maxLength={5} value={draft[key]} onChangeText={(value) => edit(key, value.replace(/\D/g, ""))} />
      </View>)}
    </View>
    <Type tone="card">Precios de compra</Type>
    <View style={styles.fieldGrid}>
      {prices.map(([key, label]) => <View key={key} style={styles.fieldCell}>
        <Field label={label} keyboardType="decimal-pad" maxLength={8} value={draft[key]} onChangeText={(value) => edit(key, value)} />
      </View>)}
    </View>
    <View style={styles.fieldGrid}>
      <View style={styles.fieldCell}><Field label="Tienda o fuente" maxLength={80} value={draft.priceSource}
        onChangeText={(value) => edit("priceSource", value)} /></View>
      <View style={styles.fieldCell}><Field label="Fecha del precio" placeholder="AAAA-MM-DD"
        maxLength={10} value={draft.priceDate} onChangeText={(value) => edit("priceDate", value)} /></View>
    </View>
    <View style={styles.referenceLinks}>
      <Type tone="small" color={colors.muted}>Referencias de Tottus Perú</Type>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 3 }}>
        {([["Leche", REFERENCE_PRICES.milk], ["Chocolate", REFERENCE_PRICES.chocolate], ["Panetón", REFERENCE_PRICES.panettone]] as const)
          .map(([label, link]) => <Button key={label} title={label} variant="quiet" icon="arrow"
            onPress={() => void form.run(() => Linking.openURL(link))} />)}
      </View>
    </View>
    <Feedback message={form.message} />
    <Button title={form.busy ? "Guardando…" : "Guardar cálculo"} icon="check"
      onPress={() => void submit()} disabled={form.busy || app.connectionIssue} />
  </Dialog>;
}

const styles = StyleSheet.create({
  columns: { gap: 15 },
  columnsWide: { flexDirection: "row", alignItems: "flex-start", gap: 20 },
  planning: { flex: 1, minWidth: 0 },
  guests: { flexBasis: 335, flexShrink: 1, minWidth: 0 },
  sectionHeader: { flexDirection: "row", gap: 9, alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  stats: { flexDirection: "row", gap: 18, justifyContent: "space-between", paddingVertical: 4 },
  purchase: { flexDirection: "row", alignItems: "center", gap: 12 },
  total: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap",
    backgroundColor: colors.pine, paddingVertical: 11, paddingHorizontal: 14, borderRadius: 9 },
  guestRow: { flexDirection: "row", gap: 10, alignItems: "center", minHeight: 57,
    padding: 6, borderBottomWidth: 1, borderColor: colors.border },
  fieldGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  fieldCell: { flexBasis: 180, flexGrow: 1, flexShrink: 1, minWidth: 120 },
  referenceLinks: { paddingHorizontal: 9, paddingTop: 7, backgroundColor: colors.paper, borderRadius: 7 },
});
