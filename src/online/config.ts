import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth } from "firebase/auth";
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore";

/** npm run dev:local uses the test sign-in and database on this laptop, never the real project. */
const LOCAL = import.meta.env.MODE === "local-firebase";

// Firebase web config. It is public by design: firestore.rules decide who can read and write.
const app = initializeApp({
  apiKey: "AIzaSyCyvTfx2ZPuAcwLNCc9Hp6v1GlsLnXqQJI",
  authDomain: "focusrot-fe3a7.firebaseapp.com",
  projectId: LOCAL ? "demo-focusrot" : "focusrot-fe3a7",
  appId: "1:64867391249:web:d6a444575884284dc91eb0",
});

export const auth = getAuth(app);
export const db = getFirestore(app);

if (LOCAL) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8089);
}
