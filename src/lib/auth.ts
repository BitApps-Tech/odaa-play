import { normalizePhone } from "./phone";

export type Session = {
  phone: string;
  id?: number;
  displayName?: string;
  xp?: number;
  level?: number;
};

export { normalizePhone };

const SESSION_COOKIE = "gadaa_session";
export const AUTH_EVENT = "gadaa-auth";

export function markClientSession(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) {
    document.cookie = `${SESSION_COOKIE}=1; Path=/; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`;
  } else {
    document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function getClientSession(): Session | null {
  if (typeof document === "undefined") return null;
  return document.cookie.includes(`${SESSION_COOKIE}=1`) ? { phone: "" } : null;
}
