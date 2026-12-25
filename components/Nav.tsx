"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, CheckSquare, Calendar, Wallet, List, History, BarChart3, Settings, Bell, Sun } from "lucide-react";
const links = [["/today","Today",Sun,"#ffd43b"],["/","2027",Home,"#68a9ff"],["/habits","Habits",CheckSquare,"#55c99a"],["/calendar","Calendar",Calendar,"#f5bd67"],["/money","Money",Wallet,"#e8d35a"],["/lists","Lists",List,"#a98bee"],["/reflection","2026",History,"#e78dbd"],["/stats","Dashboard",BarChart3,"#5fd0d6"],["/reminders","Alerts",Bell,"#f5a54a"],["/settings","Settings",Settings,"#aab5c5"]] as const;
export default function Nav() {
  const path = usePathname();
  if (["/login","/forgot-password","/update-password"].includes(path)) return null;
  return <nav>{links.map(([href, name, Icon, c]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} style={path === href ? { background: c, color: "#101827" } : { color: c }}><Icon size={17} />{name}</Link>)}</nav>;
}
