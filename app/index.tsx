import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions,
} from "react-native";
import {
  CONTRIBUTION_ITEMS, MAX_ITEM_QUANTITY, NO_CONTRIBUTION, countChocolateBars,
  displayContribution, formatContribution, readContribution,
} from "../src/contributions";
import { DEFAULT_PLAN, errorMessage, MAX_CONTRIBUTION, type RoomMember } from "../src/domain";
import { PlanningSummary } from "../src/planning";
import { Page } from "../src/shell";
import { useApp } from "../src/state";
import {
  Avatar, Badge, Busy, Button, colors, Dialog, Feedback, Field, fonts, IconButton, ItemArt, PageTitle,
  PixelIcon, roomArt, Type, useSubmission, type Illustration,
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
  const location = app.event.location || "Lugar por confirmar";
  const selectedContribution = selected && (app.room.find((member) => member.id === selected.id) ?? selected).contribution;
  return <Page>
    <PageTitle title={app.event.title || "Sala de Navidad"} compact={compact}
      action={app.isOrganizer ? <Button title="Invitar" icon="plus" onPress={invite} /> : undefined} />
    <Pressable accessibilityRole="button" accessibilityLabel={`Detalles de la reunión. ${date}. ${location}`}
      onPress={() => setDialog("details")} style={({ pressed }) => [styles.details, pressed && { opacity: 0.65 }]}>
      <View style={styles.detailLine}>
        <PixelIcon name="calendar" size={16} />
        <Type tone="small" color={colors.muted} style={{ flexShrink: 1 }}>{date || "Fecha por confirmar"}</Type>
      </View>
      <View style={styles.detailLine}>
        <PixelIcon name="pin" size={16} />
        <Type tone="small" color={colors.muted} style={{ flexShrink: 1 }} numberOfLines={1}>{location}</Type>
        <PixelIcon name="info" size={15} />
      </View>
    </Pressable>
    <View style={[styles.layout, sideBySide && styles.layoutWide]}>
      <View style={[{ minWidth: 0, gap: 15 }, sideBySide && { flex: 1 }]}>
        <RoomScene members={app.room} self={own?.avatarId} compact={compact}
          pending={!app.roomReady} offline={app.connectionIssue} onSelect={openMember} />
        {!!joinError && <View style={{ gap: 7 }}>
          <Feedback message={joinError} />
          <Button title="Reintentar entrar a la sala" icon="arrow" variant="secondary" onPress={() => void joinRoom()} />
        </View>}
        {own && <View style={styles.shortcuts}>
          <Shortcut icon="gift" title="Mi aporte" compact={compact}
            description={displayContribution(own.contribution) || "Elegir aporte"}
            onPress={() => setDialog("contribution")} />
          <Shortcut icon="cup" title="Mi consumo" compact={compact} description={consumption
            ? consumption.slices + " pedazos · " + consumption.cups + " tazas"
            : "Elegir cantidades"} onPress={() => router.navigate("/consumo")} />
        </View>}
      </View>
      {app.isOrganizer && <View style={sideBySide && styles.sidebar}>
        <PlanningSummary open={() => router.navigate("/organizacion")} />
      </View>}
    </View>
    {dialog === "contribution" && own &&
      <ContributionDialog initial={own.contribution} close={() => setDialog(null)} />}
    {dialog === "details" && <Dialog title="La reunión" onClose={() => setDialog(null)}>
      <Type tone="card">{date || "Fecha por confirmar"}</Type>
      <Type>{app.event.location || "Lugar por confirmar"}</Type>
      {!!app.event.notes && <Type color={colors.muted}>{app.event.notes}</Type>}
    </Dialog>}
    {selected && <Dialog title={selected.name} onClose={() => setSelected(null)}>
      <View style={{ alignItems: "center", gap: 10 }}>
        <Avatar sprite={selected.sprite} size={106} />
        <Type style={{ textAlign: "center" }}>
          {displayContribution(selectedContribution ?? "") || NO_CONTRIBUTION}
        </Type>
      </View>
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
  const cell = compact ? 112 : Math.max(128, Math.min(174, (measured - 42) / 4));
  const maxOffset = measured > 0 ? Math.max(0, cell * members.length + 30 - measured) : 0;
  const moveRail = (direction: number) => rail.current?.scrollTo({
    x: Math.max(0, Math.min(maxOffset, offset + direction * (measured - cell))), animated: true,
  });
  return <View onLayout={(event) => setMeasured(event.nativeEvent.layout.width)}
    style={[styles.scene, { height: compact ? 306 : 420 }]}>
    <Image source={roomArt} accessible={false} resizeMode="cover" style={styles.backdrop} />
    <View style={[styles.sceneBadge, maxOffset > 0 && { maxWidth: "55%" }]}>
      <PixelIcon name="people" size={17} color={offline ? "#E0AB5B" : colors.white} />
      <Type tone="small" style={{ fontFamily: fonts.bold, flexShrink: 1 }} color={colors.white}>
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
          const pendingContribution = !member.contribution;
          const label = displayContribution(member.contribution) || NO_CONTRIBUTION;
          return <Pressable key={member.id} accessibilityRole="button"
            accessibilityLabel={(mine ? "Tu avatar" : member.name) + ". " + label}
            accessibilityHint={mine ? "Editar tu aporte" : "Ver aporte completo"}
            onPress={() => onSelect(member)}
            style={({ pressed }) => [styles.character, { width: cell, opacity: pressed ? 0.78 : 1 }]}>
            <View style={[styles.bubble, mine && styles.myBubble, pendingContribution && styles.pendingBubble]}>
              <ContributionBubble saved={member.contribution} compact={compact} />
              <View style={[styles.bubbleTail, mine && { backgroundColor: colors.biscuit }, pendingContribution && styles.pendingBubble]} />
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
      onPress={() => moveRail(-1)} style={[styles.scrollControl, { right: 62 }]}>
      <View style={{ transform: [{ rotate: "180deg" }] }}><PixelIcon name="arrow" size={13} color={colors.white} /></View>
    </Pressable>}
    {offset < maxOffset - 3 && <Pressable accessibilityRole="button" accessibilityLabel="Ver más avatares"
      onPress={() => moveRail(1)} style={[styles.scrollControl, { right: 12 }]}>
      <PixelIcon name="arrow" size={13} color={colors.white} />
    </Pressable>}
  </View>;
}

function ContributionBubble({ saved, compact }: { saved: string; compact: boolean }) {
  if (!saved) return <View style={styles.detailLine}>
    <PixelIcon name="clock" size={14} color="#7D4018" />
    <Type tone="small" color="#713912" style={{ fontFamily: fonts.bold, fontSize: 12 }}>Sin aporte</Type>
  </View>;
  const parsed = readContribution(saved);
  if (!parsed) return <Type tone="small" numberOfLines={2}>{displayContribution(saved)}</Type>;
  const items = CONTRIBUTION_ITEMS.filter(({ id }) => parsed.quantities[id]);
  const first = items[0];
  const extra = parsed.companion ? items.length : items.length - 1;
  const icon = parsed.companion ? "panettone" : first?.id;
  if (!icon) return null;
  return <View style={styles.bubbleItems}>
    <ItemArt name={icon} size={compact ? 25 : 32} />
    {parsed.companion ? <PixelIcon name="people" size={16} /> :
      <Type tone="card">×{parsed.quantities[icon]}</Type>}
    {extra > 0 && <Type tone="small">+{extra}</Type>}
  </View>;
}

function Shortcut({ icon, title, description, onPress, compact }: {
  icon: Illustration; title: string; description: string; compact: boolean; onPress: () => void;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={title + ". " + description} onPress={onPress}
    style={({ pressed }) => [styles.shortcut, icon === "gift" ? styles.giftCard : styles.cupCard,
      compact && styles.compactCard, pressed && { opacity: 0.75 }]}>
    <ItemArt name={icon} size={compact ? 39 : 50} />
    <View style={{ flexShrink: 1, flexGrow: 1, minWidth: 0, gap: 2 }}>
      <Type tone="card">{title}</Type>
      <Type tone="small" color={colors.muted} numberOfLines={compact ? 2 : 1}>{description}</Type>
    </View>
    <View style={compact && styles.editMark}>
      <PixelIcon name="edit" size={16} />
    </View>
  </Pressable>;
}

const shortLabels = {
  panettone: "Panetón", chocolate: "Chocolate para taza", milkCan: "Tarro de leche", milkCarton: "Caja de leche",
};

function ContributionDialog({ initial, close }: { initial: string; close: () => void }) {
  const { actions, connectionIssue, room, roomReady, guest, event } = useApp();
  const form = useSubmission();
  const saved = readContribution(initial);
  const [quantities, setQuantities] = useState(() => saved?.quantities ?? {});
  const [companion, setCompanion] = useState(() => saved?.companion ?? "");
  const [sharing, setSharing] = useState(Boolean(saved?.companion));
  const draft = formatContribution(quantities, sharing ? companion : "");
  const needsName = sharing && !companion.trim();
  const others = room.filter((member) => member.id !== guest?.avatarId);
  const otherBars = countChocolateBars(others);
  const barGrams = event?.plan?.chocolatePackG ?? DEFAULT_PLAN.chocolatePackG;
  const tooLong = draft.length > MAX_CONTRIBUTION;
  const disabled = form.busy || connectionIssue;
  const saveButton = <Button title={form.busy ? "Guardando…" : draft || !initial ? "Guardar aporte" : "Quitar aporte"}
    icon="check" disabled={disabled || needsName || tooLong || draft === displayContribution(initial)}
    onPress={() => void (async () => { if (await form.run(() => actions.saveContribution(draft))) close(); })()} />;
  return <Dialog title="Mi aporte" subtitle="Visible en la sala" onClose={close} error={form.message} footer={saveButton}>
    {saved === null && <Type tone="small" color={colors.muted}>Aporte anterior: {initial}</Type>}
    <View style={styles.itemGrid}>
      {CONTRIBUTION_ITEMS.map(({ id, label }) => {
        const quantity = quantities[id] ?? 0;
        const step = (delta: number) => setQuantities((current) => ({
          ...current, [id]: Math.max(0, Math.min(MAX_ITEM_QUANTITY, (current[id] ?? 0) + delta)),
        }));
        return <View key={id} style={[styles.contributionItem, quantity > 0 && styles.chosen]}>
          <ItemArt name={id} size={48} />
          <Type tone="small" style={{ fontFamily: fonts.bold, textAlign: "center" }}>{shortLabels[id]}</Type>
          {id === "chocolate" && <Type tone="small" color={colors.muted}>{barGrams} g por barra</Type>}
          <View style={styles.contributionStepper}>
            <IconButton icon="minus" label={`Quitar una unidad de ${label}`} disabled={disabled || !quantity} onPress={() => step(-1)} />
            <Type style={styles.contributionQuantity} accessibilityLiveRegion="polite"
              accessibilityLabel={`${label}: ${quantity} unidades`}>{quantity}</Type>
            <IconButton icon="plus" label={`Añadir una unidad de ${label}`} disabled={disabled || quantity >= MAX_ITEM_QUANTITY} onPress={() => step(1)} />
          </View>
        </View>;
      })}
    </View>
    {roomReady && otherBars > 0 && <View style={styles.detailLine}>
      <ItemArt name="chocolate" size={26} />
      <Type tone="small" color={colors.pine} style={{ flex: 1 }} accessibilityLiveRegion="polite">
        Otros llevan {otherBars} {otherBars === 1 ? "barra" : "barras"}
      </Type>
    </View>}
    <View style={[styles.share, sharing && styles.chosen]}>
      <Pressable accessibilityRole="checkbox" accessibilityLabel="Compartir 1 panetón" accessibilityState={{ checked: sharing }} disabled={disabled}
        onPress={() => setSharing(!sharing)} style={styles.shareToggle}>
        <PixelIcon name="people" size={21} />
        <Type tone="small" style={{ flex: 1, fontFamily: fonts.bold }}>Compartir 1 panetón</Type>
        <View style={[styles.checkbox, sharing && { backgroundColor: colors.pine }]}>
          {sharing && <PixelIcon name="check" size={16} color={colors.white} />}
        </View>
      </Pressable>
      {sharing && <>
        <Field label="Lo llevo con…" placeholder="Nombre" autoCapitalize="words"
          value={companion} onChangeText={setCompanion} editable={!disabled} maxLength={36} />
        {others.length > 0 && <ScrollView horizontal keyboardShouldPersistTaps="handled"
          showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
          {others.map((person) => <Pressable key={person.id} accessibilityRole="button"
            accessibilityLabel={"Compartir con " + person.name} disabled={disabled}
            style={[styles.person, companion === person.name && { borderColor: colors.pine }]}
            onPress={() => setCompanion(person.name)}>
            <Avatar sprite={person.sprite} size={30} />
            <Type tone="small">{person.name}</Type>
          </Pressable>)}
        </ScrollView>}
      </>}
    </View>
    {connectionIssue && <Badge warm>Esperando conexión</Badge>}
    <Feedback message={tooLong ? "El aporte es demasiado largo. Acorta el nombre o reduce la lista de productos." : ""} />
  </Dialog>;
}

const styles = StyleSheet.create({
  details: { flexDirection: "row", flexWrap: "wrap", alignSelf: "flex-start", alignItems: "center",
    columnGap: 20, rowGap: 6, minHeight: 44, marginTop: -14, marginBottom: 10, paddingVertical: 6 },
  detailLine: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%" },
  bubbleItems: { flexDirection: "row", alignItems: "center", gap: 4 },
  itemGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  contributionItem: { flexGrow: 1, flexBasis: "46%", minWidth: 119, alignItems: "center", gap: 5,
    paddingVertical: 10, borderRadius: 14, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.border },
  chosen: { backgroundColor: "#EAF1DE", borderColor: "#759262" },
  contributionStepper: { flexDirection: "row", alignItems: "center", marginTop: "auto" },
  contributionQuantity: { minWidth: 29, fontFamily: fonts.bold, fontSize: 18, textAlign: "center", fontVariant: ["tabular-nums"] },
  share: { padding: 10, gap: 8, borderRadius: 13, borderWidth: 1, borderColor: colors.border },
  shareToggle: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44 },
  checkbox: { width: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 6,
    borderWidth: 1, borderColor: colors.pine },
  person: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, minHeight: 44,
    backgroundColor: colors.card, borderRadius: 10, borderWidth: 1, borderColor: colors.border },
  layout: { gap: 17 },
  layoutWide: { flexDirection: "row", alignItems: "flex-start", gap: 22 },
  sidebar: { width: 312 },
  scene: {
    backgroundColor: "#552818", borderColor: "#A76D42", borderWidth: 2,
    borderRadius: 16, overflow: "hidden", position: "relative",
  },
  backdrop: { ...StyleSheet.absoluteFill, width: "100%", height: "100%" },
  sceneBadge: {
    position: "absolute", top: 13, left: 13, alignItems: "center", gap: 7, flexDirection: "row", paddingVertical: 7,
    paddingHorizontal: 10, backgroundColor: "rgba(36,29,20,0.91)", borderColor: "#D09C5A", borderWidth: 1, borderRadius: 7,
  },
  sceneEmpty: { position: "absolute", bottom: 36, alignSelf: "center", padding: 12,
    backgroundColor: colors.card, borderRadius: 8, marginHorizontal: 12 },
  roomRail: { position: "absolute", left: 0, right: 0, bottom: 13 },
  roomRailContent: { flexDirection: "row", alignItems: "flex-end", paddingHorizontal: 15 },
  character: { alignItems: "center", justifyContent: "flex-end", paddingHorizontal: 5, gap: 3, position: "relative" },
  bubble: {
    minHeight: 44, maxWidth: "100%", backgroundColor: colors.card, paddingHorizontal: 7, paddingVertical: 5,
    borderColor: "#6C3B23", borderWidth: 1, borderBottomWidth: 3, borderRadius: 8, marginBottom: 3,
    alignItems: "center", justifyContent: "center",
  },
  myBubble: { backgroundColor: colors.biscuit, borderColor: "#8F5C33" },
  pendingBubble: { backgroundColor: "#FFD99E", borderColor: "#965025" },
  bubbleTail: {
    position: "absolute", width: 8, height: 8, borderBottomWidth: 1, borderRightWidth: 1, borderColor: "#6C3B23",
    bottom: -5, backgroundColor: colors.card, transform: [{ rotate: "45deg" }],
  },
  avatarShadow: { width: "58%", height: 11, backgroundColor: "rgba(47,22,11,0.53)", position: "absolute",
    bottom: 31, borderRadius: 8 },
  nameplate: { maxWidth: "100%", backgroundColor: "#3C261B", paddingHorizontal: 10, borderRadius: 5,
    borderWidth: 1, borderColor: "#96683E", paddingVertical: 1 },
  myNameplate: { backgroundColor: "#DBE5B7", borderColor: "#58734B" },
  scrollControl: { position: "absolute", top: 10, backgroundColor: "#4C281F", width: 44, height: 44,
    alignItems: "center", justifyContent: "center", borderColor: "#96683E", borderWidth: 1, borderRadius: 7 },
  shortcuts: { flexDirection: "row", gap: 12 },
  shortcut: { flex: 1, minWidth: 0, minHeight: 90, borderWidth: 1, borderBottomWidth: 3,
    borderRadius: 16, padding: 15, gap: 14, alignItems: "center", flexDirection: "row" },
  giftCard: { backgroundColor: "#FFEBD3", borderColor: "#E8BD8A" },
  cupCard: { backgroundColor: "#E5EEDC", borderColor: "#B9CDA8" },
  compactCard: { flexDirection: "column", alignItems: "flex-start", gap: 6, padding: 11 },
  editMark: { position: "absolute", top: 14, right: 12 },
});
