import {
  openai,
  type OpenAILanguageModelResponsesOptions,
} from "@ai-sdk/openai"
import { convertToModelMessages, streamText, type UIMessage } from "ai"

import { REASONING_MODEL } from "@/lib/models"

export const maxDuration = 60

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: openai(REASONING_MODEL),
    system:
      "You are a careful assistant. Think step-by-step before answering.",
    messages: await convertToModelMessages(messages),
    providerOptions: {
      openai: {
        // 'auto' = condensed summary, 'detailed' = comprehensive.
        // Without this, OpenAI does not return reasoning content at all.
        reasoningSummary: "detailed",
      } satisfies OpenAILanguageModelResponsesOptions,
    },
  })

  // sendReasoning forwards the model's reasoning summary parts to the UI
  // stream. Off by default — opt in here so the lesson can render them.
  return result.toUIMessageStreamResponse({ sendReasoning: true })
}
