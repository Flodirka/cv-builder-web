import { afterEach, describe, expect, it, vi } from "vitest";
import { startWebAnalytics } from "./WebAnalytics";

afterEach(() => vi.unstubAllGlobals());

const setup = (hostname = "flodirka.github.io", doNotTrack = "0") => {
  const appendChild = vi.fn();
  const script = { dataset: {} };
  vi.stubGlobal("window", {
    location: {
      hostname,
      pathname: "/cv-builder-web/",
      href: "https://flodirka.github.io/cv-builder-web/?private=SECRET#connect=SECRET"
    }
  });
  vi.stubGlobal("navigator", { doNotTrack });
  vi.stubGlobal("document", {
    querySelector: vi.fn(() => null),
    createElement: vi.fn(() => script),
    body: { appendChild }
  });
  return { appendChild, script };
};

describe("public website analytics", () => {
  it("loads only the beacon configuration without forwarding document or URL data", () => {
    const { appendChild, script } = setup();
    startWebAnalytics("fixture");
    expect(appendChild).toHaveBeenCalledExactlyOnceWith(script);
    expect(script).toMatchObject({
      src: "https://static.cloudflareinsights.com/beacon.min.js",
      defer: true,
      referrerPolicy: "origin",
      dataset: {
        cvAnalytics: "true",
        cfBeacon: JSON.stringify({ token: "fixture", spa: false })
      }
    });
    expect(JSON.stringify(script)).not.toContain("SECRET");
  });

  it("does not track local builds or visitors requesting privacy", () => {
    const local = setup("localhost");
    startWebAnalytics("fixture");
    expect(local.appendChild).not.toHaveBeenCalled();
    const privateVisitor = setup("flodirka.github.io", "1");
    startWebAnalytics("fixture");
    expect(privateVisitor.appendChild).not.toHaveBeenCalled();
    const gpcVisitor = setup();
    vi.stubGlobal("navigator", { globalPrivacyControl: true });
    startWebAnalytics("fixture");
    expect(gpcVisitor.appendChild).not.toHaveBeenCalled();
  });
});
