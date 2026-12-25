"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
export const useCurrency = () => useLiveQuery(async () => (await db.kv.get("currency"))?.value, []) ?? "EGP";
