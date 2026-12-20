import { Link, Outlet, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import {
  ClipboardList,
  Gamepad2,
  Gift,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Settings,
  Trophy,
  Users,
} from "lucide-react";
import { OdaaLogo } from "@/components/gadaa/OdaaLogo";
import { SiteFooter } from "@/components/gadaa/SiteFooter";
import { signOutAdmin } from "@/lib/admin-fns";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/games", label: "Games", icon: Gamepad2 },
  { to: "/admin/content", label: "Content", icon: ClipboardList },
  { to: "/admin/prizes", label: "Odds & prizes", icon: Gift },
  { to: "/admin/players", label: "Players", icon: Users },
  { to: "/admin/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/admin/rewards", label: "Rewards", icon: Gift },
  { to: "/admin/settings", label: "Site settings", icon: Settings },
  { to: "/admin/audit", label: "Audit log", icon: ScrollText },
] as const;

export function AdminShell({ email }: { email: string }) {
  const router = useRouter();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = links.find((item) => (item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to)));

  async function handleSignOut() {
    await signOutAdmin();
    await router.invalidate();
    await navigate({ to: "/admin/login", replace: true });
  }

  return (
    <div className="min-h-screen bg-[#06110c] text-[#e8f5e9]">
      <div className="flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-[#d4af37]/15 bg-[#0a1c13] p-5 lg:flex lg:flex-col">
          <div className="flex items-center gap-3 rounded-2xl border border-[#d4af37]/15 bg-[#0d2418] p-3">
            <OdaaLogo className="h-14 w-12" />
            <div>
              <p className="font-display text-lg font-bold text-[#e4c15a]">Odaa Admin</p>
              <p className="text-[11px] text-[#e8f5e9]/60">{email}</p>
            </div>
          </div>
          <nav className="mt-6 grid gap-1">
            {links.map((item) => {
              const Icon = item.icon;
              const active = item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.to === "/admin" }}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
                    active
                      ? "bg-[#d4af37]/15 text-[#e4c15a] shadow-[inset_3px_0_0_#d4af37]"
                      : "text-[#e8f5e9]/75 hover:bg-white/5 hover:text-[#e8f5e9]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-auto flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-[#e8f5e9]/70 hover:bg-white/5"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </aside>
        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between border-b border-[#d4af37]/15 bg-[#0a1c13]/90 px-4 py-3 backdrop-blur lg:px-8">
            <div>
              <p className="text-[11px] tracking-[0.18em] text-[#e8f5e9]/45 uppercase">Odaa Play console</p>
              <p className="font-display text-lg font-bold text-[#e4c15a]">{current?.label ?? "Admin"}</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="hidden rounded-full border border-[#d4af37]/20 bg-white/5 px-3 py-1 text-xs text-[#e8f5e9]/70 sm:inline">
                {email}
              </span>
              <button type="button" onClick={() => void handleSignOut()} className="text-sm text-[#e8f5e9]/70 hover:text-[#e4c15a]">
                Sign out
              </button>
            </div>
          </header>
          <div className="flex gap-2 overflow-x-auto border-b border-[#d4af37]/10 px-4 py-2 lg:hidden">
            {links.map((item) => {
              const active = item.to === "/admin" ? pathname === "/admin" : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs ${
                    active ? "bg-[#d4af37] text-[#1a1404]" : "bg-white/5 text-[#e8f5e9]/75"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <main className="flex-1 p-4 sm:p-8">
            <Outlet />
          </main>
          <SiteFooter variant="admin" />
        </div>
      </div>
    </div>
  );
}

export function AdminCard({
  title,
  children,
}: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-[#d4af37]/20 bg-[#0d2418] p-5 shadow-[0_16px_40px_rgba(0,0,0,0.18)]">
      {title ? <h2 className="mb-4 font-display text-lg font-bold text-[#e4c15a]">{title}</h2> : null}
      {children}
    </section>
  );
}

export function AdminField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="text-[#e8f5e9]/70">{label}</span>
      {children}
    </label>
  );
}

export const adminInputClass =
  "h-10 w-full rounded-xl border border-[#d4af37]/25 bg-[#07140e] px-3 text-sm text-[#e8f5e9] outline-none transition focus:ring-2 focus:ring-[#d4af37]/40";

export const adminButtonClass =
  "inline-flex h-10 items-center justify-center rounded-xl bg-[#d4af37] px-4 py-2 text-sm font-semibold text-[#1a1404] transition hover:bg-[#e4c15a] disabled:opacity-60";
