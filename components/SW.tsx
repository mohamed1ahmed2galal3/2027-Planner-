"use client";
import { useEffect } from "react";
export default function SW() {
  useEffect(() => { if (process.env.NODE_ENV === "production" && !/^\/(login|forgot-password)/.test(location.pathname)) navigator.serviceWorker?.register("/sw.js").catch(console.error); }, []);
  return null;
}
