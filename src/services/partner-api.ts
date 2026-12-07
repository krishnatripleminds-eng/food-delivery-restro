export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://mealora-restaurant-api.onrender.com/api/v1";

export type PartnerRestaurant = {
  id: string;
  businessType: "RESTAURANT" | "HOTEL";
  displayName: string;
  description: string | null;
  slug: string;
  logoUrl: string | null;
  coverImageUrl: string | null;
  cuisines: string[];
  publicPhone: string | null;
  deliveryRadiusKm: number;
  deliveryFeeMinor: number;
  approvalStatus: string;
  publicationStatus: string;
  operationalStatus: string;
  businessHours?: unknown;
};

export type PartnerMenuItem = {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  priceMinor: number;
  currency: string;
  dietaryType: string;
  servingUnit: string;
  customizationOptions: unknown[];
  availability: "AVAILABLE" | "UNAVAILABLE";
  publicationStatus: string;
  displayOrder: number;
};

export type PartnerMenuCategory = {
  id: string;
  name: string;
  description: string | null;
  displayOrder: number;
  publicationStatus: string;
  items: PartnerMenuItem[];
};

export type PartnerMenu = { categories: PartnerMenuCategory[] };
export type PartnerOrder = {
  id: string;
  orderNumber: string;
  status: string;
  merchant: { name: string };
  items: { name: string; quantity: number }[];
  placedAt: string;
  estimatedDeliveryTime?: string | null;
  totals: { finalTotalMinor: number };
  deliveryAddress?: { recipientName?: string; addressLine1?: string; city?: string };
};

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...init?.headers,
      },
    });
    const body = await response.json().catch(() => null) as { message?: string } | null;
    if (!response.ok) throw new Error(body?.message ?? `Mealora API returned ${response.status}`);
    return body as T;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Mealora API timed out. Check that the API is running on the same network.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

const json = (value: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(value) });

export const partnerApi = {
  orders: (token: string) => request<PartnerOrder[]>("/partner/orders", token),
  transitionOrder: (token: string, orderId: string, action: "accept" | "start-preparing" | "mark-ready") => request<PartnerOrder>(`/partner/orders/${encodeURIComponent(orderId)}/${action}`, token, json({})),
  restaurants: (token: string) => request<PartnerRestaurant[]>("/partner/restaurants", token),
  createRestaurant: (token: string, value: { displayName: string; description?: string; slug: string }) => request<PartnerRestaurant>("/partner/restaurants", token, json({ businessType: "RESTAURANT", ...value })),
  submitRestaurant: (token: string, restaurantId: string) => request<PartnerRestaurant>(`/partner/restaurants/${encodeURIComponent(restaurantId)}/submit`, token, json({})),
  updateRestaurant: (token: string, restaurantId: string, value: Record<string, unknown>) => request<PartnerRestaurant>(`/partner/restaurants/${encodeURIComponent(restaurantId)}`, token, { method: "PATCH", body: JSON.stringify(value) }),
  menu: (token: string, restaurantId: string) => request<PartnerMenu>(`/partner/restaurants/${encodeURIComponent(restaurantId)}/menu`, token),
  createCategory: (token: string, restaurantId: string, value: { name: string; description?: string; displayOrder?: number }) => request<PartnerMenuCategory>(`/partner/restaurants/${encodeURIComponent(restaurantId)}/menu/categories`, token, json(value)),
  createItem: (token: string, restaurantId: string, value: Record<string, unknown>) => request<PartnerMenuItem>(`/partner/restaurants/${encodeURIComponent(restaurantId)}/menu/items`, token, json(value)),
  updateItem: (token: string, itemId: string, value: Record<string, unknown>) => request<PartnerMenuItem>(`/partner/menu/items/${encodeURIComponent(itemId)}`, token, { method: "PATCH", body: JSON.stringify(value) }),
};
