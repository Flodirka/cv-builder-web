"use client";

import { useEffect } from "react";

export const startWebAnalytics = (siteId: string) => {
  if (
    window.location.hostname !== "flodirka.github.io" ||
    !window.location.pathname.startsWith("/cv-builder-web/") ||
    navigator.doNotTrack === "1" ||
    ("globalPrivacyControl" in navigator && navigator.globalPrivacyControl === true) ||
    document.querySelector("script[data-cv-analytics]")
  )
    return;

  const script = document.createElement("script");
  script.src = "https://static.cloudflareinsights.com/beacon.min.js";
  script.defer = true;
  script.referrerPolicy = "origin";
  script.dataset.cvAnalytics = "true";
  script.dataset.cfBeacon = JSON.stringify({ token: siteId, spa: false });
  document.body.appendChild(script);
};

export function WebAnalytics({ siteId }: { siteId: string }) {
  useEffect(() => startWebAnalytics(siteId), [siteId]);
  return null;
}
