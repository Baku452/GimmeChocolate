import { View, StyleSheet } from "react-native";
import { calculateShopping, formatNumber, soles, summarizeConsumption } from "./domain";
import { AccentIcon } from "./shell";
import { useApp } from "./state";
import { Badge, Busy, Button, colors, PixelIcon, Type, ui, type Icon } from "./ui";

export function Coverage({ responses, pending }: { responses: number; pending: number }) {
  const total = responses + pending;
  const fill = total ? responses / total * 100 : 0;
  return <View style={{ gap: 7 }}>
    <View style={styles.progressLabels}>
      <Type tone="small" color={colors.muted}>{responses} de {total} respondieron</Type>
      {pending > 0 && <Type tone="small" color="#81511F">{pending} {pending === 1 ? "pendiente" : "pendientes"}</Type>}
    </View>
    <View accessibilityRole="progressbar" accessibilityLabel="Respuestas de consumo"
      accessibilityValue={{ min: 0, max: total || 1, now: responses }} style={styles.track}>
      <View style={[styles.fill, { width: (fill + "%") as `${number}%` }]} />
    </View>
  </View>;
}

export function Metric({ icon, label, value, detail, warm = false }: {
  icon: Icon; label: string; value: string; detail?: string; warm?: boolean;
}) {
  return <View style={styles.metric}>
    <AccentIcon icon={icon} warm={warm} />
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
      <Type tone="section">Para preparar</Type>
      <PixelIcon name="star" size={17} color={colors.gold} />
    </View>
    {!rosterReady ? <Busy label="Cargando estimación…" /> : <>
      {connectionIssue && <Badge warm>Datos desactualizados</Badge>}
      <Metric icon="bread" label="Panetón" value={totals.slices + " pedazos"} warm
        detail={shopping ? shopping.items.panettone.packs + (shopping.items.panettone.packs === 1 ? " panetón entero" : " panetones enteros") : undefined} />
      <View style={ui.divider} />
      <Metric icon="cup" label="Chocolate caliente" value={totals.cups + " tazas"}
        detail={shopping ? formatNumber(shopping.drinkMl / 1000) + " litros de bebida" : undefined} />
      <Coverage responses={totals.responses} pending={totals.pending} />
      {shopping && <View style={styles.cost}>
        <Type tone="small" color="#E4EDD8">Presupuesto {totals.pending > 0 ? "parcial" : "estimado"}</Type>
        <Type tone="section" color={colors.white}>{soles(shopping.totalCents)}</Type>
      </View>}
    </>}
    <Button title="Ver plan de compras" icon="arrow" variant="secondary" onPress={open} />
  </View>;
}

const styles = StyleSheet.create({
  summary: { gap: 13 },
  heading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  progressLabels: { flexDirection: "row", gap: 6, justifyContent: "space-between", flexWrap: "wrap" },
  track: { height: 7, borderRadius: 6, backgroundColor: colors.biscuit, overflow: "hidden" },
  fill: { height: "100%", backgroundColor: "#53754E", borderRadius: 6 },
  metric: { flexDirection: "row", alignItems: "center", gap: 11 },
  cost: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 8, backgroundColor: colors.pine, gap: 2 },
});
