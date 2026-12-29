import { LlmProvider } from "./types";
import { geminiProvider } from "./gemini";
import { anthropicProvider } from "./anthropic";

export type ProviderName = "gemini" | "anthropic";

export interface ResolvedProvider {
  provider?: LlmProvider;
  error?: string;
}

// Picks a provider:
//  1. --provider flag wins (must have its key set)
//  2. otherwise auto-detect: Gemini key first (free tier), then Anthropic
export function resolveProvider(
  requested?: string,
  env: NodeJS.ProcessEnv = process.env
): ResolvedProvider {
  const geminiKey = env.GEMINI_API_KEY ?? env.GOOGLE_API_KEY;
  const anthropicKey = env.ANTHROPIC_API_KEY;

  if (requested && requested !== "gemini" && requested !== "anthropic") {
    return { error: `Unknown provider "${requested}". Use "gemini" or "anthropic".` };
  }

  if (requested === "gemini") {
    return geminiKey
      ? { provider: geminiProvider(geminiKey, env.GEMINI_BASE_URL) }
      : { error: "GEMINI_API_KEY is not set (get a free key at https://aistudio.google.com)." };
  }
  if (requested === "anthropic") {
    return anthropicKey
      ? { provider: anthropicProvider(anthropicKey) }
      : { error: "ANTHROPIC_API_KEY is not set." };
  }

  if (geminiKey) return { provider: geminiProvider(geminiKey, env.GEMINI_BASE_URL) };
  if (anthropicKey) return { provider: anthropicProvider(anthropicKey) };

  return {
    error:
      "No API key found. Set GEMINI_API_KEY (free key: https://aistudio.google.com) " +
      "or ANTHROPIC_API_KEY — skipping AI suggestions.",
  };
}