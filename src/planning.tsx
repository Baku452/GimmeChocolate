import { View, StyleSheet } from "react-native";
import { calculateShopping, formatNumber, soles, summarizeConsumption } from "./domain";
import { useApp } from "./state";
import { Badge, Busy, Button, colors, ItemArt, Type, ui, type Illustration } from "./ui";

export function Coverage({ responses, pending }: { responses: number; pending: number }) {
  const total = responses + pending;
  const fill = total ? responses / total * 100 : 0;
  return <View style={{ gap: 7 }}>
    <View style={styles.progressLabels}>
      <Type tone="small" color={colors.muted}>Respuestas · {responses}/{total}</Type>
      {pending > 0 && <Type tone="small" color="#81511F">{pending} {pending === 1 ? "pendiente" : "pendientes"}</Type>}
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel="Respuestas de consumo"
      accessibilityValue={{ min: 0, max: total || 1, now: responses }} style={styles.track}>
      <View style={[styles.fill, { width: (fill + "%") as `${number}%` }]} />
    </View>
  </View>;
}

export function Metric({ icon, label, value, detail }: {
  icon: Illustration; label: string; value: string; detail?: string;
}) {
  return <View style={styles.metric}>
    <ItemArt name={icon} size={48} />
    <View style={{ flex: 1, gap: 1 }}>
      <Type tone="small" color={colors.muted}>{label}</Type>
      <Type tone="card" style={{ fontSize: 18, lineHeight: 23 }}>{value}</Type>
      {detail && <Type tone="small" color={colors.muted}>{detail}</Type>}
    </View>
  </View>;
}

export function PlanningSummary({ open }: { open: () => void }) {
  const { roster, rosterReady, connectionIssue, event } = useApp();
  const totals = summarizeConsumption(roster);
  const shopping = event?.plan && calculateShopping(totals, event.plan);
  return <View style={[ui.panel, styles.summary]}>
    <View style={styles.heading}>
      <ItemArt name="list" size={30} />
      <Type tone="section">Para preparar</Type>
    </View>
    {!rosterReady ? <Busy label="Cargando estimación…" /> : <>
      {connectionIssue && <Badge warm>Datos desactualizados</Badge>}
      <Metric icon="panettone" label="Panetón" value={totals.slices + " pedazos"}
        detail={shopping ? shopping.items.panettone.packs + (shopping.items.panettone.packs === 1 ? " panetón" : " panetones") : undefined} />
      <View style={ui.divider} />
      <Metric icon="cup" label="Chocolate caliente" value={totals.cups + " tazas"}
        detail={shopping ? formatNumber(shopping.drinkMl / 1000) + " L" : undefined} />
      <Coverage responses={totals.responses} pending={totals.pending} />
      {shopping && <View style={styles.cost}>
        <Type tone="small" color={colors.muted}>Presupuesto {totals.pending > 0 ? "parcial" : "estimado"}</Type>
        <Type tone="number" color={colors.pine}>{soles(shopping.totalCents)}</Type>
      </View>}
    </>}
    <Button title="Plan de compras" icon="arrow" onPress={open} />
  </View>;
}

const styles = StyleSheet.create({
  summary: { gap: 18 },
  heading: { flexDirection: "row", alignItems: "center", gap: 8 },
  progressLabels: { flexDirection: "row", gap: 6, justifyContent: "space-between", flexWrap: "wrap" },
  track: { height: 7, borderRadius: 6, backgroundColor: colors.biscuit, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#53754E", borderRadius: 6 },
  metric: { flexDirection: "row", alignItems: "center", gap: 11 },
  cost: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 8, backgroundColor: colors.faintPine, gap: 2 },
});
