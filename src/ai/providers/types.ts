// A provider is anything that can turn (system prompt + user prompt) into text.
// Keeping this interface tiny is what makes adding a new LLM a ~30 line job.
export interface LlmProvider {
  name: "gemini" | "anthropic";
  defaultModel: string;
  generate(system: string, user: string, model: string): Promise<string>;
}