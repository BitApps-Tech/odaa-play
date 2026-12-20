import { useEffect, useState } from "react";
import { sitePhotos } from "@/lib/site-photos";
import { isMapSiteType, type MapSiteType } from "@/lib/oromia-map";

export function SiteScene({
  type,
  className = "h-full w-full",
  title,
  imageUrl,
}: {
  type: MapSiteType;
  className?: string;
  title?: string;
  imageUrl?: string;
}) {
  const photo = sitePhotos[type];
  const preferred = imageUrl?.trim() || photo.src;
  const [src, setSrc] = useState(preferred);

  useEffect(() => {
    setSrc(preferred);
  }, [preferred]);

  const label = title ?? photo.place;

  return (
    <img
      src={src}
      alt={label}
      title={`${label} — ${photo.credit}`}
      className={`block h-full w-full object-cover ${className}`}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      onError={() => {
        if (src !== photo.fallback) setSrc(photo.fallback);
      }}
    />
  );
}

export function sceneType(value: string): MapSiteType {
  return isMapSiteType(value) ? value : "lake";
}
