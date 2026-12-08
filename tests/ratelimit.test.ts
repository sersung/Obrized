import { describe, it, expect, vi } from "vitest";
import { rateLimit } from "@/lib/ratelimit";

describe("rateLimit", () => {
  it("permite até o limite e bloqueia depois", async () => {
    for (let i = 0; i < 3; i++) expect((await rateLimit("k1", 3, 60)).ok).toBe(true);
    const r = await rateLimit("k1", 3, 60);
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBeGreaterThan(0);
  });
  it("chaves são independentes", async () => {
    await rateLimit("a", 1, 60);
    expect((await rateLimit("a", 1, 60)).ok).toBe(false);
    expect((await rateLimit("b", 1, 60)).ok).toBe(true);
  });
  it("libera depois que a janela expira", async () => {
    vi.useFakeTimers();
    await rateLimit("w", 1, 10);
    expect((await rateLimit("w", 1, 10)).ok).toBe(false);
    vi.setSystemTime(Date.now() + 11_000);
    expect((await rateLimit("w", 1, 10)).ok).toBe(true);
    vi.useRealTimers();
  });
});
