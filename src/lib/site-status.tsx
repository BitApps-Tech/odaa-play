import { createContext, useContext, type ReactNode } from "react";

export type SiteStatus = {
  maintenance: boolean;
  bannerEnabled: boolean;
  slogan: string;
  sourceLine: string;
};

const SiteStatusContext = createContext<SiteStatus>({
  maintenance: false,
  bannerEnabled: true,
  slogan: "Learn, play, and win!",
  sourceLine: "",
});

export function SiteStatusProvider({
  status,
  children,
}: {
  status: SiteStatus;
  children: ReactNode;
}) {
  return <SiteStatusContext.Provider value={status}>{children}</SiteStatusContext.Provider>;
}

export function useSiteStatus() {
  return useContext(SiteStatusContext);
}
