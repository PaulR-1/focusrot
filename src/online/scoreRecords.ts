import { doc } from "firebase/firestore";
import { db } from "./config";

export const playerDoc = (uid: string) => doc(db, "players", uid);
export const scoreDoc = (uid: string, week: number) => doc(db, "weeks", String(week), "scores", uid);
