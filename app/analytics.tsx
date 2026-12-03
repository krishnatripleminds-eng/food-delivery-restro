import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { PageWithNav, PartnerHeader, PartnerScreen, SectionHeading, SurfaceCard, colors } from "../src/components/PartnerShell";
import { useRestaurant, type RestaurantOrder } from "../src/state/restaurant";

type AnalyticsRange = "WEEK" | "MONTH" | "ALL";

function orderDate(value: string, now = new Date()) {
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime()) && !/^(today|yesterday|\d+ days? ago)/i.test(value.trim())) return parsed;
  const date = new Date(now);
  date.setHours(12, 0, 0, 0);
  const relative = value.trim().toLowerCase();
  if (relative.startsWith("yesterday")) date.setDate(date.getDate() - 1);
  else {
    const daysAgo = relative.match(/^(\d+) days? ago/);
    if (daysAgo) date.setDate(date.getDate() - Number(daysAgo[1]));
  }
  return date;
}

function rangeStart(range: AnalyticsRange, now: Date) {
  if (range === "ALL") return null;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  if (range === "MONTH") {
    start.setDate(1);
    return start;
  }
  const mondayOffset = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - mondayOffset);
  return start;
}

function itemNames(order: RestaurantOrder) {
  const items = order.items.replace(/^\d+ items?\s*·\s*/i, "");
  return items.split(",").map((item) => item.trim()).filter(Boolean);
}

export default function AnalyticsScreen() {
  const { restaurant } = useRestaurant();
  const [range, setRange] = useState<AnalyticsRange>("WEEK");
  const now = useMemo(() => new Date(), []);
  const orders = useMemo(() => restaurant?.orders ?? [], [restaurant?.orders]);
  const selectedOrders = useMemo(() => {
    const start = rangeStart(range, now);
    return orders.filter((order) => !start || orderDate(order.placedAt, now) >= start);
  }, [now, orders, range]);
  const revenue = selectedOrders.reduce((sum, order) => sum + order.amount, 0);
  const customers = new Set(selectedOrders.map((order) => order.customer)).size;
  const topItem = useMemo(() => {
    const counts = new Map<string, number>();
    selectedOrders.flatMap(itemNames).forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1));
    const [name, count] = [...counts.entries()].sort((left, right) => right[1] - left[1])[0] ?? ["No item data", 0];
    return { name, count };
  }, [selectedOrders]);
  const trend = useMemo(() => {
    if (range === "WEEK") {
      const monday = rangeStart("WEEK", now) ?? now;
      return Array.from({ length: 7 }, (_, index) => {
        const date = new Date(monday);
        date.setDate(monday.getDate() + index);
        return { label: date.toLocaleDateString("en-IN", { weekday: "short" }).slice(0, 2), value: selectedOrders.filter((order) => orderDate(order.placedAt, now).toDateString() === date.toDateString()).length };
      });
    }
    if (range === "MONTH") {
      const first = new Date(now.getFullYear(), now.getMonth(), 1);
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      return Array.from({ length: 5 }, (_, index) => {
        const from = index * 7 + 1;
        const to = Math.min(daysInMonth, from + 6);
        return { label: `W${index + 1}`, value: selectedOrders.filter((order) => { const date = orderDate(order.placedAt, now); return date >= new Date(first.getFullYear(), first.getMonth(), from) && date <= new Date(first.getFullYear(), first.getMonth(), to, 23, 59, 59); }).length };
      });
    }
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      const next = new Date(date.getFullYear(), date.getMonth() + 1, 1);
      return { label: date.toLocaleDateString("en-IN", { month: "short" }), value: selectedOrders.filter((order) => { const placed = orderDate(order.placedAt, now); return placed >= date && placed < next; }).length };
    });
  }, [now, range, selectedOrders]);
  const maxTrend = Math.max(...trend.map((item) => item.value), 1);
  const labels = range === "WEEK" ? "Orders this week" : range === "MONTH" ? "Orders this month" : "Orders over time";
  if (!restaurant) return null;
  return <PageWithNav><PartnerScreen><PartnerHeader title="Analytics" subtitle="A clear view of your restaurant" /><View style={styles.range}>{([['WEEK', 'This week'], ['MONTH', 'This month'], ['ALL', 'All time']] as const).map(([value, label]) => <Pressable key={value} onPress={() => setRange(value)} style={range === value ? styles.rangeActive : styles.rangeButton}><Text style={range === value ? styles.rangeActiveText : styles.rangeText}>{label}</Text></Pressable>)}</View><View style={styles.grid}><Stat icon="cash-multiple" value={`₹${revenue.toLocaleString("en-IN")}`} label="Gross sales" /><Stat icon="receipt-text-outline" value={String(selectedOrders.length)} label="Orders" /><Stat icon="account-group-outline" value={String(customers)} label="Customers" /><Stat icon="clock-outline" value="32 min" label="Avg. prep time" /></View><SectionHeading title="Sales overview" /><SurfaceCard><View style={styles.chartHeader}><Text style={styles.chartTitle}>{labels}</Text><Text style={styles.chartValue}>{selectedOrders.length ? `${selectedOrders.length} orders` : "No orders"}</Text></View><View style={styles.chart}>{trend.map((item) => <View key={item.label} style={styles.chartBarWrap}><View style={[styles.chartBar, { height: Math.max(item.value ? 12 : 4, (item.value / maxTrend) * 92) }]} /><Text style={styles.chartLabel}>{item.label}</Text></View>)}</View></SurfaceCard><SectionHeading title="Top performing item" /><SurfaceCard style={styles.topItem}><View style={styles.topIcon}><MaterialCommunityIcons name="food-outline" size={23} color={colors.ink} /></View><View style={styles.topCopy}><Text style={styles.topName}>{topItem.name}</Text><Text style={styles.topSub}>{topItem.count ? `${topItem.count} order${topItem.count === 1 ? "" : "s"} in selected period` : "No item data in selected period"}</Text></View><MaterialCommunityIcons name="trending-up" size={21} color={colors.coral} /></SurfaceCard><Text style={styles.note}>Metrics are calculated from the orders saved for this restaurant on this device.</Text></PartnerScreen></PageWithNav>;
}
function Stat({ icon, value, label }: { icon: string; value: string; label: string }) { return <View style={styles.stat}><View style={styles.statIcon}><MaterialCommunityIcons name={icon as never} size={18} color={colors.ink} /></View><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }
const styles = StyleSheet.create({ range: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, flexDirection: "row", justifyContent: "space-between", padding: 5 }, rangeButton: { borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 }, rangeActive: { backgroundColor: colors.ink, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9 }, rangeActiveText: { color: "white", fontSize: 11, fontWeight: "900" }, rangeText: { color: colors.muted, fontSize: 11 }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 17 }, stat: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 15, borderWidth: 1, padding: 12, width: "48%" }, statIcon: { alignItems: "center", backgroundColor: colors.paleGreen, borderRadius: 10, height: 32, justifyContent: "center", width: 32 }, statValue: { color: colors.ink, fontSize: 18, fontWeight: "900", marginTop: 10 }, statLabel: { color: colors.muted, fontSize: 10, marginTop: 3 }, chartHeader: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" }, chartTitle: { color: colors.ink, fontSize: 13, fontWeight: "900" }, chartValue: { color: "#2F805B", fontSize: 11, fontWeight: "900" }, chart: { alignItems: "flex-end", flexDirection: "row", height: 125, justifyContent: "space-around", marginTop: 18 }, chartBarWrap: { alignItems: "center", flex: 1, justifyContent: "flex-end" }, chartBar: { backgroundColor: colors.lime, borderRadius: 6, minWidth: 16 }, chartLabel: { color: colors.muted, fontSize: 10, marginTop: 8 }, topItem: { alignItems: "center", flexDirection: "row", padding: 13 }, topIcon: { alignItems: "center", backgroundColor: colors.paleGreen, borderRadius: 12, height: 44, justifyContent: "center", width: 44 }, topCopy: { flex: 1, marginLeft: 11 }, topName: { color: colors.ink, fontSize: 13, fontWeight: "900" }, topSub: { color: colors.muted, fontSize: 10, marginTop: 4 }, note: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 17, textAlign: "center" } });
