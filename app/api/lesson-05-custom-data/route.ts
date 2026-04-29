import { openai } from "@ai-sdk/openai"
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  type UIMessage,
} from "ai"

import { CHAT_MODEL } from "@/lib/models"

export const maxDuration = 30

// Custom UIMessage with our typed data parts. The keys here become the
// `data-${key}` part type names on the client.
export type Lesson05UIMessage = UIMessage<
  never,
  {
    progress: { label: string; pct: number }
    citation: { url: string; title: string }
  }
>

export async function POST(req: Request) {
  const { messages }: { messages: Lesson05UIMessage[] } = await req.json()

  const stream = createUIMessageStream<Lesson05UIMessage>({
    execute: async ({ writer }) => {
      // Simulate a multi-step research pipeline. Each `data-progress` write
      // with the same `id` reconciles into the existing part rather than
      // appending a new one — that's how a single progress bar can advance.
      const steps = [
        { label: "Reading the question…", pct: 15 },
        { label: "Searching for sources…", pct: 45 },
        { label: "Reading top results…", pct: 75 },
        { label: "Drafting an answer…", pct: 95 },
      ]
      for (const step of steps) {
        writer.write({
          type: "data-progress",
          id: "p1",
          data: step,
        })
        await new Promise((r) => setTimeout(r, 350))
      }

      // Pretend we found a citation. Citations are appended (no `id` →
      // each is a new part).
      writer.write({
        type: "data-citation",
        data: {
          url: "https://ai-sdk.dev/docs/ai-sdk-ui/streaming-data",
          title: "AI SDK · Streaming Data",
        },
      })

      // Now stream the actual text answer alongside the data parts.
      const result = streamText({
        model: openai(CHAT_MODEL),
        system:
          "You are a research assistant. Answer briefly and reference the " +
          "AI SDK docs when relevant.",
        messages: await convertToModelMessages(messages),
        onFinish() {
          writer.write({
            type: "data-progress",
            id: "p1",
            data: { label: "Done", pct: 100 },
          })
        },
      })

      writer.merge(result.toUIMessageStream())
    },
  })

  return createUIMessageStreamResponse({ stream })
}
