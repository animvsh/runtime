import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import {
  compileOutputSchema,
  deterministicCompile,
  type CompileOutput,
  type RecordingEvent,
} from "@runtime/core";

const systemPrompt = `You compile explicit, sanitized UI recordings into a bounded Codex skill specification.
The only allowed operation is granting time-bounded project access in the T-Bone custom tool.
Every material step must cite one or more recording event sequence numbers.
The generated workflow must resolve exact entities, preview the write, require confirmation, use an idempotency key, and verify by reading the result back.
Never infer cookies, headers, selectors, secrets, arbitrary code, or actions not evidenced in the recording.`;

export async function compileRecording(input: {
  events: RecordingEvent[];
  apiKey?: string;
  model: string;
}): Promise<{ output: CompileOutput; mode: "model" | "deterministic-fallback"; model: string }> {
  if (!input.apiKey) {
    return {
      output: deterministicCompile(input.events),
      mode: "deterministic-fallback",
      model: "deterministic-runtime-v1",
    };
  }

  try {
    const client = new OpenAI({ apiKey: input.apiKey });
    const response = await client.responses.parse({
      model: input.model,
      store: false,
      reasoning: { effort: "low" },
      input: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: `Compile this JSON recording. Use only its evidence:\n${JSON.stringify(input.events)}`,
        },
      ],
      text: { format: zodTextFormat(compileOutputSchema, "runtime_capability") },
    });
    if (!response.output_parsed) throw new Error("Model returned no parsed capability");
    return { output: response.output_parsed, mode: "model", model: input.model };
  } catch (error) {
    console.warn("Model compiler failed; using deterministic fallback", error instanceof Error ? error.message : error);
    return {
      output: deterministicCompile(input.events),
      mode: "deterministic-fallback",
      model: "deterministic-runtime-v1",
    };
  }
}
