import { convertToModelMessages, type UIMessage } from "ai"

// Tiny helper endpoint that runs the same conversion the chat route does,
// but returns the result instead of feeding it to a model. Lets the lesson
// page render UIMessage[] and ModelMessage[] side-by-side.
export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json()
  const modelMessages = await convertToModelMessages(messages)
  return Response.json({ modelMessages })
}
