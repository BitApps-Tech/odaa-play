import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { OdaaLogo } from "@/components/gadaa/OdaaLogo";
import { SiteFooter } from "@/components/gadaa/SiteFooter";
import { signInAdmin } from "@/lib/admin-fns";

export const Route = createFileRoute("/admin/login")({
  head: () => ({ meta: [{ title: "Admin sign in — Odaa Play" }] }),
  component: AdminLoginPage,
});

function AdminLoginPage() {
  const router = useRouter();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const result = await signInAdmin({ data: { email, password } });
    if (!result.ok) {
      setError("Incorrect email or password.");
      setBusy(false);
      return;
    }
    await router.invalidate();
    await navigate({ to: "/admin", replace: true });
  }

  return (
    <main className="flex min-h-screen flex-col bg-[#07140e] text-[#e8f5e9]">
      <div className="grid flex-1 place-items-center px-4">
      <form
        onSubmit={(event) => void onSubmit(event)}
        className="w-full max-w-md rounded-3xl border border-[#d4af37]/25 bg-[#0d2418] p-8"
      >
        <OdaaLogo className="mx-auto h-24 w-20" />
        <h1 className="mt-4 text-center font-display text-2xl font-bold text-[#e4c15a]">Admin console</h1>
        <p className="mt-1 text-center text-sm text-[#e8f5e9]/60">Sign in with an admin email. There is no public signup.</p>
        <label className="mt-6 block text-sm">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-[#d4af37]/25 bg-[#07140e] px-3 outline-none"
          />
        </label>
        <label className="mt-4 block text-sm">
          Password
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-2 h-11 w-full rounded-xl border border-[#d4af37]/25 bg-[#07140e] px-3 outline-none"
          />
        </label>
        {error && <p className="mt-4 text-sm text-[#f0b4b4]">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="mt-6 h-11 w-full rounded-xl bg-[#d4af37] text-sm font-semibold text-[#1a1404] disabled:opacity-60"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      </div>
      <SiteFooter variant="admin" />
    </main>
  );
}
