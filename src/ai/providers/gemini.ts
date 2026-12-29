import { LlmProvider } from "./types";

// Ask Google which models this key can call. Best-effort: never throws.
// Only text-capable "flash" models are suggested (fast + cheap + free-tier friendly).
async function listUsableModels(ai: { models: { list: () => Promise<AsyncIterable<{ name?: string; supportedActions?: string[] }>> } }): Promise<string[]> {
  try {
    const found: string[] = [];
    for await (const m of await ai.models.list()) {
      const name = (m.name ?? "").replace(/^models\//, "");
      if (m.supportedActions?.includes("generateContent") && /flash/i.test(name) && !/image|tts|live|audio|embed/i.test(name)) {
        found.push(name);
      }
      if (found.length >= 8) break;
    }
    return found;
  } catch {
    return [];
  }
}

// baseUrl is optional: useful behind a proxy, and lets tests use a fake server.
export function geminiProvider(apiKey: string, baseUrl?: string): LlmProvider {
  return {
    name: "gemini",
    // Model names change often. Override with --model or APERTURE_MODEL
    // (see the model list in https://aistudio.google.com).
    defaultModel: "gemini-3.5-flash-lite",

    async generate(system, user, model) {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({
        apiKey,
        ...(baseUrl ? { httpOptions: { baseUrl } } : {}),
      });

      try {
        const response = await ai.models.generateContent({
          model,
          contents: user,
          config: {
            systemInstruction: system,
            responseMimeType: "application/json", // ask for raw JSON back
            maxOutputTokens: 4000,
          },
        });
        return response.text ?? "";
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/429|RESOURCE_EXHAUSTED/i.test(msg)) {
          throw new Error("Gemini free-tier rate limit hit — wait a minute and retry.");
        }
        if (/404|not found|not supported/i.test(msg)) {
          const usable = (await listUsableModels(ai)).filter(m => m !== model);
          const hint = usable.length
            ? `Models your key can use: ${usable.join(", ")}. `
            : "";
          throw new Error(
            `Model "${model}" is not available. ${hint}` +
            `Run with --model <name> or set APERTURE_MODEL. (Google said: ${msg.slice(0, 400)})`
          );
        }
        if (/API key|401|403|PERMISSION_DENIED/i.test(msg)) {
          throw new Error("Gemini rejected the API key — check GEMINI_API_KEY.");
        }
        throw err;
      }
    },
  };
}