"use client"

import Link from "next/link"
import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import { ArrowLeftIcon, SendIcon, SquareIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"

export default function Page() {
  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({ api: "/api/lesson-01-basics" }),
  })
  const [input, setInput] = useState("")

  function submit() {
    const text = input.trim()
    if (!text || status !== "ready") return
    sendMessage({ text })
    setInput("")
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-3xl flex-col gap-6 p-6 py-12">
      <Button
        variant="ghost"
        size="sm"
        render={<Link href="/" />}
        className="w-fit"
      >
        <ArrowLeftIcon data-icon="inline-start" />
        All lessons
      </Button>

      <header className="flex flex-col gap-2">
        <Badge variant="secondary" className="w-fit font-mono">
          Lesson 01 · lesson-01-basics
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          useChat + streamText
        </h1>
        <p className="text-muted-foreground">
          The minimum AI app: a React hook that talks to a streaming route
          handler.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What this lesson teaches</CardTitle>
          <CardDescription>
            <code>useChat</code> from <code>@ai-sdk/react</code> handles the
            messages array, streaming, and status. The route handler returns{" "}
            <code>streamText(...).toUIMessageStreamResponse()</code>. You
            convert <code>UIMessage[]</code> &rarr; <code>ModelMessage[]</code>{" "}
            with <code>convertToModelMessages</code> before handing them to
            the model.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`// app/api/lesson-01-basics/route.ts
const { messages } = await req.json()
const result = streamText({
  model: openai("gpt-5-mini"),
  messages: convertToModelMessages(messages),
})
return result.toUIMessageStreamResponse()`}
          </pre>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Ask anything. Try: &ldquo;Explain useChat in one sentence.&rdquo;
          </p>
        )}
        {messages.map((m) => (
          <Message key={m.id} role={m.role}>
            {m.parts.map((part, i) =>
              part.type === "text" ? (
                <span key={i} className="whitespace-pre-wrap">
                  {part.text}
                </span>
              ) : null
            )}
          </Message>
        ))}
        {status === "submitted" && (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Spinner />
            Waiting for the model…
          </div>
        )}
      </section>

      <form
        className="sticky bottom-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <InputGroup>
          <InputGroupTextarea
            placeholder="Type a message…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            disabled={status !== "ready" && status !== "error"}
          />
          <InputGroupAddon align="block-end">
            <span className="text-muted-foreground text-xs">
              Enter to send · Shift+Enter for newline
            </span>
            {status === "streaming" || status === "submitted" ? (
              <InputGroupButton
                type="button"
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() => stop()}
              >
                <SquareIcon data-icon="inline-start" />
                Stop
              </InputGroupButton>
            ) : (
              <InputGroupButton
                type="submit"
                size="sm"
                className="ml-auto"
                disabled={!input.trim()}
              >
                <SendIcon data-icon="inline-start" />
                Send
              </InputGroupButton>
            )}
          </InputGroupAddon>
        </InputGroup>
      </form>
    </main>
  )
}

function Message({
  role,
  children,
}: {
  role: "user" | "assistant" | "system"
  children: React.ReactNode
}) {
  const isUser = role === "user"
  return (
    <div className={isUser ? "flex justify-end" : "flex justify-start"}>
      <div
        className={
          isUser
            ? "bg-primary text-primary-foreground max-w-[80%] rounded-lg px-3 py-2 text-sm"
            : "bg-muted max-w-[80%] rounded-lg px-3 py-2 text-sm"
        }
      >
        {children}
      </div>
    </div>
  )
}
