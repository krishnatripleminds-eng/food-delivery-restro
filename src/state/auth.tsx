import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Platform } from "react-native";
import { getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  createUserWithEmailAndPassword,
  type User,
} from "firebase/auth";

const config = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyATLL1phSHJmOwHh_1hYUkl6i5CbzoDSEA",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "mealora-703d2.firebaseapp.com",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "mealora-703d2",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "mealora-703d2.firebasestorage.app",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "322723754633",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "1:322723754633:web:09e9a78de58bd7c5608c58",
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-N302K7MZ7Z",
};
const configured = Object.values(config).every(Boolean);
const app = configured ? (getApps()[0] ?? initializeApp(config)) : null;
// Firebase's React Native persistence helper is not exported by the Firebase
// versions used by this app. getAuth is safe on native and avoids a startup
// crash before the root layout can render.
const auth = app ? getAuth(app) : null;

type AuthValue = {
  user: User | null;
  loading: boolean;
  configured: boolean;
  login: (email: string, password: string) => Promise<void>;
  createAccount: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (idToken: string, accessToken?: string) => Promise<void>;
  loginWithGoogleWeb: () => Promise<void>;
  getIdToken: (forceRefresh?: boolean) => Promise<string>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(auth));

  useEffect(() => {
    if (!auth) return;
    // Complete a pending Google redirect sign-in on web (used as a fallback
    // when the browser blocks the popup flow).
    if (Platform.OS === "web") {
      void getRedirectResult(auth).catch(() => undefined);
    }
    return onAuthStateChanged(auth, (next) => {
      setUser(next);
      setLoading(false);
    });
  }, []);

  const value = useMemo<AuthValue>(() => ({
    user,
    loading,
    configured,
    login: async (email, password) => {
      if (!auth) throw new Error("Firebase is not configured.");
      await signInWithEmailAndPassword(auth, email.trim(), password);
    },
    createAccount: async (email, password) => {
      if (!auth) throw new Error("Firebase is not configured.");
      await createUserWithEmailAndPassword(auth, email.trim(), password);
    },
    loginWithGoogle: async (idToken, accessToken) => {
      if (!auth) throw new Error("Firebase is not configured.");
      await signInWithCredential(auth, GoogleAuthProvider.credential(idToken, accessToken));
    },
    loginWithGoogleWeb: async () => {
      if (!auth) throw new Error("Firebase is not configured.");
      if (Platform.OS !== "web") throw new Error("Use the native Google sign-in flow on this device.");
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      try {
        await signInWithPopup(auth, provider);
      } catch (cause) {
        const code = typeof cause === "object" && cause !== null && "code" in cause ? String((cause as { code?: unknown }).code) : "";
        if (code === "auth/popup-blocked" || code === "auth/cancelled-popup-request" || code === "auth/operation-not-supported-in-this-environment") {
          await signInWithRedirect(auth, provider);
          return;
        }
        if (code === "auth/popup-closed-by-user") return;
        throw cause;
      }
    },
    getIdToken: async (forceRefresh = false) => {
      if (!auth?.currentUser) throw new Error("Sign in is required to sync your restaurant.");
      return auth.currentUser.getIdToken(forceRefresh);
    },
    logout: async () => {
      if (auth) await signOut(auth);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
