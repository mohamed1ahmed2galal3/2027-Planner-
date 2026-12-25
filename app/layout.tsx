import { themeScript } from "../lib/theme";
import Nav from "../components/Nav";
import Toaster from "../components/Toast";
import "./globals.css";
import { Cairo } from "next/font/google";
const font = Cairo({ subsets: ["latin", "arabic"] });
import SessionGuard from "../components/SessionGuard";
import Sync from "../components/Sync";
import QuickAdd from "../components/QuickAdd";
import SW from "../components/SW";
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" as const };
export const metadata = { title: "2027 Planner", icons: { apple: "/logo-apple.png" } };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body className={font.className}><Nav /><Sync>{children}</Sync><Toaster /><QuickAdd /><SW /><SessionGuard /></body></html>;
}
