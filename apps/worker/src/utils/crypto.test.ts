import { describe, it, expect } from "vitest";
import { sha256Hex } from "./crypto.js";

describe("crypto utils", () => {
  it("sha256Hex produces consistent hash", async () => {
    const hash1 = await sha256Hex("test");
    const hash2 = await sha256Hex("test");
    expect(hash1).toBe(hash2);
    expect(hash1.length).toBe(64);
  });

  it("sha256Hex produces different hashes for different inputs", async () => {
    const hash1 = await sha256Hex("test1");
    const hash2 = await sha256Hex("test2");
    expect(hash1).not.toBe(hash2);
  });

  it("sha256Hex produces valid hex string", async () => {
    const hash = await sha256Hex("test");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("sha256Hex handles empty string", async () => {
    const hash = await sha256Hex("");
    expect(hash.length).toBe(64);
    expect(hash).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });

  it("sha256Hex handles unicode", async () => {
    const hash = await sha256Hex("🎯🔥💪");
    expect(hash.length).toBe(64);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });
});