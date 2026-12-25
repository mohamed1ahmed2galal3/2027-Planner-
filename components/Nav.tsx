"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Home, CheckSquare, Calendar, Wallet, List, History, BarChart3, Settings, Bell, Sun, Menu } from "lucide-react";
const links = [["/today","Today",Sun,"#ffd43b"],["/habits","Habits",CheckSquare,"#55c99a"],["/","2027",Home,"#68a9ff"],["/money","Money",Wallet,"#e8d35a"],["/calendar","Calendar",Calendar,"#f5bd67"],["/lists","Lists",List,"#a98bee"],["/reflection","2026",History,"#e78dbd"],["/stats","Dashboard",BarChart3,"#5fd0d6"],["/reminders","Alerts",Bell,"#f5a54a"],["/settings","Settings",Settings,"#aab5c5"]] as const;
export default function Nav() {
  const path = usePathname(), [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  if (["/login","/forgot-password","/update-password"].includes(path)) return null;
  const item = ([href, name, Icon, c]: (typeof links)[number]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} style={{ "--c": c } as React.CSSProperties}><Icon size={19} />{name}</Link>;
  const dock = ([href, name, Icon, c]: (typeof links)[number]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} style={{ "--c": c } as React.CSSProperties}><i><Icon size={21} /></i><small>{name}</small></Link>;
  return <>
    <nav className="top">{links.map(item)}</nav>
    {open && <><div className="backdrop" onClick={() => setOpen(false)} /><nav className="sheet">{[links[2], ...links.slice(4)].map(([href, name, Icon, c]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined} style={{ "--c": c } as React.CSSProperties} onClick={() => setOpen(false)}><i><Icon size={22} /></i>{name}</Link>)}</nav></>}
    <nav className="bottom">{[links[0], links[1]].map(dock)}<span />{dock(links[3])}
      <button aria-expanded={open} onClick={() => setOpen(!open)} style={{ "--c": "#a98bee" } as React.CSSProperties}><i><Menu size={21} /></i><small>More</small></button></nav>
  </>;
}
