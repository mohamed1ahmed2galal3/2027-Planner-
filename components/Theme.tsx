"use client";
import { themeScript } from "../lib/theme";
import { useEffect, useState } from "react";
export default function ThemePicker() {
  const [theme, setTheme] = useState("dark");
  useEffect(() => setTheme(localStorage.getItem("theme") || "dark"), []);
  return <label className="chips">Theme <select value={theme} onChange={e => { setTheme(e.target.value); localStorage.setItem("theme", e.target.value); new Function(themeScript)(); }}>
    <option value="dark">🌙 Dark</option><option value="light">☀️ Light</option><option value="system">📱 System</option></select></label>;
}
