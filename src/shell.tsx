import { usePathname, useRouter } from "expo-router";
import { useState, type PropsWithChildren } from "react";
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useApp } from "./state";
import {
  appIcon, Avatar, Badge, Busy, Button, colors, Dialog, Feedback, Field,
  fonts, PixelIcon, Type, ui, useSubmission, type Icon,
} from "./ui";

const routes = [
  { to: "/", label: "Sala", icon: "home" },
  { to: "/consumo", label: "Mi consumo", icon: "cup" },
  { to: "/organizacion", label: "Organización", icon: "list" },
] as const;

function Brand({ onPress }: { onPress?: () => void }) {
  const content = <>
    <Image source={appIcon} accessibilityIgnoresInvertColors style={styles.logo} />
    <Type tone="section" style={styles.wordmark}>GimmeChocolate</Type>
  </>;
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityLabel="GimmeChocolate, ir a la sala" onPress={onPress} style={styles.brand}>{content}</Pressable>
    : <View style={styles.brand}>{content}</View>;
}

export function AppShell({ children }: PropsWithChildren) {
  const app = useApp();
  const router = useRouter();
  const path = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const compact = width < 720;
  const [profile, setProfile] = useState(false);
  const profileName = app.guest?.name ?? "Mi perfil";
  const menu = routes.filter((route) => (route.to !== "/organizacion" || app.isOrganizer) &&
    (route.to !== "/consumo" || app.guest));
  const navigation = (mobile: boolean) => <View style={mobile ? styles.bottomNav : styles.navigation}>
    {menu.map((route) => {
      const selected = path === route.to;
      return <Pressable
        key={route.to} accessibilityRole="tab" accessibilityState={{ selected }}
        accessibilityLabel={route.label} onPress={() => router.navigate(route.to)}
        style={({ pressed }) => [
          mobile ? styles.mobileTab : styles.tab,
          selected && (mobile ? styles.mobileSelected : styles.tabSelected),
          pressed && { opacity: 0.7 },
        ]}>
        <PixelIcon name={route.icon} size={mobile ? 18 : 15} color={selected ? colors.pine : colors.muted} />
        <Type tone="small" numberOfLines={1} color={selected ? colors.pine : colors.muted}
          style={selected && { fontFamily: fonts.bold }}>{route.label}</Type>
      </Pressable>;
    })}
  </View>;

  if (app.gate !== "ready" || !app.event) return <AccessScreen />;
  return <SafeAreaView edges={["top", "left", "right"]} style={styles.root}>
    <View style={styles.header}>
      <View style={[styles.headerInner, compact && { paddingHorizontal: 16, height: 62 }]}>
        <Brand onPress={() => router.navigate("/")} />
        {!compact && navigation(false)}
        <View style={styles.profileArea}>
          {!compact && app.mode === "demo" && <Badge warm>Demo local</Badge>}
          <Pressable accessibilityRole="button" accessibilityLabel={"Abrir perfil de " + profileName}
            style={({ pressed }) => [styles.profile, pressed && { opacity: 0.7 }]} onPress={() => setProfile(true)}>
            <View style={styles.profileAvatar}><Avatar sprite={app.guest?.sprite ?? 3} size={28} /></View>
            {!compact && <Type tone="small" numberOfLines={1} style={{ fontFamily: fonts.bold, maxWidth: 80 }}>{profileName}</Type>}
            <PixelIcon name="down" size={12} />
          </Pressable>
        </View>
      </View>
    </View>
    {app.syncError && <View style={styles.banner}><Feedback message={app.syncError} /></View>}
    <View style={styles.body}>{children}</View>
    {compact && <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 8) }]}>{navigation(true)}</View>}
    {profile && <ProfileDialog onClose={() => setProfile(false)} />}
  </SafeAreaView>;
}

export function Page({ children }: PropsWithChildren) {
  const compact = useWindowDimensions().width < 720;
  return <ScrollView keyboardShouldPersistTaps="handled" style={styles.body} contentContainerStyle={styles.scroll}>
    <View style={[styles.page, compact && { paddingHorizontal: 16, paddingTop: 23 }]}>{children}</View>
  </ScrollView>;
}

function ProfileDialog({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const router = useRouter();
  const form = useSubmission();

  async function select(id: string) {
    if (!app.switchDemoActor) return;
    if (await form.run(() => app.switchDemoActor!(id))) {
      onClose();
      router.replace("/");
    }
  }

  return <Dialog title="Mi perfil" onClose={onClose} subtitle={app.mode === "demo" ?
    "Cambia de invitado para probar la sala en este dispositivo." : app.email}>
    {app.mode === "demo" ? app.demoActors.map((actor) =>
      <Pressable key={actor.id} accessibilityRole="button" accessibilityLabel={"Entrar como " + actor.name}
        onPress={() => void select(actor.id)} disabled={form.busy} style={({ pressed }) =>
          [styles.actorRow, pressed && { backgroundColor: colors.biscuit }]}>
        <Avatar sprite={actor.sprite} size={37} />
        <View style={{ flex: 1 }}>
          <Type tone="card">{actor.name}</Type>
          <Type tone="small" color={colors.muted}>{actor.joinedAt === null ? "Todavía no se une" : "En la sala"}</Type>
        </View>
        <PixelIcon name={actor.id === app.guest?.id ? "check" : "arrow"} size={16} />
      </Pressable>
    ) : <Button title="Cerrar sesión" icon="arrow" variant="secondary" disabled={form.busy}
      onPress={() => void form.run(async () => { await app.authentication?.logOut(); onClose(); router.replace("/"); })} />}
    <Feedback message={form.message} success={form.success} />
  </Dialog>;
}

function AccessScreen() {
  const app = useApp();
  const form = useSubmission();
  const [mode, setMode] = useState<"signIn" | "signUp" | "reset">("signIn");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const auth = app.authentication;
  const action = mode === "signIn" ? "Entrar a la sala" : mode === "signUp" ? "Crear cuenta" : "Enviar correo";

  function submit() {
    if (!auth) return;
    if (mode === "reset") {
      void form.run(() => auth.reset(email), "Si hay una cuenta para ese correo, recibirás un enlace.");
    } else {
      void form.run(() => mode === "signIn" ? auth.signIn(email, password) : auth.signUp(email, password));
    }
  }

  const titles: Record<string, string> = {
    login: mode === "signUp" ? "Crea tu cuenta" : mode === "reset" ? "Recupera tu acceso" : "Entra a la sala",
    blocked: "Invitación pendiente",
    verify: "Verifica tu correo",
    config: "Configuración de Firebase",
  };
  return <SafeAreaView style={[styles.root, { justifyContent: "center" }]}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.accessScroll}>
      <View style={styles.accessCard}>
        <Brand />
        {app.gate === "loading" ? <Busy /> : <>
          <Type accessibilityRole="header" tone="section">{titles[app.gate] ?? "GimmeChocolate"}</Type>
          {app.gate === "login" && <>
            <Type color={colors.muted}>Usa el correo que compartiste con el organizador.</Type>
            <Field label="Correo electrónico" autoCapitalize="none" autoComplete="email"
              keyboardType="email-address" value={email} onChangeText={setEmail} />
            {mode !== "reset" && <Field label="Contraseña" secureTextEntry
              autoComplete={mode === "signUp" ? "new-password" : "current-password"}
              value={password} onChangeText={setPassword} onSubmitEditing={submit} />}
            <Button title={action} disabled={!email.trim() || (mode !== "reset" && !password) || form.busy}
              icon="arrow" onPress={submit} />
            <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
              <Button title={mode === "signIn" ? "Crear cuenta" : "Volver a iniciar sesión"} variant="quiet"
                onPress={() => { setMode(mode === "signIn" ? "signUp" : "signIn"); form.setMessage(""); }} />
              {mode === "signIn" && <Button title="Olvidé mi contraseña" variant="quiet"
                onPress={() => { setMode("reset"); form.setMessage(""); }} />}
            </View>
          </>}
          {app.gate === "verify" && <>
            <Type>Abre el enlace de verificación enviado a {app.email}. Luego vuelve aquí para entrar a la sala.</Type>
            <Button title="Ya verifiqué mi correo" icon="check" disabled={form.busy}
              onPress={() => void form.run(() => auth!.recheck())} />
            <Button title="Reenviar correo" variant="secondary" disabled={form.busy}
              onPress={() => void form.run(() => auth!.resend(), "Correo de verificación enviado.")} />
          </>}
          {app.gate === "blocked" && <>
            <Type>La reunión requiere una invitación activa para {app.email}. Pídele al organizador que revise el correo registrado.</Type>
            <Button title="Revisar acceso" disabled={form.busy}
              onPress={() => void form.run(() => auth!.recheck())} />
          </>}
          {app.gate === "config" && <Type>Revisa las variables de Firebase descritas en el README del proyecto.</Type>}
          {(app.gate === "verify" || app.gate === "blocked") &&
            <Button title="Usar otro correo" variant="quiet" disabled={form.busy}
              onPress={() => void form.run(() => auth!.logOut())} />}
          <Feedback message={form.message || app.syncError} success={form.success && Boolean(form.message)} />
        </>}
      </View>
    </ScrollView>
  </SafeAreaView>;
}

export function AccentIcon({ icon, warm = false }: { icon: Icon; warm?: boolean }) {
  return <View style={[styles.accentIcon, { backgroundColor: warm ? colors.biscuit : colors.faintPine }]}>
    <PixelIcon name={icon} size={22} color={warm ? "#8C5523" : colors.pine} />
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: { backgroundColor: colors.card, borderBottomWidth: 1, borderColor: colors.border, zIndex: 2 },
  headerInner: { height: 71, maxWidth: 1220, width: "100%", paddingHorizontal: 32, marginHorizontal: "auto",
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  brand: { flexDirection: "row", gap: 9, alignItems: "center", flexShrink: 0 },
  logo: { width: 39, height: 39, borderRadius: 9 },
  wordmark: { fontSize: 25, lineHeight: 28 },
  navigation: { flexDirection: "row", gap: 5 },
  tab: { borderRadius: 8, flexDirection: "row", gap: 7, alignItems: "center", minHeight: 40, paddingHorizontal: 10 },
  tabSelected: { backgroundColor: colors.faintPine },
  profileArea: { flexDirection: "row", alignItems: "center", gap: 14 },
  profile: { flexDirection: "row", alignItems: "center", gap: 7, padding: 4, minHeight: 44 },
  profileAvatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.biscuit, alignItems: "center", justifyContent: "center" },
  body: { flex: 1 },
  banner: { paddingHorizontal: 15, marginTop: 6 },
  scroll: { flexGrow: 1 },
  page: { width: "100%", maxWidth: 1220, paddingHorizontal: 32, paddingTop: 30, paddingBottom: 38, alignSelf: "center" },
  bottom: { paddingTop: 6, paddingHorizontal: 14, backgroundColor: colors.card, borderTopWidth: 1, borderColor: colors.border },
  bottomNav: { flexDirection: "row", gap: 6, justifyContent: "center" },
  mobileTab: { flex: 1, minHeight: 49, alignItems: "center", justifyContent: "center", gap: 4, borderRadius: 8, paddingHorizontal: 3 },
  mobileSelected: { backgroundColor: colors.faintPine },
  accessScroll: { flexGrow: 1, padding: 22, justifyContent: "center", alignItems: "center" },
  accessCard: { ...ui.panel, width: "100%", maxWidth: 460, padding: 24, gap: 16 },
  actorRow: { flexDirection: "row", gap: 12, alignItems: "center", backgroundColor: colors.paper, padding: 10,
    borderRadius: 10, borderWidth: 1, borderColor: colors.border },
  accentIcon: { width: 43, height: 43, alignItems: "center", justifyContent: "center", borderRadius: 10 },
});
