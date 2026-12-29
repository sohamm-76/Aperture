import { LlmProvider } from "./types";

export function anthropicProvider(apiKey: string): LlmProvider {
  return {
    name: "anthropic",
    defaultModel: "claude-sonnet-5-6",

    async generate(system, user, model) {
      const { default: Anthropic } = await import("@anthropic-ai/sdk");
      const client = new Anthropic({ apiKey });

      const message = await client.messages.create({
        model,
        max_tokens: 4000,
        system,
        messages: [{ role: "user", content: user }],
      });

      return message.content
        .filter((b): b is import("@anthropic-ai/sdk").default.TextBlock => b.type === "text")
        .map(b => b.text)
        .join("");
    },
  };
}