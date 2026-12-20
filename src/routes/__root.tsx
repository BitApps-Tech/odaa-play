import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  Navigate,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { AadaaWidget } from "@/components/gadaa/AadaaAI";
import { Header } from "@/components/gadaa/Header";
import { OdaaLogo } from "@/components/gadaa/OdaaLogo";
import { SiteFooter } from "@/components/gadaa/SiteFooter";
import { PlayerProvider } from "@/lib/player-context";
import { LanguageProvider, useI18n } from "@/lib/i18n";
import { SiteStatusProvider } from "@/lib/site-status";
import { THEME_BOOTSTRAP, ThemeProvider } from "@/lib/theme";
import { getPlayerSession, getSiteStatus } from "@/lib/player-fns";
import { parseQuestGame } from "@/lib/quest-games";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t.common.pageNotFound}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t.common.pageNotFoundBody}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t.common.goHome}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  const { t } = useI18n();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t.common.pageFailed}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.common.pageFailedBody}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t.common.tryAgain}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t.common.goHome}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  beforeLoad: async ({ location }) => {
    const status = await getSiteStatus();
    if (location.pathname.startsWith("/admin")) {
      return { player: null, status };
    }
    const player = await getPlayerSession();
    return { player, status };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Odaa Play" },
      { name: "description", content: "Oromia cultural, language and tourism game" },
      { name: "author", content: "Oromia Culture and Tourism Bureau" },
      { property: "og:title", content: "Odaa Play" },
      { property: "og:description", content: "Explore Oromia. Level up." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/odaa-play-logo.png" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "/odaa-play-logo.png" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Noto+Sans+Ethiopic:wght@400;600;700&display=swap",
      },
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico?v=odaa", sizes: "32x32", type: "image/x-icon" },
      { rel: "icon", href: "/favicon.png?v=odaa", sizes: "32x32", type: "image/png" },
      { rel: "icon", href: "/favicon-48.png?v=odaa", sizes: "48x48", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png?v=odaa", sizes: "180x180" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <HeadContent />
      </head>
      <body>
        <LanguageProvider>
          <ThemeProvider>
            {children}
            <Scripts />
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}

function MaintenanceScreen() {
  const { t } = useI18n();
  return (
    <div className="flex min-h-screen flex-col">
      <div className="grid flex-1 place-items-center px-4">
        <div className="max-w-md text-center">
          <OdaaLogo className="mx-auto h-36 w-32" />
          <h1 className="mt-4 text-xl font-semibold">{t.common.maintenanceTitle}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{t.common.maintenanceBody}</p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { player, status } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useRouterState({ select: (s) => s.location.search }) as { game?: unknown };
  const pendingGame = parseQuestGame(search.game);
  const isAdmin = pathname.startsWith("/admin");
  const isAuthPage = pathname === "/login" || pathname === "/register";

  let content: ReactNode;
  if (isAdmin) {
    content = <Outlet />;
  } else if (status.maintenance) {
    content = <MaintenanceScreen />;
  } else if (isAuthPage) {
    content = player ? (
      <Navigate to="/quests" search={pendingGame ? { game: pendingGame } : {}} replace />
    ) : (
      <div className="flex min-h-screen flex-col">
        <div className="flex flex-1 flex-col">
          <Outlet />
        </div>
        <SiteFooter />
      </div>
    );
  } else {
    content = (
      <div className="flex min-h-screen flex-col">
        <Header />
        <div className="flex-1">
          <Outlet />
        </div>
        <SiteFooter />
        <AadaaWidget />
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SiteStatusProvider status={status}>
        <PlayerProvider player={player}>{content}</PlayerProvider>
      </SiteStatusProvider>
    </QueryClientProvider>
  );
}
