import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, TextInput, View, useWindowDimensions } from "react-native";
import { MAX_CONSUMPTION, type Consumption } from "../src/domain";
import { Page } from "../src/shell";
import { useApp } from "../src/state";
import {
  Badge, Button, colors, Feedback, fonts, IconButton, ItemArt, PageTitle,
  PixelIcon, Type, ui, useSubmission, type Illustration,
} from "../src/ui";

export default function ConsumptionScreen() {
  const app = useApp();
  const router = useRouter();
  const compact = useWindowDimensions().width < 720;
  return <Page>
    <PageTitle title="Mi consumo" compact={compact} />
    {app.guest ? <ConsumptionForm key={app.guest.id} initial={app.guest.consumption} /> :
      <View style={ui.panel}>
        <Type tone="card">Agrega tu correo como invitado para registrar un consumo.</Type>
        <Button title="Sala" icon="home" variant="secondary" onPress={() => router.navigate("/")} />
      </View>}
  </Page>;
}

function ConsumptionForm({ initial }: { initial: Consumption | null }) {
  const { actions, connectionIssue } = useApp();
  const router = useRouter();
  const compact = useWindowDimensions().width < 720;
  const form = useSubmission();
  const [slices, setSlices] = useState(String(initial?.slices ?? 0));
  const [cups, setCups] = useState(String(initial?.cups ?? 0));
  const valid = [slices, cups].every((value) => /^\d{1,2}$/.test(value) && Number(value) <= MAX_CONSUMPTION);
  return <View style={styles.content}>
    <View style={[styles.grid, compact && { flexDirection: "column" }]}>
      <Counter icon="panettone" title="Panetón" word="pedazos"
        value={slices} setValue={setSlices} />
      <Counter icon="cup" title="Chocolate caliente" word="tazas"
        value={cups} setValue={setCups} />
    </View>
    <View style={styles.privacy}>
      <PixelIcon name="lock" size={15} />
      <Type tone="small" color={colors.muted} style={{ flex: 1 }}>Solo tú y el organizador</Type>
    </View>
    {!initial && !form.success && <Badge warm>Por confirmar</Badge>}
    {connectionIssue && <Badge warm>Esperando conexión</Badge>}
    <Feedback message={form.message} success={form.success} />
    <View style={styles.actions}>
      <Button title={form.busy ? "Guardando…" : "Guardar"} style={{ flex: 1 }} icon="check"
        onPress={() => void form.run(() => actions.saveConsumption({
          slices: Number(slices), cups: Number(cups),
        }), "Consumo guardado.")} disabled={!valid || form.busy || connectionIssue} />
      <Button title="Sala" icon="home" variant="secondary" onPress={() => router.navigate("/")} />
    </View>
  </View>;
}

function Counter({ title, icon, word, value, setValue }: {
  title: string; icon: Illustration; word: string; value: string; setValue: (value: string) => void;
}) {
  const number = Number(value || 0);
  const step = (delta: number) => setValue(String(Math.max(0, Math.min(MAX_CONSUMPTION, number + delta))));
  return <View style={[ui.panel, styles.counter, { backgroundColor: icon === "cup" ? "#E5EEDC" : "#FFEBD3" }]}>
    <View style={styles.counterHeading}>
      <ItemArt name={icon} size={66} />
      <View style={{ flex: 1 }}>
        <Type tone="section" style={{ fontSize: 24, lineHeight: 27 }}>{title}</Type>
        <Type tone="small" color={colors.muted}>{word === "pedazos" ? "Pedazos" : "Tazas"}</Type>
      </View>
    </View>
    <View style={styles.stepper}>
      <IconButton icon="minus" label={"Quitar " + word} disabled={number <= 0} onPress={() => step(-1)} />
      <TextInput accessibilityLabel={word === "tazas" ? "Tazas de chocolate" : "Pedazos de panetón"}
        keyboardType="number-pad" selectTextOnFocus value={value} maxLength={2}
        style={styles.value} onChangeText={(text) => setValue(text.replace(/\D/g, ""))} />
      <IconButton icon="plus" label={"Añadir " + word} disabled={number >= MAX_CONSUMPTION} onPress={() => step(1)} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  content: { maxWidth: 790, width: "100%", gap: 15 },
  grid: { flexDirection: "row", gap: 13 },
  counter: { flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 13, padding: 16 },
  counterHeading: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14,
    padding: 7, borderRadius: 14, backgroundColor: colors.card },
  value: { color: colors.ink, textAlign: "center", fontFamily: fonts.pixel, fontSize: 40, lineHeight: 45, width: 76, minWidth: 0, padding: 3 },
  privacy: { flexDirection: "row", alignItems: "center", gap: 8, marginVertical: 2 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 9 },
});
