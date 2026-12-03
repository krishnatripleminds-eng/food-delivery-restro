import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { type ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewProps } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRestaurant } from "../state/restaurant";

export const colors = {
  canvas: "#F5F2EA",
  surface: "#FFFDF8",
  ink: "#123D32",
  dark: "#17211C",
  muted: "#718078",
  lime: "#C9EE62",
  coral: "#E85D3F",
  line: "#E2E1D6",
  paleGreen: "#E8F4C5",
  paleCoral: "#FCE6DE",
};

export function PartnerScreen({ children, scroll = true, contentContainerStyle }: { children: ReactNode; scroll?: boolean; contentContainerStyle?: ScrollViewProps["contentContainerStyle"] }) {
  const content = scroll ? <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, contentContainerStyle]} keyboardShouldPersistTaps="handled">{children}</ScrollView> : <View style={[styles.content, contentContainerStyle]}>{children}</View>;
  return <SafeAreaView edges={["top", "left", "right"]} style={styles.safe}>{content}</SafeAreaView>;
}

export function PartnerHeader({ title, subtitle, back = false, action }: { title: string; subtitle?: string; back?: boolean; action?: ReactNode }) {
  return <View style={styles.header}>{<Pressable accessibilityRole="button" onPress={() => back ? router.back() : router.push("/settings")} style={styles.headerButton}>{<MaterialCommunityIcons name={back ? "arrow-left" : "cog-outline"} size={22} color={colors.ink} />}</Pressable>}<View style={styles.headerCopy}><Text style={styles.headerTitle}>{title}</Text>{subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}</View>{action ?? <View style={styles.headerButton} />}</View>;
}

const navItems = [
  { label: "Overview", icon: "view-dashboard-outline", path: "/dashboard" },
  { label: "Orders", icon: "receipt-text-outline", path: "/orders" },
  { label: "Menu", icon: "silverware-fork-knife", path: "/menu" },
  { label: "More", icon: "dots-horizontal", path: "/more" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  const { restaurant } = useRestaurant();
  return <View style={styles.nav}>{navItems.map((item) => { const active = pathname === item.path || (item.path === "/more" && ["/reviews", "/analytics", "/profile", "/settings", "/notifications", "/delivery", "/tracking"].includes(pathname)); return <Pressable key={item.path} onPress={() => router.push(item.path)} style={[styles.navItem, active && styles.navItemActive]}><MaterialCommunityIcons name={item.icon as never} size={21} color={active ? colors.ink : "#809087"} /><Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>{item.label === "Orders" && restaurant?.orders.some((order) => order.status === "NEW") ? <View style={styles.navDot} /> : null}</Pressable>; })}</View>;
}

export function PageWithNav({ children }: { children: ReactNode }) {
  return <View style={styles.page}><View style={styles.pageBody}>{children}</View><BottomNav /></View>;
}

export function SectionHeading({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Pressable onPress={onAction}><Text style={styles.sectionAction}>{action}</Text></Pressable> : null}</View>;
}

export function SurfaceCard({ children, style }: { children: ReactNode; style?: object }) { return <View style={[styles.card, style]}>{children}</View>; }

export function StatusPill({ status }: { status: string }) {
  const labels: Record<string, string> = { NEW: "New", ACCEPTED: "Confirmed", PREPARING: "Preparing", READY: "Ready for pickup", PICKED_UP: "Picked up", OUT_FOR_DELIVERY: "Out for delivery", COMPLETED: "Completed", CANCELLED: "Cancelled" };
  const active = status === "NEW" || status === "ACCEPTED" || status === "PREPARING";
  return <View style={[styles.pill, active ? styles.pillActive : status === "COMPLETED" ? styles.pillDone : status === "CANCELLED" ? styles.pillCancelled : styles.pillNeutral]}><Text style={styles.pillText}>{labels[status] ?? status}</Text></View>;
}

export function EmptyState({ icon, title, copy }: { icon: string; title: string; copy: string }) { return <View style={styles.empty}><View style={styles.emptyIcon}><MaterialCommunityIcons name={icon as never} size={24} color={colors.ink} /></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyCopy}>{copy}</Text></View>; }

const styles = StyleSheet.create({
  safe: { backgroundColor: colors.canvas, flex: 1 },
  page: { backgroundColor: colors.canvas, flex: 1 },
  pageBody: { flex: 1 },
  content: { padding: 20, paddingBottom: 116 },
  header: { alignItems: "center", flexDirection: "row", gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  headerButton: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, height: 42, justifyContent: "center", width: 42 },
  headerCopy: { flex: 1 },
  headerTitle: { color: colors.ink, fontSize: 23, fontWeight: "900" },
  headerSubtitle: { color: colors.muted, fontSize: 12, marginTop: 3 },
  nav: { backgroundColor: colors.ink, borderTopLeftRadius: 23, borderTopRightRadius: 23, bottom: 0, flexDirection: "row", justifyContent: "space-around", left: 0, paddingBottom: 13, paddingHorizontal: 10, paddingTop: 10, position: "absolute", right: 0 },
  navItem: { alignItems: "center", borderRadius: 16, minWidth: 72, paddingHorizontal: 13, paddingVertical: 8, position: "relative" },
  navItemActive: { backgroundColor: colors.lime },
  navLabel: { color: "#C0CBC4", fontSize: 10, fontWeight: "700", marginTop: 3 },
  navLabelActive: { color: colors.ink },
  navDot: { backgroundColor: colors.coral, borderColor: colors.ink, borderRadius: 5, borderWidth: 2, height: 10, position: "absolute", right: 13, top: 5, width: 10 },
  sectionHeading: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 10, marginTop: 25 },
  sectionTitle: { color: colors.dark, fontSize: 17, fontWeight: "900" },
  sectionAction: { color: colors.coral, fontSize: 12, fontWeight: "900" },
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, padding: 16 },
  pill: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  pillActive: { backgroundColor: colors.paleGreen },
  pillDone: { backgroundColor: "#E8EFEA" },
  pillCancelled: { backgroundColor: "#F7DDD5" },
  pillNeutral: { backgroundColor: "#F0EEE6" },
  pillText: { color: colors.ink, fontSize: 10, fontWeight: "900" },
  empty: { alignItems: "center", backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, padding: 28 },
  emptyIcon: { alignItems: "center", backgroundColor: colors.paleGreen, borderRadius: 26, height: 52, justifyContent: "center", width: 52 },
  emptyTitle: { color: colors.ink, fontSize: 16, fontWeight: "900", marginTop: 12 },
  emptyCopy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5, textAlign: "center" },
});
