import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";
import { useAuth } from "../src/state/auth";
import { useRestaurant } from "../src/state/restaurant";

export default function Entry() { const auth = useAuth(); const restaurant = useRestaurant(); if (auth.loading || (auth.user && restaurant.loading)) return <View style={{ alignItems: "center", backgroundColor: "#F5F2EA", flex: 1, justifyContent: "center" }}><ActivityIndicator color="#E85D3F" /></View>; return <Redirect href={auth.user ? restaurant.restaurant ? "/dashboard" : "/onboarding" : "/login"} />; }
