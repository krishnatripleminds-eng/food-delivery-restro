import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useAuth } from "./auth";
import { partnerApi, type PartnerMenu, type PartnerMenuItem, type PartnerOrder, type PartnerRestaurant } from "../services/partner-api";

export const ONBOARDING_KEY = "mealora.restaurant.onboarding";
const DATA_KEY = "mealora.restaurant.workspace";

export type RestaurantStatus = "SUBMITTED" | "LIVE";
export type OperationalStatus = "OPEN" | "CLOSED" | "PAUSED" | "TEMPORARILY_UNAVAILABLE";
export type OrderStatus = "NEW" | "ACCEPTED" | "PREPARING" | "READY" | "PICKED_UP" | "OUT_FOR_DELIVERY" | "COMPLETED" | "CANCELLED";

export type RestaurantDraft = {
  restaurantName: string;
  ownerName: string;
  phone: string;
  city: string;
  address: string;
  cuisine: string;
  fssaiNumber: string;
  panNumber: string;
  gstNumber: string;
  bankAccount: string;
  ifsc: string;
  restaurantPhoto?: string;
  menuPhoto?: string;
  fssaiDocument?: string;
  panDocument?: string;
};

export type MenuItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  available: boolean;
  image?: string;
  itemType?: "food" | "beverage";
  foodType?: "veg" | "non-veg";
  beverageType?: "alcoholic" | "non-alcoholic";
  ingredients?: string;
  allergens?: string;
  dietaryTags?: string[];
  portionSize?: string;
  prepTime?: string;
  modifiers?: string;
};

export type RestaurantOrder = {
  id: string;
  remoteOrderId?: string;
  orderNumber?: string;
  customer: string;
  items: string;
  amount: number;
  placedAt: string;
  status: OrderStatus;
  deliveryType: "Delivery" | "Pickup";
  deliveryPartnerId?: string;
  deliveryAddress?: string;
  customerLocation?: { latitude: number; longitude: number };
};

export type DeliveryPartner = {
  id: string;
  code: string;
  name: string;
  phone: string;
  vehicle: string;
  rating: number;
  distanceKm: number;
  available: boolean;
  lastSeen: string;
};

export type ServiceLocation = {
  latitude: number;
  longitude: number;
  label: string;
  updatedAt: string;
};

export type BusinessHoursMode = "AUTO" | "MANUAL";
export type BusinessHoursSlot = { start: string; end: string; deliveryDelayMinutes?: number };
export type PeakHoursSlot = { start: string; end: string; deliveryDelayMinutes: number; description: string };
export type BusinessDay = { closed?: boolean; slots: BusinessHoursSlot[]; peakSlots: PeakHoursSlot[] };
export type BusinessDayKey = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
export type BusinessHours = { mode: BusinessHoursMode } & { [Day in BusinessDayKey]: BusinessDay };

export function defaultBusinessHours(): BusinessHours {
  return {
    mode: "AUTO",
    monday: { slots: [{ start: "10:00", end: "23:00" }], peakSlots: [{ start: "19:00", end: "21:30", deliveryDelayMinutes: 20, description: "Dinner rush may add extra preparation and delivery time." }] },
    tuesday: { slots: [{ start: "10:00", end: "23:00" }], peakSlots: [{ start: "19:00", end: "21:30", deliveryDelayMinutes: 20, description: "Dinner rush may add extra preparation and delivery time." }] },
    wednesday: { slots: [{ start: "10:00", end: "23:00" }], peakSlots: [{ start: "19:00", end: "21:30", deliveryDelayMinutes: 20, description: "Dinner rush may add extra preparation and delivery time." }] },
    thursday: { slots: [{ start: "10:00", end: "23:00" }], peakSlots: [{ start: "19:00", end: "21:30", deliveryDelayMinutes: 20, description: "Dinner rush may add extra preparation and delivery time." }] },
    friday: { slots: [{ start: "10:00", end: "23:30" }], peakSlots: [{ start: "19:00", end: "22:00", deliveryDelayMinutes: 30, description: "Friday dinner rush may add extra preparation and delivery time." }] },
    saturday: { slots: [{ start: "10:00", end: "23:30" }], peakSlots: [{ start: "19:00", end: "22:00", deliveryDelayMinutes: 30, description: "Weekend rush may add extra preparation and delivery time." }] },
    sunday: { slots: [{ start: "10:00", end: "22:30" }], peakSlots: [{ start: "12:30", end: "14:30", deliveryDelayMinutes: 20, description: "Lunch rush may add extra preparation and delivery time." }] },
  };
}

export type RestaurantReview = {
  id: string;
  customer: string;
  rating: number;
  comment: string;
  date: string;
  replied: boolean;
};

export type RestaurantWorkspace = RestaurantDraft & {
  remoteRestaurantId?: string;
  remoteSlug?: string;
  status: RestaurantStatus;
  operationalStatus: OperationalStatus;
  menu: MenuItem[];
  orders: RestaurantOrder[];
  reviews: RestaurantReview[];
  notifications: number;
  deliveryPartners: DeliveryPartner[];
  serviceAreaRadiusKm: number;
  serviceLocation: ServiceLocation | null;
  businessHours: BusinessHours;
};

const starterMenu: MenuItem[] = [
  { id: "menu-1", name: "Signature Paneer Bowl", category: "Main course", description: "Smoky paneer, grains, greens and house dressing.", price: 289, available: true, itemType: "food", foodType: "veg", ingredients: "Paneer, brown rice, greens, house dressing", allergens: "Milk, sesame", dietaryTags: ["Vegetarian"], portionSize: "Serves 1", prepTime: "20–25 min" },
  { id: "menu-2", name: "Avocado Quinoa Power Bowl", category: "Healthy bowls", description: "Fresh avocado, quinoa, edamame and sesame dressing.", price: 329, available: true, itemType: "food", foodType: "veg", ingredients: "Avocado, quinoa, edamame, vegetables", allergens: "Soy, sesame", dietaryTags: ["Vegan", "Gluten-free"], portionSize: "Serves 1", prepTime: "15–20 min" },
  { id: "menu-3", name: "Classic Masala Fries", category: "Sides", description: "Crisp fries tossed in our signature masala.", price: 149, available: false, itemType: "food", foodType: "veg", ingredients: "Potato, spice blend", allergens: "May contain gluten", dietaryTags: ["Vegetarian"], portionSize: "Serves 1", prepTime: "10–15 min" },
];

const starterOrders: RestaurantOrder[] = [
  { id: "#ML-1042", customer: "Aarav Sharma", items: "2 items · Paneer Bowl, Masala Fries", amount: 438, placedAt: "Today, 12:32 PM", status: "NEW", deliveryType: "Delivery", deliveryAddress: "14th Main, HSR Layout", customerLocation: { latitude: 12.9116, longitude: 77.6389 } },
  { id: "#ML-1041", customer: "Diya Mehta", items: "1 item · Avocado Quinoa Power Bowl", amount: 329, placedAt: "Today, 12:18 PM", status: "PREPARING", deliveryType: "Delivery", deliveryPartnerId: "partner-1", deliveryAddress: "Koramangala 5th Block", customerLocation: { latitude: 12.9352, longitude: 77.6245 } },
  { id: "#ML-1038", customer: "Kabir Rao", items: "3 items · Family meal", amount: 704, placedAt: "Yesterday, 8:44 PM", status: "COMPLETED", deliveryType: "Pickup" },
];

const starterPartners: DeliveryPartner[] = [
  { id: "partner-1", code: "ML-4821", name: "Ravi Kumar", phone: "+91 98••• 4216", vehicle: "Bike · KA 05 Q 7142", rating: 4.8, distanceKm: 1.4, available: true, lastSeen: "Active now" },
  { id: "partner-2", code: "ML-3176", name: "Sahil Ahmed", phone: "+91 97••• 0839", vehicle: "Bike · KA 03 M 2281", rating: 4.7, distanceKm: 2.8, available: true, lastSeen: "Active now" },
  { id: "partner-3", code: "ML-9055", name: "Neeraj P.", phone: "+91 99••• 6110", vehicle: "Scooter · KA 01 R 9550", rating: 4.6, distanceKm: 5.2, available: false, lastSeen: "12 min ago" },
];

const starterReviews: RestaurantReview[] = [
  { id: "review-1", customer: "Nisha K.", rating: 5, comment: "Everything was fresh and packed beautifully. The bowl was delicious.", date: "Today", replied: false },
  { id: "review-2", customer: "Rohan S.", rating: 4, comment: "Good portions and quick delivery. Would order again.", date: "Yesterday", replied: true },
  { id: "review-3", customer: "Meera P.", rating: 5, comment: "Loved the dressing and the packaging. Very thoughtful.", date: "2 days ago", replied: false },
];

export function createWorkspace(draft: RestaurantDraft, status: RestaurantStatus = "SUBMITTED"): RestaurantWorkspace {
  return { ...draft, status, operationalStatus: "OPEN", menu: starterMenu, orders: starterOrders, reviews: starterReviews, notifications: 2, deliveryPartners: starterPartners, serviceAreaRadiusKm: 5, serviceLocation: null, businessHours: defaultBusinessHours() };
}

function normalizeWorkspace(value: RestaurantWorkspace): RestaurantWorkspace {
  return { ...value, operationalStatus: value.operationalStatus ?? "OPEN", deliveryPartners: value.deliveryPartners ?? starterPartners, serviceAreaRadiusKm: value.serviceAreaRadiusKm ?? 5, serviceLocation: value.serviceLocation ?? null, businessHours: value.businessHours ?? defaultBusinessHours() };
}

function remoteDietaryType(item: Omit<MenuItem, "id">) {
  if (item.itemType === "beverage") return item.beverageType === "alcoholic" ? "ALCOHOLIC" : "NON_ALCOHOLIC";
  return item.foodType === "non-veg" ? "NON_VEG" : "VEG";
}

function remoteServingUnit(item: Omit<MenuItem, "id">) {
  const portion = item.portionSize?.toLowerCase() ?? "";
  if (item.itemType === "beverage") return "GLASS";
  if (portion.includes("kg")) return "KG";
  if (portion.includes("bowl") || item.category.toLowerCase().includes("bowl")) return "BOWL";
  if (portion.includes("piece") || portion.includes("pc")) return "PIECE";
  return "PLATE";
}

function isRemoteImage(value?: string) {
  return Boolean(value && /^https?:\/\//i.test(value));
}

function remoteItemPayload(item: Omit<MenuItem, "id">, categoryId: string) {
  return {
    categoryId,
    name: item.name.trim(),
    description: item.description.trim() || null,
    imageUrl: isRemoteImage(item.image) ? item.image : null,
    priceMinor: Math.round(item.price * 100),
    currency: "INR",
    dietaryType: remoteDietaryType(item),
    servingUnit: remoteServingUnit(item),
    customizationOptions: [],
    availability: item.available ? "AVAILABLE" : "UNAVAILABLE",
  };
}

function localItem(item: PartnerMenuItem, category: string): MenuItem {
  const isBeverage = item.dietaryType === "ALCOHOLIC" || item.dietaryType === "NON_ALCOHOLIC";
  return {
    id: item.id,
    name: item.name,
    category,
    description: item.description ?? "",
    price: item.priceMinor / 100,
    available: item.availability === "AVAILABLE",
    image: item.imageUrl ?? undefined,
    itemType: isBeverage ? "beverage" : "food",
    foodType: item.dietaryType === "NON_VEG" ? "non-veg" : "veg",
    beverageType: item.dietaryType === "ALCOHOLIC" ? "alcoholic" : "non-alcoholic",
    portionSize: item.servingUnit,
  };
}

function localMenu(menu: PartnerMenu) {
  return menu.categories.flatMap((category) => category.items.map((item) => localItem(item, category.name)));
}

function slugFor(name: string, uid: string) {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "restaurant";
  return `${base}-${uid.slice(0, 8)}`;
}

function localOrder(order: PartnerOrder): RestaurantOrder {
  const status: OrderStatus = order.status === "PLACED" ? "NEW" : order.status === "READY_FOR_PICKUP" || order.status === "ASSIGNED" ? "READY" : order.status === "DELIVERED" ? "COMPLETED" : order.status === "REJECTED" || order.status === "CANCELLED" ? "CANCELLED" : order.status as OrderStatus;
  return {
    id: order.orderNumber,
    remoteOrderId: order.id,
    orderNumber: order.orderNumber,
    customer: order.deliveryAddress?.recipientName ?? "Customer",
    items: order.items.map((item) => `${item.quantity} × ${item.name}`).join(", "),
    amount: Math.round(order.totals.finalTotalMinor / 100),
    placedAt: order.placedAt,
    status,
    deliveryType: "Delivery",
    deliveryAddress: [order.deliveryAddress?.addressLine1, order.deliveryAddress?.city].filter(Boolean).join(", "),
  };
}

type RestaurantValue = {
  restaurant: RestaurantWorkspace | null;
  loading: boolean;
  syncStatus: "local" | "syncing" | "synced" | "offline";
  syncMessage: string;
  saveOnboarding: (draft: RestaurantDraft) => Promise<void>;
  updateRestaurant: (updates: Partial<RestaurantWorkspace>) => Promise<void>;
  addMenuItem: (item: Omit<MenuItem, "id">) => Promise<void>;
  updateMenuItem: (id: string, item: Omit<MenuItem, "id">) => Promise<void>;
  toggleMenuItem: (id: string) => Promise<void>;
  updateOrderStatus: (id: string, status: OrderStatus) => Promise<void>;
  assignDeliveryPartner: (orderId: string, partnerId: string) => Promise<void>;
  updateDeliverySettings: (updates: { serviceAreaRadiusKm?: number; serviceLocation?: ServiceLocation | null }) => Promise<void>;
  markReviewReplied: (id: string) => Promise<void>;
  clearNotifications: () => Promise<void>;
  refreshMenu: () => Promise<void>;
  syncNow: () => Promise<void>;
  reload: () => Promise<void>;
};

const RestaurantContext = createContext<RestaurantValue | null>(null);

export function RestaurantProvider({ children }: { children: ReactNode }) {
  const { user, getIdToken } = useAuth();
  const [restaurant, setRestaurant] = useState<RestaurantWorkspace | null>(null);
  const [loading, setLoading] = useState(Boolean(user));
  const [syncStatus, setSyncStatus] = useState<RestaurantValue["syncStatus"]>("local");
  const [syncMessage, setSyncMessage] = useState("");

  const persist = useCallback(async (next: RestaurantWorkspace) => {
    if (!user) return;
    setRestaurant(next);
    await AsyncStorage.setItem(`${DATA_KEY}:${user.uid}`, JSON.stringify(next));
  }, [user]);

  const syncRemote = useCallback(async (base: RestaurantWorkspace, pushLocal: boolean) => {
    if (!user) return;
    setSyncStatus("syncing");
    setSyncMessage("");
    try {
      const token = await getIdToken();
      const owned = await partnerApi.restaurants(token);
      let remote: PartnerRestaurant | undefined = base.remoteRestaurantId
        ? owned.find((candidate) => candidate.id === base.remoteRestaurantId)
        : owned.find((candidate) => candidate.displayName.trim().toLowerCase() === base.restaurantName.trim().toLowerCase());
      if (!remote) {
        remote = await partnerApi.createRestaurant(token, {
          displayName: base.restaurantName.trim(),
          description: `${base.cuisine} · ${base.address}`.trim(),
          slug: slugFor(base.restaurantName, user.uid),
        });
        if (remote.approvalStatus === "DRAFT") remote = await partnerApi.submitRestaurant(token, remote.id);
      }

      let remoteMenu = await partnerApi.menu(token, remote.id);
      if (pushLocal || remoteMenu.categories.length === 0) {
        const categoryIds = new Map<string, string>();
        for (const item of base.menu) {
          const key = item.category.trim() || "Main course";
          if (!categoryIds.has(key)) {
            const existing = remoteMenu.categories.find((category) => category.name.trim().toLowerCase() === key.toLowerCase());
            const category = existing ?? await partnerApi.createCategory(token, remote.id, { name: key, displayOrder: remoteMenu.categories.length });
            categoryIds.set(key, category.id);
            if (!existing) remoteMenu = { ...remoteMenu, categories: [...remoteMenu.categories, { ...category, items: [] }] };
          }
        }
        const remoteIds = new Set(remoteMenu.categories.flatMap((category) => category.items.map((item) => item.id)));
        for (const item of base.menu) {
          if (!remoteIds.has(item.id)) await partnerApi.createItem(token, remote.id, remoteItemPayload(item, categoryIds.get(item.category.trim() || "Main course")!));
        }
        remoteMenu = await partnerApi.menu(token, remote.id);
      }

      let syncedOrders = base.orders;
      try {
        const remoteOrders = await partnerApi.orders(token);
        const localOnlyOrders = base.orders.filter((order) => !order.remoteOrderId);
        syncedOrders = [...remoteOrders.map(localOrder), ...localOnlyOrders];
      } catch {
        // Menu/profile sync should still succeed when the orders endpoint is unavailable.
      }

      const next: RestaurantWorkspace = {
        ...base,
        remoteRestaurantId: remote.id,
        remoteSlug: remote.slug,
        status: remote.approvalStatus === "APPROVED" && remote.publicationStatus === "PUBLISHED" ? "LIVE" : "SUBMITTED",
        operationalStatus: (remote.operationalStatus as OperationalStatus | undefined) ?? base.operationalStatus,
        menu: localMenu(remoteMenu),
        orders: syncedOrders,
        businessHours: (remote.businessHours as BusinessHours | undefined) ?? base.businessHours,
      };
      await persist(next);
      setSyncStatus("synced");
      setSyncMessage(remote.approvalStatus === "APPROVED" && remote.publicationStatus === "PUBLISHED" ? "Live in the customer app" : "Synced · approval is still required before customers can see it");
    } catch (error) {
      setSyncStatus("offline");
      setSyncMessage(error instanceof Error ? error.message : "Could not reach the Mealora API.");
    }
  }, [getIdToken, persist, user]);

  const load = useCallback(async () => {
    if (!user) {
      setRestaurant(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const saved = await AsyncStorage.getItem(`${DATA_KEY}:${user.uid}`);
      let local: RestaurantWorkspace | null = null;
      if (saved) {
        local = normalizeWorkspace(JSON.parse(saved) as RestaurantWorkspace);
      } else {
        const onboarding = await AsyncStorage.getItem(`${ONBOARDING_KEY}:${user.uid}`);
        if (onboarding) {
          const parsed = JSON.parse(onboarding) as RestaurantDraft & { status?: string };
          local = parsed.status === "SUBMITTED" ? createWorkspace(parsed) : null;
        }
      }
      setRestaurant(local);
      setSyncStatus(local ? "local" : "local");
      if (local) await syncRemote(local, !local.remoteRestaurantId);
    } catch {
      setRestaurant(null);
      setSyncStatus("offline");
      setSyncMessage("Your local restaurant workspace could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [syncRemote, user]);

  // Loading restores the external AsyncStorage/API snapshot into React state.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const saveOnboarding = useCallback(async (draft: RestaurantDraft) => {
    const next = createWorkspace(draft, "SUBMITTED");
    await persist(next);
    await syncRemote(next, true);
  }, [persist, syncRemote]);

  const updateRestaurant = useCallback(async (updates: Partial<RestaurantWorkspace>) => {
    if (!restaurant) return;
    const next = { ...restaurant, ...updates };
    await persist(next);
    if (next.remoteRestaurantId && user) {
      try {
        const token = await getIdToken();
        await partnerApi.updateRestaurant(token, next.remoteRestaurantId, { displayName: next.restaurantName, publicPhone: next.phone, cuisines: next.cuisine.split(",").map((value) => value.trim()).filter(Boolean), businessHours: next.businessHours, operationalStatus: next.operationalStatus });
        setSyncStatus("synced");
      } catch (error) {
        setSyncStatus("offline");
        setSyncMessage(error instanceof Error ? error.message : "Restaurant details were saved locally but not synced.");
      }
    }
  }, [getIdToken, persist, restaurant, user]);

  const addMenuItem = useCallback(async (item: Omit<MenuItem, "id">) => {
    if (!restaurant) return;
    const next = { ...restaurant, menu: [...restaurant.menu, { ...item, id: `menu-${Date.now()}` }] };
    await persist(next);
    await syncRemote(next, true);
  }, [persist, restaurant, syncRemote]);

  const updateMenuItem = useCallback(async (id: string, item: Omit<MenuItem, "id">) => {
    if (!restaurant) return;
    const next = { ...restaurant, menu: restaurant.menu.map((candidate) => candidate.id === id ? { ...item, id } : candidate) };
    await persist(next);
    if (restaurant.remoteRestaurantId && user && !id.startsWith("menu-")) {
      try {
        const token = await getIdToken();
        const { categoryId: _categoryId, ...payload } = remoteItemPayload(item, "");
        await partnerApi.updateItem(token, id, payload);
        setSyncStatus("synced");
        setSyncMessage("Menu item updated in the customer app");
      } catch (error) {
        setSyncStatus("offline");
        setSyncMessage(error instanceof Error ? error.message : "Menu item was saved locally but not synced.");
      }
    }
  }, [getIdToken, persist, restaurant, user]);

  const toggleMenuItem = useCallback(async (id: string) => {
    if (!restaurant) return;
    const item = restaurant.menu.find((candidate) => candidate.id === id);
    const next = { ...restaurant, menu: restaurant.menu.map((candidate) => candidate.id === id ? { ...candidate, available: !candidate.available } : candidate) };
    await persist(next);
    if (item && restaurant.remoteRestaurantId && !id.startsWith("menu-")) {
      try {
        const token = await getIdToken();
        await partnerApi.updateItem(token, id, { availability: item.available ? "UNAVAILABLE" : "AVAILABLE" });
        setSyncStatus("synced");
      } catch (error) {
        setSyncStatus("offline");
        setSyncMessage(error instanceof Error ? error.message : "Availability was saved locally but not synced.");
      }
    }
  }, [getIdToken, persist, restaurant]);

  const updateOrderStatus = useCallback(async (id: string, status: OrderStatus) => {
    if (!restaurant) return;
    const order = restaurant.orders.find((candidate) => candidate.id === id);
    const next = { ...restaurant, orders: restaurant.orders.map((candidate) => candidate.id === id ? { ...candidate, status } : candidate) };
    const action = status === "ACCEPTED" ? "accept" : status === "PREPARING" ? "start-preparing" : status === "READY" ? "mark-ready" : null;
    if (!order?.remoteOrderId || !action) { await persist(next); return; }
    try {
      const token = await getIdToken();
      await partnerApi.transitionOrder(token, order.remoteOrderId, action);
      await syncRemote(next, false);
    } catch (error) {
      await persist(next);
      setSyncStatus("offline");
      setSyncMessage(error instanceof Error ? error.message : "Order status was saved locally but not synced.");
    }
  }, [getIdToken, persist, restaurant, syncRemote]);

  const assignDeliveryPartner = useCallback(async (orderId: string, partnerId: string) => {
    if (!restaurant) return;
    await persist({ ...restaurant, orders: restaurant.orders.map((order) => order.id === orderId ? { ...order, deliveryPartnerId: partnerId } : order) });
  }, [persist, restaurant]);

  const updateDeliverySettings = useCallback(async (updates: { serviceAreaRadiusKm?: number; serviceLocation?: ServiceLocation | null }) => {
    if (!restaurant) return;
    await persist({ ...restaurant, ...updates });
  }, [persist, restaurant]);

  const markReviewReplied = useCallback(async (id: string) => {
    if (!restaurant) return;
    await persist({ ...restaurant, reviews: restaurant.reviews.map((review) => review.id === id ? { ...review, replied: true } : review) });
  }, [persist, restaurant]);

  const clearNotifications = useCallback(async () => {
    if (!restaurant) return;
    await persist({ ...restaurant, notifications: 0 });
  }, [persist, restaurant]);

  const syncNow = useCallback(async () => { if (restaurant) await syncRemote(restaurant, true); }, [restaurant, syncRemote]);
  const refreshMenu = useCallback(async () => { if (restaurant) await syncRemote(restaurant, false); }, [restaurant, syncRemote]);
  const value = useMemo(() => ({ restaurant, loading, syncStatus, syncMessage, saveOnboarding, updateRestaurant, addMenuItem, updateMenuItem, toggleMenuItem, updateOrderStatus, assignDeliveryPartner, updateDeliverySettings, markReviewReplied, clearNotifications, refreshMenu, syncNow, reload: load }), [restaurant, loading, syncStatus, syncMessage, saveOnboarding, updateRestaurant, addMenuItem, updateMenuItem, toggleMenuItem, updateOrderStatus, assignDeliveryPartner, updateDeliverySettings, markReviewReplied, clearNotifications, refreshMenu, syncNow, load]);
  return <RestaurantContext.Provider value={value}>{children}</RestaurantContext.Provider>;
}

export function useRestaurant() {
  const value = useContext(RestaurantContext);
  if (!value) throw new Error("useRestaurant must be used inside RestaurantProvider");
  return value;
}
