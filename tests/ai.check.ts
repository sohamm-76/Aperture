import assert from "node:assert";
import { redact, parseSuggestions } from "../src/ai/remediation";

// 1. Redaction must hide hashes, emails, JWTs
const dirty = `ID 1: {"email":"alice@example.com","passwordHash":"$2b$10$fakehashalice"} token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123`;
const clean = redact(dirty);
console.log("REDACTED:", clean);
assert.ok(!clean.includes("alice@example.com"), "email leaked");
assert.ok(!clean.includes("fakehashalice"), "hash leaked");
assert.ok(!clean.includes("eyJhbGci"), "jwt leaked");

// 2. Parser handles fenced + clean JSON, drops malformed items
const fenced = '```json\n[{"id":0,"explanation":"e","fix":"f","code":"c"},{"id":"bad"}]\n```';
const m = parseSuggestions(fenced);
assert.ok(m.size === 1 && m.get(0)?.code === "c", "parser failed");

// 3. Parser rejects non-arrays
assert.throws(() => parseSuggestions('{"a":1}'), "non-array must throw");

console.log("ALL AI UNIT CHECKS PASSED");

// ─── Provider resolution ──────────────────────────────────────────────────────
import { resolveProvider } from "../src/ai/providers";

const none = resolveProvider(undefined, {});
assert.ok(!none.provider && /No API key/.test(none.error ?? ""), "no-key case failed");

const g = resolveProvider(undefined, { GEMINI_API_KEY: "x" });
assert.ok(g.provider?.name === "gemini", "should auto-pick gemini");

const a = resolveProvider(undefined, { ANTHROPIC_API_KEY: "x" });
assert.ok(a.provider?.name === "anthropic", "should auto-pick anthropic");

const both = resolveProvider(undefined, { GEMINI_API_KEY: "x", ANTHROPIC_API_KEY: "y" });
assert.ok(both.provider?.name === "gemini", "gemini should win auto-detect (free tier)");

const forced = resolveProvider("anthropic", { GEMINI_API_KEY: "x", ANTHROPIC_API_KEY: "y" });
assert.ok(forced.provider?.name === "anthropic", "--provider should override");

const missing = resolveProvider("gemini", { ANTHROPIC_API_KEY: "y" });
assert.ok(!missing.provider && /GEMINI_API_KEY/.test(missing.error ?? ""), "forced-missing failed");

const bad = resolveProvider("openai", {});
assert.ok(/Unknown provider/.test(bad.error ?? ""), "unknown provider failed");

console.log("ALL PROVIDER CHECKS PASSED");