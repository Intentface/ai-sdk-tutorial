"use client"

import Link from "next/link"
import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import {
  ArrowLeftIcon,
  ExternalLinkIcon,
  SendIcon,
  SquareIcon,
} from "lucide-react"

import type { Lesson05UIMessage } from "@/app/api/lesson-05-custom-data/route"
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
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"

export default function Page() {
  const { messages, sendMessage, status, stop } = useChat<Lesson05UIMessage>({
    transport: new DefaultChatTransport({ api: "/api/lesson-05-custom-data" }),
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
          Lesson 05 · lesson-05-custom-data
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Custom data streaming
        </h1>
        <p className="text-muted-foreground">
          Stream your own typed parts — progress bars, citations, anything —
          alongside the model&apos;s text. <code>UIMessage</code> takes a
          generic for them.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What this lesson teaches</CardTitle>
          <CardDescription>
            <code>createUIMessageStream</code> hands you a{" "}
            <code>writer</code>. Call <code>writer.write</code> with a{" "}
            <code>data-*</code> type to push a part down the stream. Reuse an{" "}
            <code>id</code> to <em>reconcile</em> an existing part (perfect
            for a progress bar). <code>writer.merge</code> folds in the model
            stream.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`type Lesson05UIMessage = UIMessage<never, {
  progress: { label: string; pct: number }
  citation: { url: string; title: string }
}>

createUIMessageStream<Lesson05UIMessage>({
  execute: async ({ writer }) => {
    writer.write({ type: "data-progress", id: "p1", data: ... })
    writer.merge(streamText(...).toUIMessageStream())
  },
})`}
          </pre>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Ask anything. Watch the progress bar advance via streamed{" "}
            <code>data-progress</code> parts.
          </p>
        )}
        {messages.map((m) => (
          <Message key={m.id} role={m.role}>
            {m.parts.map((part, i) => {
              if (part.type === "text") {
                return (
                  <span key={i} className="whitespace-pre-wrap">
                    {part.text}
                  </span>
                )
              }
              if (part.type === "data-progress") {
                return (
                  <div
                    key={i}
                    className="text-muted-foreground mt-2 flex flex-col gap-1 text-xs"
                  >
                    <div className="flex justify-between">
                      <span>{part.data.label}</span>
                      <span className="font-mono">{part.data.pct}%</span>
                    </div>
                    <Progress value={part.data.pct} />
                  </div>
                )
              }
              if (part.type === "data-citation") {
                return (
                  <a
                    key={i}
                    href={part.data.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-muted-foreground hover:text-foreground mt-2 flex items-center gap-1 text-xs underline"
                  >
                    <ExternalLinkIcon className="size-3" />
                    {part.data.title}
                  </a>
                )
              }
              return null
            })}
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
            placeholder="Ask a research-y question…"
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
              Same <code className="text-[10px]">id</code> reconciles, no{" "}
              <code className="text-[10px]">id</code> appends.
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
            : "bg-muted max-w-[80%] rounded-lg px-3 py-2 text-sm flex flex-col gap-1"
        }
      >
        {children}
      </div>
    </div>
  )
}
