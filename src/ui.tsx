import { useState, type ReactNode } from "react";
import {
  ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable,
  ScrollView, StyleSheet, Text, TextInput, View, type PressableProps,
  type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorMessage } from "./domain";

export const colors = {
  paper: "#F8F3E8",
  card: "#FFFBF2",
  ink: "#26372B",
  pine: "#284A36",
  darkPine: "#1B3727",
  faintPine: "#E7EBDD",
  muted: "#665E50",
  border: "#DED2BB",
  gold: "#C18337",
  biscuit: "#F5E6CA",
  red: "#9B483B",
  rose: "#F5E3D9",
  white: "#FFF9EB",
};

export const fonts = {
  regular: "DMSans_400Regular",
  medium: "DMSans_500Medium",
  bold: "DMSans_700Bold",
  pixel: "PixelifySans_700Bold",
};

type Tone = "body" | "small" | "label" | "title" | "section" | "card" | "number";
const typography = StyleSheet.create<Record<Tone, TextStyle>>({
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  small: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 19 },
  label: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 16, letterSpacing: 1.15 },
  title: { fontFamily: fonts.pixel, fontSize: 54, lineHeight: 57, letterSpacing: -1 },
  section: { fontFamily: fonts.pixel, fontSize: 28, lineHeight: 32, letterSpacing: -0.25 },
  card: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  number: { fontFamily: fonts.pixel, fontSize: 33, lineHeight: 35 },
});

export function Type({ tone = "body", color = colors.ink, style, ...props }: TextProps & {
  tone?: Tone;
  color?: string;
}) {
  return <Text {...props} style={[typography[tone], { color }, style]} />;
}

const illustrations = {
  home: require("../assets/items/home.png"),
  list: require("../assets/items/list.png"),
  cup: require("../assets/items/cup.png"),
  gift: require("../assets/items/gift.png"),
  panettone: require("../assets/items/panettone.png"),
  chocolate: require("../assets/items/chocolate.png"),
  milkCan: require("../assets/items/milkCan.png"),
  milkCarton: require("../assets/items/milkCarton.png"),
};

export type Illustration = keyof typeof illustrations;

export function ItemArt({ name, size = 40 }: { name: Illustration; size?: number }) {
  return <Image accessible={false} source={illustrations[name]} fadeDuration={0} style={{ width: size, height: size }} />;
}

const glyphs = {
  clock: ["..#####..",".#.....#.","#...#...#","#...#...#","#...##..#","#.....#.#","#.......#",".#.....#.","..#####.."],
  tree: ["....#....","...###...","..#####..","...###...","..#####..",".#######.","..#####..",".#######.","....#...."],
  star: ["....#....","....#....","..#.#.#..","...###...","#########","...###...","..#.#.#..","....#....","....#...."],
  home: ["....#....","...#.#...","..#...#..",".#.....#.","##.....##",".#..#..#.",".#.#.#.#.",".#.#.#.#.",".###.###."],
  cup: ["..#.#....",".#.#.....",".........","#######..","#.....##.","#.....#.#","#.....##.",".#...#...","..###...."],
  bread: ["..#####..",".#.....#.","#.#..#..#","#....#..#",".#.....#.",".#.#...#.",".#...#.#.",".#.....#.",".#######."],
  gift: [".##...##.",".#.#.#.#.","..#####..","#########","#...#...#","#########",".#..#..#.",".#..#..#.",".#######."],
  list: [".#######.",".#.....#.",".#.#.#.#.",".#...#.#.",".#.#.#.#.",".#...#.#.",".#.#.#.#.",".#.....#.",".#######."],
  people: ["..##.##..",".#..#..#.",".#..#..#.","..##.##..",".........","..##.##..",".#..#..#.","#...#...#","#####.###"],
  calendar: ["..#...#..",".#######.",".##...##.",".#######.",".#.....#.",".#.#.#.#.",".#.....#.",".#.....#.",".#######."],
  pin: ["..#####..",".#.....#.",".#..#..#.",".#.....#.","..#...#..","..#...#..","...#.#...","...#.#...","....#...."],
  plus: [".........","....#....","....#....","....#....",".#######.","....#....","....#....","....#....","........."],
  minus: [".........",".........",".........",".........",".#######.",".........",".........",".........","........."],
  arrow: [".........","....#....",".....#...","......#..",".########","......#..",".....#...","....#....","........."],
  down: [".........",".........",".#.....#.","..#...#..","...#.#...","....#....",".........",".........","........."],
  close: [".........",".#.....#.","..#...#..","...#.#...","....#....","...#.#...","..#...#..",".#.....#.","........."],
  check: [".........",".........",".......#.","......#..",".....#...",".#..#....","..##.....",".........","........."],
  lock: ["...###...","..#...#..","..#...#..",".#######.",".#.....#.",".#..#..#.",".#..#..#.",".#.....#.",".#######."],
  edit: [".....##..","....#..#.","...#..##.","..#..#...","..#.#....",".#.#.....",".##......",".#.......","........."],
  info: ["..#####..",".#.....#.","#...#...#","#.......#","#...#...#","#...#...#","#...#...#",".#.....#.","..#####.."],
};

export type Icon = keyof typeof glyphs;

export function PixelIcon({ name, size = 18, color = colors.pine }: { name: Icon; size?: number; color?: string }) {
  const unit = size / 9;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      {glyphs[name].flatMap((row, rowIndex) => Array.from(row.matchAll(/#+/g), (match) =>
        <View key={rowIndex + ":" + match.index} style={{
          position: "absolute", left: (match.index ?? 0) * unit, top: rowIndex * unit,
          width: match[0].length * unit, height: unit + 0.05, backgroundColor: color,
        }} />,
      ))}
    </View>
  );
}

export const roomArt = require("../assets/sala.png");
export const appIcon = require("../assets/icon.png");
const avatarArt = require("../assets/avatares.png");

export function Avatar({ sprite = 0, size = 80 }: { sprite?: number; size?: number }) {
  const cell = ((sprite % 4) + 4) % 4;
  return (
    <View accessible={false} style={{ width: size, height: size, overflow: "hidden" }}>
      <Image accessible={false} source={avatarArt} resizeMode="stretch" fadeDuration={0} style={{
        position: "absolute", width: size * 2, height: size * 2,
        left: -(cell % 2) * size, top: -Math.floor(cell / 2) * size,
      }} />
    </View>
  );
}

export function Button({ title, icon, variant = "primary", style, disabled, ...props }: Omit<PressableProps, "style"> & {
  title: string;
  icon?: Icon;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  style?: StyleProp<ViewStyle>;
}) {
  const solid = variant === "primary";
  const color = solid ? colors.white : variant === "danger" ? colors.red : colors.pine;
  return (
    <Pressable {...props} disabled={disabled} accessibilityRole="button" style={({ pressed }) => [
      ui.button, solid && ui.buttonPrimary, variant === "quiet" && ui.buttonQuiet,
      variant === "danger" && ui.buttonDanger, style, (pressed || disabled) && { opacity: disabled ? 0.45 : 0.73 },
    ]}>
      {icon && <PixelIcon name={icon} size={16} color={color} />}
      <Type tone="small" color={color} style={{ fontFamily: fonts.bold }}>{title}</Type>
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress, disabled }: {
  icon: Icon; label: string; onPress: () => void; disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} disabled={disabled}
    style={({ pressed }) => [ui.iconButton, icon === "plus" && ui.buttonPrimary, (pressed || disabled) && { opacity: disabled ? 0.4 : 0.72 }]}>
    <PixelIcon name={icon} color={icon === "plus" ? colors.white : colors.pine} />
  </Pressable>;
}

export function Badge({ children, warm = false }: { children: ReactNode; warm?: boolean }) {
  return <View style={[ui.badge, warm && { backgroundColor: colors.biscuit }]}>
    <View style={[ui.dot, { backgroundColor: warm ? colors.gold : "#4F7444" }]} />
    <Type tone="small" color={warm ? "#75471B" : colors.pine} style={{ fontSize: 12, lineHeight: 16 }}>{children}</Type>
  </View>;
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  const [active, setActive] = useState(false);
  return <View style={{ gap: 6 }}>
    <Type tone="small" style={{ fontFamily: fonts.bold }}>{label}</Type>
    <TextInput
      placeholderTextColor="#867760" selectionColor="#A5B29B" accessibilityLabel={label}
      {...props}
      onFocus={(event) => { setActive(true); props.onFocus?.(event); }}
      onBlur={(event) => { setActive(false); props.onBlur?.(event); }}
      style={[ui.input, active && { borderColor: colors.pine }, props.multiline && ui.multiline, props.style]}
    />
    {hint && <Type tone="small" color={colors.muted}>{hint}</Type>}
  </View>;
}

export function Feedback({ message, success = false }: { message: string; success?: boolean }) {
  if (!message) return null;
  return <View accessibilityLiveRegion="polite" style={[ui.feedback, success && { backgroundColor: colors.faintPine }]}>
    <Type tone="small" color={success ? colors.pine : "#813527"}>{message}</Type>
  </View>;
}

export function Busy({ label = "Cargando la reunión…" }: { label?: string }) {
  return <View style={ui.busy}>
    <ActivityIndicator color={colors.pine} />
    <Type tone="small" color={colors.muted}>{label}</Type>
  </View>;
}

export function Dialog({ title, subtitle, children, onClose }: {
  title: string; subtitle?: string; children: ReactNode; onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return <Modal transparent animationType="fade" visible onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={ui.modalHost}>
      <Pressable accessible={false} onPress={onClose} style={StyleSheet.absoluteFill} />
      <View accessibilityViewIsModal style={[ui.dialog, { marginTop: Math.max(insets.top, 12), marginBottom: Math.max(insets.bottom, 12) }]}>
        <View style={ui.dialogHeader}>
          <View style={{ flex: 1, gap: 5 }}>
            <Type accessibilityRole="header" tone="section">{title}</Type>
            {subtitle && <Type tone="small" color={colors.muted}>{subtitle}</Type>}
          </View>
          <IconButton icon="close" label="Cerrar" onPress={onClose} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.dialogBody}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}

export function PageTitle({ title, compact, action }: {
  title: string; compact?: boolean; action?: ReactNode;
}) {
  return <View style={[ui.pageTitle, compact && { gap: 8 }]}>
    <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 6 }}>
      <Type accessibilityRole="header" tone="title" style={compact && { fontSize: 31, lineHeight: 35 }}>{title}</Type>
    </View>
    {action}
  </View>;
}

export function useSubmission() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  async function run(task: () => Promise<void>, successMessage = "") {
    setBusy(true);
    setMessage("");
    setSuccess(false);
    try {
      await task();
      setSuccess(true);
      setMessage(successMessage);
      return true;
    } catch (error) {
      setMessage(errorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, setMessage, success, run };
}

export const ui = StyleSheet.create({
  pageTitle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 16 },
  panel: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 20, gap: 13 },
  divider: { height: 1, backgroundColor: colors.border },
  button: {
    minHeight: 44, paddingVertical: 10, paddingHorizontal: 14, gap: 8, alignItems: "center",
    justifyContent: "center", flexDirection: "row", borderRadius: 9,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
  },
  buttonPrimary: { backgroundColor: colors.pine, borderColor: colors.darkPine, borderBottomWidth: 2 },
  buttonQuiet: { backgroundColor: "transparent", borderColor: "transparent" },
  buttonDanger: { borderColor: "#D8B8A8", backgroundColor: colors.rose },
  iconButton: {
    alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 12,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card,
  },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, alignSelf: "flex-start",
    flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: colors.faintPine },
  dot: { width: 6, height: 6, borderRadius: 3 },
  input: {
    minHeight: 48, minWidth: 0, backgroundColor: "#FFFEF8", borderColor: colors.border, borderRadius: 9, borderWidth: 1,
    fontFamily: fonts.regular, fontSize: 16, paddingVertical: 11, paddingHorizontal: 12, color: colors.ink,
  },
  multiline: { minHeight: 94, textAlignVertical: "top" },
  feedback: { borderRadius: 8, backgroundColor: colors.rose, paddingHorizontal: 12, paddingVertical: 9 },
  busy: { padding: 24, alignItems: "center", justifyContent: "center", gap: 10 },
  modalHost: {
    flex: 1, backgroundColor: "rgba(32,26,23,0.59)", paddingHorizontal: 16,
    alignItems: "center", justifyContent: "center",
  },
  dialog: {
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1,
    borderRadius: 16, width: "100%", maxWidth: 540, maxHeight: "88%", overflow: "hidden",
  },
  dialogHeader: {
    flexDirection: "row", paddingVertical: 17, paddingHorizontal: 20, gap: 12,
    borderBottomWidth: 1, borderColor: colors.border, alignItems: "flex-start",
  },
  dialogBody: { padding: 16, gap: 14 },
});
