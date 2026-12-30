# Aperture

> A developer-first security scanner for REST APIs. One command finds common **OWASP API Security Top 10** issues and explains how to fix them, with optional AI-generated, stack-specific patches.

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![Node](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)

## Why Aperture

APIs often ship with broken access control, weak auth and leaky responses because security checks are slow to set up and the tools are built for specialists. Aperture aims to feel like a linter for API security: run one command, get readable findings with evidence and a fix.

Established tools such as OWASP ZAP and Burp Suite are far more comprehensive. Aperture trades breadth for speed and clarity, and targets the [OWASP API Security Top 10 (2023)](https://owasp.org/API-Security/editions/2023/en/0x11-t10/) specifically.

## Features

- **4 scanners** covering OWASP API1, API2, API3, API4 and API8 (see [What it checks](#what-it-checks))
- **Every finding includes** severity, the endpoint, the evidence that triggered it, and a remediation
- **AI fix suggestions** (`--ai`): tailored explanations and code patches for your stack. Works with Google Gemini (free tier available) or Anthropic Claude
- **Secrets are redacted** before anything is sent to an AI provider
- **JSON report** output for scripting and CI
- **Ships with an intentionally vulnerable API** so you can try the scanner safely

## Quick start

Requires Node.js 18+.

```bash
git clone https://github.com/sohamm-76/Aperture.git
cd Aperture
npm install
npm run build
```

Start the bundled vulnerable API in one terminal (it listens on `http://localhost:3000`):

```bash
npm run start:api
```

Scan it from a second terminal:

```bash
node dist/cli/index.js scan --url http://localhost:3000
```

Optional: run `npm link` once to get an `aperture` command, then use `aperture scan --url ...`.

## Usage

```
aperture scan --url <url> [options]
```

| Option | Description |
|---|---|
| `-u, --url <url>` | Base URL of the API to scan (required) |
| `-o, --output <format>` | Report format. `json` is supported today; `html` is on the roadmap |
| `-t, --timeout <ms>` | Per-request timeout (default `5000`) |
| `--verbose` | Print evidence and remediation for each finding |
| `--ai` | Add AI-generated fix suggestions |
| `--provider <name>` | `gemini` or `anthropic` (auto-detected from your environment keys) |
| `--model <id>` | Override the AI model (or set `APERTURE_MODEL`) |
| `--stack <name>` | Your tech stack so fixes match it, e.g. `express`, `fastapi` |

## AI fix suggestions

Get a free key from [Google AI Studio](https://aistudio.google.com), then:

```bash
export GEMINI_API_KEY="your-key"
aperture scan --url http://localhost:3000 --ai --stack express
```

| Environment variable | Purpose |
|---|---|
| `GEMINI_API_KEY` (or `GOOGLE_API_KEY`) | Use Google Gemini. Preferred when both keys are set |
| `ANTHROPIC_API_KEY` | Use Anthropic Claude (paid API) |
| `APERTURE_MODEL` | Override the default model |

The default Gemini model is `gemini-3.5-flash-lite`. Providers retire models regularly, so if you see a "model not available" error, Aperture lists the models your key can use. Pass one with `--model`.

**What gets sent:** a single request containing finding titles, endpoint *paths* (not hostnames), descriptions and redacted evidence truncated to 300 characters. Password hashes, JWTs, emails and token-like values are masked first. Redaction is best-effort, so review your provider's data-usage terms (especially for free tiers) before scanning APIs that handle sensitive data. If the AI step fails for any reason, the scan results are still reported in full.

## What it checks

| Scanner | OWASP ID | What it detects |
|---|---|---|
| Rate limiting | API4:2023 Unrestricted Resource Consumption | Auth-style endpoints (such as `/login`) that accept 20 rapid requests and never return `429` |
| Broken authentication | API2:2023 Broken Authentication | Endpoints reachable with no credentials, and endpoints that accept weak tokens like `admin` or `Bearer null` |
| Data exposure | API3:2023 Broken Object Property Level Authorization | Sensitive fields in responses, such as `passwordHash`, `token` and `apiKey` |
| Data exposure | API8:2023 Security Misconfiguration | Stack traces and internal file paths leaked in responses |
| Object-level authorization | API1:2023 Broken Object Level Authorization | Resource endpoints that return data for several sequential IDs without any ownership check |

## Example output

```
🔍 Aperture — scanning http://localhost:3000

  ⏳ Running: Unrestricted Resource Consumption ... ✗ 1 issue(s) found
  ⏳ Running: Broken Authentication ... ✗ 2 issue(s) found
  ⏳ Running: Broken Object Property Level Authorization ... ✗ 5 issue(s) found
  ⏳ Running: Broken Object Level Authorization ... ✗ 1 issue(s) found

── Scan complete (670ms) ──────────────────
  Total issues : 9
  Critical     : 3
  High         : 4
  Medium       : 2
```

A finding in the JSON report:

```json
{
  "id": "API4:2023",
  "name": "Unrestricted Resource Consumption — No Rate Limiting",
  "severity": "high",
  "endpoint": "http://localhost:3000/login",
  "description": "Sent 20 rapid requests to /login and never received a 429 (Too Many Requests). This endpoint is vulnerable to brute-force and denial-of-service attacks.",
  "evidence": "Status codes received: [401]. No 429 observed.",
  "remediation": "Add rate limiting middleware (e.g. express-rate-limit). Recommended: max 5 requests per minute on auth endpoints."
}
```

## Known limitations

Aperture is an early-stage project. Be aware that:

- Checks are **heuristic**. Expect some false positives (for example, a deliberately public endpoint returning data for many IDs) and false negatives.
- It covers **5 of the 10** OWASP API categories so far, and probes a fixed list of common paths rather than reading an OpenAPI spec.
- It does not yet test with multiple authenticated users, so object-level checks are indicative, not conclusive.

## Responsible use

**Only scan APIs you own or have explicit written permission to test.** Scanning systems without authorization may be illegal. Note that the rate-limit scanner sends 20 rapid failed login attempts, which can trigger lockouts or security alerts on real systems, so start with a staging environment.

## Project structure

```
aperture/
├── src/
│   ├── cli/          # command-line entry point (commander)
│   ├── scanners/     # one file per vulnerability check
│   ├── ai/           # remediation prompt, redaction, and Gemini/Claude providers
│   ├── reporter/     # report generation (JSON today, HTML planned)
│   └── utils/        # shared types
├── tests/            # redaction, parsing and provider-selection checks
└── vulnerable-api/   # intentionally insecure Express API used as a scan target
```

Run the checks with:

```bash
npx ts-node --project tsconfig.json tests/ai.check.ts
```

## Roadmap

- [ ] Self-contained HTML report with severity ratings
- [ ] React dashboard to explore reports
- [ ] More scanners (broken function-level authorization, SSRF, improper inventory)
- [ ] Multi-user object-level authorization testing
- [ ] GitHub Actions CI and an npm release

## License

[MIT](LICENSE)
