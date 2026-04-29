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

// `needsApproval: true` puts the SDK into a halt-before-execute state.
// The client must call `addToolApprovalResponse({ id, approved })` to
// release the tool. `execute` runs only after `approved: true`.
const tools = {
  sendEmail: tool({
    description: "Send an email to a recipient. Always requires approval.",
    inputSchema: z.object({
      to: z.string().describe("Recipient address"),
      subject: z.string(),
      body: z.string(),
    }),
    needsApproval: true,
    execute: async ({ to, subject }) => {
      // Pretend to actually send. In a real app this would hit your email
      // provider; the approval gate is what makes this safe.
      return {
        sent: true,
        id: `msg_${Math.random().toString(36).slice(2, 10)}`,
        sentAt: new Date().toISOString(),
        to,
        subject,
      }
    },
  }),
}

export type Lesson04UIMessage = UIMessage<
  unknown,
  never,
  InferUITools<typeof tools>
>

export async function POST(req: Request) {
  const { messages }: { messages: Lesson04UIMessage[] } = await req.json()

  const result = streamText({
    model: openai(CHAT_MODEL),
    system:
      "You help the user draft and send short emails. " +
      "When the user asks to send one, call `sendEmail` with reasonable " +
      "content. Confirm the result back in plain English.",
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(4),
    tools,
  })

  return result.toUIMessageStreamResponse()
}
