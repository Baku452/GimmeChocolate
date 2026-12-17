import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
} from "react-native";
import { CONTRIBUTION_ITEMS, MAX_ITEM_QUANTITY, formatContribution, readContribution } from "../src/contributions";
import { errorMessage, type RoomMember } from "../src/domain";
import { PlanningSummary } from "../src/planning";
import { AccentIcon, Page } from "../src/shell";
import { useApp } from "../src/state";
import {
  Avatar, Badge, Busy, Button, colors, Dialog, Feedback, fonts, IconButton, PageTitle,
  PixelIcon, roomArt, Type, ui, useSubmission, type Icon,
} from "../src/ui";

export default function RoomScreen() {
  const app = useApp();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const compact = width < 720;
  const sideBySide = width >= 985;
  const [dialog, setDialog] = useState<"contribution" | "details" | null>(null);
  const [selected, setSelected] = useState<RoomMember | null>(null);
  const [joinError, setJoinError] = useState("");
  const { join } = app.actions;
  const needsJoin = app.guest?.joinedAt === null;
  const guestId = app.guest?.id;

  const joinRoom = useCallback(async () => {
    setJoinError("");
    try { await join(); } catch (error) { setJoinError(errorMessage(error)); }
  }, [join]);

  useEffect(() => {
    if (guestId && needsJoin) void joinRoom();
  }, [guestId, needsJoin, joinRoom]);

  if (!app.event) return null;
  const date = [app.event.dateLabel, app.event.timeLabel].filter(Boolean).join(" · ");
  const own = app.guest;
  const invite = () => router.push({ pathname: "/organizacion", params: { invitar: "1" } });
  const openMember = (member: RoomMember) => member.id === own?.avatarId
    ? setDialog("contribution") : setSelected(member);
  const consumption = own?.consumption;
  return <Page>
    <PageTitle title={app.event.title || "Sala de Navidad"} compact={compact} subtitle={date}
      action={app.isOrganizer ? <Button title="Invitar" icon="plus" onPress={invite} /> : undefined} />
    <View style={[styles.layout, sideBySide && styles.layoutWide]}>
      <View style={{ flex: 1, minWidth: 0, gap: 15 }}>
        <RoomScene members={app.room} self={own?.avatarId} compact={compact}
          pending={!app.roomReady} offline={app.connectionIssue} onSelect={openMember} />
        {joinError && <View style={{ gap: 7 }}>
          <Feedback message={joinError} />
          <Button title="Reintentar entrar a la sala" icon="arrow" variant="secondary" onPress={() => void joinRoom()} />
        </View>}
        {own && <View style={[styles.shortcuts, compact && { flexDirection: "column", gap: 9 }]}>
          <Shortcut icon="gift" title="Mi aporte" warm
            description={own.contribution || "¿Qué vas a llevar?"} onPress={() => setDialog("contribution")} />
          <Shortcut icon="cup" title="Mi consumo" description={consumption
            ? consumption.slices + " pedazos · " + consumption.cups + " tazas"
            : "Registra lo que esperas consumir"} onPress={() => router.navigate("/consumo")} />
        </View>}
      </View>
      <View style={sideBySide ? styles.sidebar : styles.mobileSidebar}>
        {app.isOrganizer && <PlanningSummary open={() => router.navigate("/organizacion")} />}
        <View style={[ui.panel, { gap: 11 }]}>
          <Type tone="section">La reunión</Type>
          <View style={{ flexDirection: "row", gap: 9, alignItems: "center" }}>
            <PixelIcon name="pin" size={17} />
            <Type tone="small" color={colors.muted}>{app.event.location || "Lugar por confirmar"}</Type>
          </View>
          <Button title="Ver detalles" variant="secondary" icon="arrow" onPress={() => setDialog("details")} />
        </View>
      </View>
    </View>
    {dialog === "contribution" && own &&
      <ContributionDialog initial={own.contribution} close={() => setDialog(null)} />}
    {dialog === "details" && <Dialog title="La reunión" onClose={() => setDialog(null)}>
      <Type tone="card">{date || "Fecha por confirmar"}</Type>
      <Type>{app.event.location || "Lugar por confirmar"}</Type>
      {!!app.event.notes && <Type color={colors.muted}>{app.event.notes}</Type>}
      <Button title="Volver a la sala" onPress={() => setDialog(null)} />
    </Dialog>}
    {selected && <Dialog title={selected.name} onClose={() => setSelected(null)}>
      <View style={{ alignItems: "center", gap: 10 }}>
        <Avatar sprite={selected.sprite} size={106} />
        <Type style={{ textAlign: "center" }}>
          {(app.room.find((member) => member.id === selected.id) ?? selected).contribution || "Aporte por definir"}
        </Type>
      </View>
      <Button title="Volver a la sala" variant="secondary" onPress={() => setSelected(null)} />
    </Dialog>}
  </Page>;
}

function RoomScene({ members, self, compact, pending, offline, onSelect }: {
  members: RoomMember[]; self?: string; compact: boolean; pending: boolean; offline: boolean;
  onSelect: (member: RoomMember) => void;
}) {
  const rail = useRef<ComponentRef<typeof ScrollView>>(null);
  const [measured, setMeasured] = useState(0);
  const [offset, setOffset] = useState(0);
  const cell = compact ? 111 : Math.max(128, Math.min(174, (measured - 42) / 4));
  const maxOffset = measured > 0 ? Math.max(0, cell * members.length + 30 - measured) : 0;
  const moveRail = (direction: number) => rail.current?.scrollTo({
    x: Math.max(0, Math.min(maxOffset, offset + direction * (measured - cell))), animated: true,
  });
  return <View onLayout={(event) => setMeasured(event.nativeEvent.layout.width)}
    style={[styles.scene, { height: compact ? 345 : 408 }]}>
    <Image source={roomArt} accessible={false} resizeMode={compact ? "cover" : "stretch"} style={styles.backdrop} />
    <View style={styles.sceneBadge}>
      <View style={[styles.sceneDot, offline && { backgroundColor: "#E0AB5B" }]} />
      <Type tone="small" style={{ fontFamily: fonts.bold }} color={colors.white}>
        {offline ? "Reconectando" : pending ? "Abriendo la sala…" : members.length + " en la sala"}
      </Type>
    </View>
    {pending && members.length === 0 ? <View style={styles.sceneEmpty}><Busy label="Abriendo la sala…" /></View> :
      members.length === 0 ? <View style={styles.sceneEmpty}>
        <Type tone="card">La sala está lista</Type>
        <Type tone="small">Los avatares aparecerán cuando se unan los invitados.</Type>
      </View> :
      <ScrollView ref={rail} horizontal nestedScrollEnabled keyboardShouldPersistTaps="handled"
        onScroll={(event) => setOffset(event.nativeEvent.contentOffset.x)} scrollEventThrottle={32}
        showsHorizontalScrollIndicator={false}
        style={styles.roomRail} contentContainerStyle={[
          styles.roomRailContent, { minWidth: measured || undefined },
          maxOffset ? { justifyContent: "flex-start" } : { justifyContent: "center" },
        ]}>
        {members.map((member) => {
          const mine = member.id === self;
          const label = member.contribution || "Aporte por definir";
          return <Pressable key={member.id} accessibilityRole="button"
            accessibilityLabel={(mine ? "Tu avatar" : member.name) + ". " + label}
            accessibilityHint={mine ? "Editar tu aporte" : "Ver aporte completo"}
            onPress={() => onSelect(member)}
            style={({ pressed }) => [styles.character, { width: cell, opacity: pressed ? 0.78 : 1 }]}>
            <View style={[styles.bubble, mine && styles.myBubble]}>
              <Type numberOfLines={2} tone="small" style={{ textAlign: "center", fontFamily: fonts.bold, fontSize: compact ? 11 : 13 }}>
                {label}
              </Type>
              <View style={[styles.bubbleTail, mine && { backgroundColor: colors.biscuit }]} />
            </View>
            <View style={styles.avatarShadow} />
            <Avatar sprite={member.sprite} size={compact ? 75 : 108} />
            <View style={[styles.nameplate, mine && styles.myNameplate]}>
              <Type tone="small" numberOfLines={1} color={mine ? colors.darkPine : colors.white}
                style={{ fontSize: 12, fontFamily: fonts.bold }}>{mine ? "Tú" : member.name}</Type>
            </View>
          </Pressable>;
        })}
      </ScrollView>}
    {offset > 3 && <Pressable accessibilityRole="button" accessibilityLabel="Ver avatares anteriores"
      onPress={() => moveRail(-1)} style={[styles.scrollControl, { left: 7 }]}>
      <View style={{ transform: [{ rotate: "180deg" }] }}><PixelIcon name="arrow" size={13} color={colors.white} /></View>
    </Pressable>}
    {offset < maxOffset - 3 && <Pressable accessibilityRole="button" accessibilityLabel="Ver más avatares"
      onPress={() => moveRail(1)} style={[styles.scrollControl, { right: 7 }]}>
      <PixelIcon name="arrow" size={13} color={colors.white} />
    </Pressable>}
  </View>;
}

function Shortcut({ icon, title, description, onPress, warm }: {
  icon: Icon; title: string; description: string; warm?: boolean; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress}
    style={({ pressed }) => [styles.shortcut, pressed && { backgroundColor: colors.biscuit }]}>
    <AccentIcon icon={icon} warm={warm} />
    <View style={{ flex: 1, gap: 2 }}>
      <Type tone="card">{title}</Type>
      <Type tone="small" color={colors.muted} numberOfLines={1}>{description}</Type>
    </View>
    <PixelIcon name="arrow" size={15} />
  </Pressable>;
}

function ContributionDialog({ initial, close }: { initial: string; close: () => void }) {
  const { actions, connectionIssue } = useApp();
  const form = useSubmission();
  const saved = readContribution(initial);
  const [quantities, setQuantities] = useState(() => saved ?? {});
  const draft = formatContribution(quantities);
  const disabled = form.busy || connectionIssue;
  return <Dialog title="Mi aporte" subtitle="Elige qué llevarás. Los invitados lo verán en el globo de tu avatar." onClose={close}>
    {saved === null && <Type tone="small" color={colors.muted}>Aporte anterior: {initial}</Type>}
    {CONTRIBUTION_ITEMS.map(({ id, label }) => {
      const quantity = quantities[id] ?? 0;
      const step = (delta: number) => setQuantities((current) => ({
        ...current, [id]: Math.max(0, Math.min(MAX_ITEM_QUANTITY, (current[id] ?? 0) + delta)),
      }));
      return <View key={id} style={styles.contributionItem}>
        <Type style={{ flex: 1 }}>{label}</Type>
        <View style={styles.contributionStepper}>
          <IconButton icon="minus" label={`Quitar una unidad de ${label}`} disabled={disabled || !quantity} onPress={() => step(-1)} />
          <Type style={styles.contributionQuantity} accessibilityLiveRegion="polite"
            accessibilityLabel={`${label}: ${quantity} unidades`}>{quantity}</Type>
          <IconButton icon="plus" label={`Añadir una unidad de ${label}`} disabled={disabled || quantity >= MAX_ITEM_QUANTITY} onPress={() => step(1)} />
        </View>
      </View>;
    })}
    {connectionIssue && <Badge warm>Esperando conexión</Badge>}
    <Feedback message={form.message} />
    <Button title={form.busy ? "Guardando…" : draft || !initial ? "Guardar aporte" : "Quitar aporte"}
      icon="check" disabled={disabled || draft === initial}
      onPress={() => void (async () => { if (await form.run(() => actions.saveContribution(draft))) close(); })()} />
  </Dialog>;
}

const styles = StyleSheet.create({
  contributionItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  contributionStepper: { flexDirection: "row", alignItems: "center", gap: 4 },
  contributionQuantity: { minWidth: 24, textAlign: "center", fontVariant: ["tabular-nums"] },
  layout: { gap: 17 },
  layoutWide: { flexDirection: "row", alignItems: "flex-start", gap: 22 },
  sidebar: { width: 302, gap: 13 },
  mobileSidebar: { gap: 13 },
  scene: {
    backgroundColor: "#552818", borderColor: "#A76D42", borderWidth: 2,
    borderRadius: 16, overflow: "hidden", position: "relative",
  },
  backdrop: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  sceneBadge: {
    position: "absolute", top: 13, left: 13, alignItems: "center", gap: 7, flexDirection: "row", paddingVertical: 7,
    paddingHorizontal: 10, backgroundColor: "rgba(36,29,20,0.91)", borderColor: "#D09C5A", borderWidth: 1, borderRadius: 7,
  },
  sceneDot: { width: 7, height: 7, backgroundColor: "#B5D082", borderRadius: 3.5 },
  sceneEmpty: { position: "absolute", bottom: 36, alignSelf: "center", padding: 12,
    backgroundColor: colors.card, borderRadius: 8, marginHorizontal: 12 },
  roomRail: { position: "absolute", left: 0, right: 0, bottom: 13 },
  roomRailContent: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 15 },
  character: { alignItems: "center", justifyContent: "flex-end", paddingHorizontal: 5, gap: 3, position: "relative" },
  bubble: {
    minHeight: 37, maxWidth: "100%", backgroundColor: colors.card, paddingHorizontal: 10, paddingVertical: 6,
    borderColor: "#6C3B23", borderWidth: 1, borderBottomWidth: 3, borderRadius: 8, marginBottom: 3,
    alignItems: "center", justifyContent: "center",
  },
  myBubble: { backgroundColor: colors.biscuit, borderColor: "#8F5C33" },
  bubbleTail: {
    position: "absolute", width: 8, height: 8, borderBottomWidth: 1, borderRightWidth: 1, borderColor: "#6C3B23",
    bottom: -5, backgroundColor: colors.card, transform: [{ rotate: "45deg" }],
  },
  avatarShadow: { width: "58%", height: 11, backgroundColor: "rgba(47,22,11,0.53)", position: "absolute",
    bottom: 31, borderRadius: 8 },
  nameplate: { maxWidth: "100%", backgroundColor: "#3C261B", paddingHorizontal: 10, borderRadius: 5,
    borderWidth: 1, borderColor: "#96683E", paddingVertical: 1 },
  myNameplate: { backgroundColor: "#DBE5B7", borderColor: "#58734B" },
  scrollControl: { position: "absolute", bottom: 11, backgroundColor: "#4C281F", width: 35, height: 35,
    alignItems: "center", justifyContent: "center", borderColor: "#96683E", borderWidth: 1, borderRadius: 7 },
  shortcuts: { flexDirection: "row", gap: 13 },
  shortcut: { flex: 1, minHeight: 75, backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: 13, padding: 12, gap: 11, alignItems: "center", flexDirection: "row" },
});
