import { streamResponse, type ResponsesInputItem } from "@lovable.dev/ai-gateway";

/** Runs the default text model with a strict JSON schema and returns the parsed object. */
export async function aiJson<T>(instructions: string, input: string | ResponsesInputItem[], name: string, schema: Record<string, unknown>): Promise<T> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return JSON.parse(text) as T;
}
