import { LlmProvider } from "./types";

// baseUrl is optional: useful behind a proxy, and lets tests use a fake server.
export function geminiProvider(apiKey: string, baseUrl?: string): LlmProvider {
  return {
    name: "gemini",
    // Model names change often. Override with --model or APERTURE_MODEL
    // (see the model list in https://aistudio.google.com).
    defaultModel: "gemini-2.5-flash",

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
          throw new Error(
            `Model "${model}" is not available. Pick one from https://aistudio.google.com ` +
            `and run with --model <name> or set APERTURE_MODEL.`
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