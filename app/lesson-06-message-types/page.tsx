"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport, type ModelMessage } from "ai"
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

export default function Page() {
  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/lesson-06-message-types",
    }),
  })
  const [input, setInput] = useState("")
  const [modelMessages, setModelMessages] = useState<ModelMessage[]>([])

  // Keep the right panel in sync with the live UIMessage[] on the left.
  useEffect(() => {
    if (messages.length === 0) {
      setModelMessages([])
      return
    }
    const ctrl = new AbortController()
    fetch("/api/lesson-06-message-types/convert", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages }),
    })
      .then((r) => r.json())
      .then((d) => setModelMessages(d.modelMessages))
      .catch(() => void 0)
    return () => ctrl.abort()
  }, [messages])

  function submit() {
    const text = input.trim()
    if (!text || status !== "ready") return
    sendMessage({ text })
    setInput("")
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-5xl flex-col gap-6 p-6 py-12">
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
          Lesson 06 · lesson-06-message-types
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          UIMessage vs ModelMessage
        </h1>
        <p className="text-muted-foreground">
          Two message shapes, one conversation. The UI keeps a rich record
          (parts, ids, tool state, data); the model only ever sees a stripped
          form.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Why two types?</CardTitle>
          <CardDescription>
            <code>UIMessage</code> is your application state — every part
            (text, tool call, reasoning, custom data) you want to render or
            persist. <code>ModelMessage</code> is what the model actually
            consumes — plain content, no UI metadata.{" "}
            <code>convertToModelMessages</code> drops UI-only parts (e.g.{" "}
            <code>data-*</code>), keeps text + tool calls + tool results, and
            collapses to <code>system / user / assistant / tool</code> roles.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`// every chat route
const { messages } = await req.json()           // UIMessage[]
streamText({
  messages: await convertToModelMessages(messages), // ModelMessage[]
})`}
          </pre>
          <p className="text-muted-foreground mt-2 text-xs">
            Send a few messages, then compare the panels below. Notice the
            UIMessage <code>parts[]</code> array vs the ModelMessage{" "}
            <code>content</code> string.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              UIMessage[] (left in your hook)
            </CardTitle>
            <CardDescription className="text-xs">
              What <code>useChat</code> exposes. Render-friendly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted max-h-96 overflow-auto rounded-md p-3 text-[11px] leading-relaxed">
              {messages.length === 0
                ? "// empty — send a message to populate"
                : JSON.stringify(messages, null, 2)}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">
              ModelMessage[] (what the model sees)
            </CardTitle>
            <CardDescription className="text-xs">
              Output of <code>convertToModelMessages</code>.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="bg-muted max-h-96 overflow-auto rounded-md p-3 text-[11px] leading-relaxed">
              {modelMessages.length === 0
                ? "// empty — send a message to populate"
                : JSON.stringify(modelMessages, null, 2)}
            </pre>
          </CardContent>
        </Card>
      </div>

      <form
        className="sticky bottom-4"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <InputGroup>
          <InputGroupTextarea
            placeholder="Type to populate the panels above…"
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
              Both panels reflect the same conversation, viewed at different
              layers.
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
