import AsyncStorage from "@react-native-async-storage/async-storage";
import type { FirebaseApp } from "firebase/app";
import * as auth from "firebase/auth";

// Metro resolves the React Native entry. TypeScript sees the common Firebase export.
const nativeAuth = auth as typeof auth & {
  getReactNativePersistence(storage: typeof AsyncStorage): auth.Persistence;
};

export function initializeAppAuth(app: FirebaseApp) {
  return auth.initializeAuth(app, { persistence: nativeAuth.getReactNativePersistence(AsyncStorage) });
}
