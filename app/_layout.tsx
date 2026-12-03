import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../src/state/auth";
import { RestaurantProvider } from "../src/state/restaurant";
import { useRestaurant } from "../src/state/restaurant";
import { AppUpdatePrompt } from "../src/components/AppUpdatePrompt";

function RestaurantUpdateGuard() {
  const { restaurant, loading } = useRestaurant();
  const activeOrder = restaurant?.orders.some((order) => Boolean(order.remoteOrderId) && !["COMPLETED", "CANCELLED"].includes(order.status)) ?? false;
  return <AppUpdatePrompt safetyReady={!loading} safeToRestart={!loading && !activeOrder} />;
}

export default function RootLayout() {
  return <SafeAreaProvider><AuthProvider><RestaurantProvider><RestaurantUpdateGuard /><Stack screenOptions={{ headerShown: false }} /></RestaurantProvider></AuthProvider></SafeAreaProvider>;
}
