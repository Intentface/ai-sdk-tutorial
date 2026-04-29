import { openai } from "@ai-sdk/openai"
import { convertToModelMessages, streamText, type UIMessage } from "ai"

import { CHAT_MODEL } from "@/lib/models"

export const maxDuration = 30

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()

  const result = streamText({
    model: openai(CHAT_MODEL),
    system:
      "You are a helpful assistant for an AI SDK tutorial. Be concise.",
    messages: await convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
