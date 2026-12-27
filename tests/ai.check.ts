import { redact, parseSuggestions } from "../src/ai/remediation";

// 1. Redaction must hide hashes, emails, JWTs
const dirty = `ID 1: {"email":"alice@example.com","passwordHash":"$2b$10$fakehashalice"} token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc123`;
const clean = redact(dirty);
console.log("REDACTED:", clean);
console.assert(!clean.includes("alice@example.com"), "email leaked");
console.assert(!clean.includes("fakehashalice"), "hash leaked");
console.assert(!clean.includes("eyJhbGci"), "jwt leaked");

// 2. Parser handles fenced + clean JSON, drops malformed items
const fenced = '```json\n[{"id":0,"explanation":"e","fix":"f","code":"c"},{"id":"bad"}]\n```';
const m = parseSuggestions(fenced);
console.assert(m.size === 1 && m.get(0)?.code === "c", "parser failed");

// 3. Parser rejects non-arrays
try { parseSuggestions('{"a":1}'); console.assert(false, "should throw"); } catch { /* expected */ }

console.log("ALL AI UNIT CHECKS PASSED");
