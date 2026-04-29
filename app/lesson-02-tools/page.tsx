"use client"

import Link from "next/link"
import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import {
  ArrowLeftIcon,
  CloudIcon,
  SendIcon,
  SquareIcon,
} from "lucide-react"

import type { Lesson02UIMessage } from "@/app/api/lesson-02-tools/route"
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
  const { messages, sendMessage, status, stop } = useChat<Lesson02UIMessage>({
    transport: new DefaultChatTransport({ api: "/api/lesson-02-tools" }),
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
          Lesson 02 · lesson-02-tools
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Server-side tool calling
        </h1>
        <p className="text-muted-foreground">
          The model decides to call <code>weather(city)</code>; the tool runs
          on the server (real Open-Meteo fetch); the result streams back as a
          typed tool part.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What this lesson teaches</CardTitle>
          <CardDescription>
            Tools are declared with <code>tool({"{ inputSchema, execute }"})</code>.
            The schema is a Zod object — that&apos;s what the model sees.
            <code> execute</code> runs server-side. <code>stopWhen</code>{" "}
            controls how many auto-loop steps the SDK runs (call → result →
            final text needs at least 3).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`tools: {
  weather: tool({
    description: "Get current weather for a city.",
    inputSchema: z.object({ city: z.string() }),
    execute: async ({ city }) => {
      // fetch open-meteo, return a typed object
    },
  }),
},
stopWhen: stepCountIs(3),`}
          </pre>
          <p className="text-muted-foreground mt-2 text-xs">
            Try: &ldquo;What&apos;s the weather in Helsinki?&rdquo;
          </p>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Ask the assistant about the weather somewhere.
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
              if (part.type === "tool-weather") {
                return <WeatherToolPart key={i} part={part} />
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
            placeholder="Ask about the weather…"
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
              Tool parts render below the message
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

type WeatherPart = Extract<
  Lesson02UIMessage["parts"][number],
  { type: "tool-weather" }
>

function WeatherToolPart({ part }: { part: WeatherPart }) {
  return (
    <div className="border-border bg-card mt-2 flex flex-col gap-1 rounded-md border p-2 text-xs">
      <div className="text-muted-foreground flex items-center gap-1.5">
        <CloudIcon className="size-3" />
        <span className="font-mono">tool-weather</span>
        <Badge variant="outline" className="ml-auto font-mono text-[10px]">
          {part.state}
        </Badge>
      </div>
      {part.state === "input-streaming" && (
        <span className="text-muted-foreground italic">
          Building input…
        </span>
      )}
      {part.state === "input-available" && (
        <span>Looking up weather for {part.input?.city}…</span>
      )}
      {part.state === "output-available" &&
        part.output &&
        "error" in part.output && (
          <span className="text-destructive">{part.output.error}</span>
        )}
      {part.state === "output-available" &&
        part.output &&
        "city" in part.output && (
          <pre className="bg-muted rounded p-2">
            {JSON.stringify(part.output, null, 2)}
          </pre>
        )}
      {part.state === "output-error" && (
        <span className="text-destructive">{part.errorText}</span>
      )}
    </div>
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
