import { describe, expect, it } from "vitest";
import { STATIC_CONTENT_SECURITY_POLICY } from "./security";

describe("static Content Security Policy", () => {
  it("blocks frames, forms and eval, and permits only the relay and analytics endpoints", () => {
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain("object-src 'none'");
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain("frame-src 'none'");
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain("form-action 'none'");
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain(
      "connect-src 'self' data: https://cv-builder-relay.flodirka.workers.dev"
    );
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain("'wasm-unsafe-eval'");
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain(
      "https://static.cloudflareinsights.com/beacon.min.js"
    );
    expect(STATIC_CONTENT_SECURITY_POLICY).toContain("https://cloudflareinsights.com/cdn-cgi/rum");
    expect(STATIC_CONTENT_SECURITY_POLICY).not.toContain("'unsafe-eval'");
    expect(STATIC_CONTENT_SECURITY_POLICY).not.toContain("http:");
    expect(STATIC_CONTENT_SECURITY_POLICY).not.toContain("https:;");
  });
});
