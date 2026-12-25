"use client";
import { useEffect, useRef, useState } from "react";
export default function Celebrate({ date, all }: { date: string; all: boolean }) {
  const last = useRef({ date, all }), [on, setOn] = useState(false);
  useEffect(() => { // only when the day goes from unfinished to finished
    if (last.current.date === date && !last.current.all && all) setOn(true);
    last.current = { date, all };
  }, [date, all]);
  useEffect(() => { if (!on) return; const t = setTimeout(() => setOn(false), 3000); return () => clearTimeout(t); }, [on]);
  if (!on) return null;
  return <div className="party" role="status"><b>🎉 Day complete!</b>{Array.from({ length: 30 }, (_, i) => <i key={i} aria-hidden style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 10) / 10}s` }}>{["🎉","⭐","💜","🟡","✨"][i % 5]}</i>)}</div>;
}
