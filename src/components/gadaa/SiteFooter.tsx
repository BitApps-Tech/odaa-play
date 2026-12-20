import { fill, useI18n } from "@/lib/i18n";

const BITAPPS_URL = "https://bitappstech.com";

export function SiteFooter({ variant = "site" }: { variant?: "site" | "admin" }) {
  const year = new Date().getFullYear();
  const isAdmin = variant === "admin";
  const { t } = useI18n();

  return (
    <footer
      className={
        isAdmin
          ? "mt-auto border-t border-[#d4af37]/20 px-4 py-5 text-center text-xs text-[#e8f5e9]/65"
          : "mt-auto border-t border-border bg-background/80 px-4 py-6 text-center text-xs text-muted-foreground"
      }
    >
      <p>{isAdmin ? `© ${year} Oromia Culture and Tourism Bureau. All rights reserved.` : fill(t.footer.copyright, { year })}</p>
      <p className="mt-1.5">
        {isAdmin ? "Designed and developed by" : t.footer.developedBy}{" "}
        <a
          href={BITAPPS_URL}
          target="_blank"
          rel="noreferrer"
          className={isAdmin ? "font-semibold text-[#e4c15a] hover:underline" : "font-semibold text-gold hover:underline"}
        >
          {isAdmin ? "BitApps Tech" : t.footer.bitapps}
        </a>
      </p>
    </footer>
  );
}
