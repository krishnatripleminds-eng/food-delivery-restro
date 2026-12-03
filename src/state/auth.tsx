import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithCredential, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, type User } from "firebase/auth";

const config = { apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY, authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN, projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID, appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID };
const configured = Object.values(config).every(Boolean);
const app = configured ? (getApps()[0] ?? initializeApp(config)) : null;
// Firebase's React Native persistence helper is not exported by the Firebase
// versions used by this app. getAuth is safe on native and avoids a startup
// crash before the root layout can render.
const auth = app ? getAuth(app) : null;
type AuthValue = { user: User | null; loading: boolean; configured: boolean; login: (email: string, password: string) => Promise<void>; createAccount: (email: string, password: string) => Promise<void>; loginWithGoogle: (idToken: string, accessToken?: string) => Promise<void>; getIdToken: (forceRefresh?: boolean) => Promise<string>; logout: () => Promise<void> };
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) { const [user, setUser] = useState<User | null>(null); const [loading, setLoading] = useState(Boolean(auth)); useEffect(() => auth ? onAuthStateChanged(auth, (next) => { setUser(next); setLoading(false); }) : undefined, []); const value = useMemo<AuthValue>(() => ({ user, loading, configured, login: async (email, password) => { if (!auth) throw new Error("Firebase is not configured. Add the values from .env.example."); await signInWithEmailAndPassword(auth, email.trim(), password); }, createAccount: async (email, password) => { if (!auth) throw new Error("Firebase is not configured. Add the values from .env.example."); await createUserWithEmailAndPassword(auth, email.trim(), password); }, loginWithGoogle: async (idToken, accessToken) => { if (!auth) throw new Error("Firebase is not configured. Add the values from .env.example."); await signInWithCredential(auth, GoogleAuthProvider.credential(idToken, accessToken)); }, getIdToken: async (forceRefresh = false) => { if (!auth?.currentUser) throw new Error("Sign in is required to sync your restaurant."); return auth.currentUser.getIdToken(forceRefresh); }, logout: async () => { if (auth) await signOut(auth); } }), [user, loading]); return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>; }
export function useAuth() { const value = useContext(AuthContext); if (!value) throw new Error("useAuth must be used inside AuthProvider"); return value; }
