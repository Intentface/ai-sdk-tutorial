import { openai } from "@ai-sdk/openai"
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type InferUITools,
  type UIMessage,
} from "ai"
import { z } from "zod"

import { CHAT_MODEL } from "@/lib/models"

export const maxDuration = 30

// Note: no `execute` — this tool runs in the *browser*. The server only
// declares its shape so the model can emit a typed tool call. The client's
// `onToolCall` handler is what actually runs the geolocation API.
const tools = {
  getLocation: tool({
    description:
      "Ask the user's browser for their current latitude and longitude.",
    inputSchema: z.object({}),
    // Tools without `execute` MUST declare an outputSchema so the SDK knows
    // the shape of what `addToolOutput` will hand back.
    outputSchema: z.union([
      z.object({
        latitude: z.number(),
        longitude: z.number(),
        accuracyMeters: z.number(),
      }),
      z.object({ error: z.string() }),
    ]),
  }),
}

export type Lesson03UIMessage = UIMessage<
  unknown,
  never,
  InferUITools<typeof tools>
>

export async function POST(req: Request) {
  const { messages }: { messages: Lesson03UIMessage[] } = await req.json()

  const result = streamText({
    model: openai(CHAT_MODEL),
    system:
      "You are a helpful assistant. If the user asks about their location, " +
      "or anything that depends on it, call the `getLocation` tool. " +
      "Then describe the latitude/longitude in plain English.",
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(3),
    tools,
  })

  return result.toUIMessageStreamResponse()
}
