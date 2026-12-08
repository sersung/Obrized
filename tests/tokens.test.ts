import { describe, it, expect } from "vitest";
import { createToken, consumeToken, recentlyIssued } from "@/lib/tokens";
import { supabase } from "@/lib/supabase";

describe("tokens de auth", () => {
  it("é de uso único", async () => {
    const t = await createToken("a@x.com", "reset", 60);
    expect(await consumeToken(t, "reset")).toBe("a@x.com");
    expect(await consumeToken(t, "reset")).toBeNull();
  });
  it("não vale para outro tipo", async () => {
    const t = await createToken("a@x.com", "verify", 60);
    expect(await consumeToken(t, "reset")).toBeNull();
    expect(await consumeToken(t, "verify")).toBe("a@x.com");
  });
  it("expirado é recusado", async () => {
    const t = await createToken("b@x.com", "reset", -1);
    expect(await consumeToken(t, "reset")).toBeNull();
  });
  it("lixo é recusado", async () => {
    expect(await consumeToken("", "reset")).toBeNull();
    expect(await consumeToken("abc", "reset")).toBeNull();
    expect(await consumeToken("x".repeat(64), "reset")).toBeNull();
  });
  it("guarda só o hash, não o token", async () => {
    const t = await createToken("c@x.com", "reset", 60);
    const { data } = await supabase.from("auth_tokens").select("*").eq("email", "c@x.com");
    expect(JSON.stringify(data)).not.toContain(t);
  });
  it("detecta emissão recente", async () => {
    await createToken("d@x.com", "reset", 60);
    expect(await recentlyIssued("d@x.com", "reset")).toBe(true);
    expect(await recentlyIssued("zz@x.com", "reset")).toBe(false);
  });
});
