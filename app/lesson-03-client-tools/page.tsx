"use client"

import Link from "next/link"
import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
} from "ai"
import {
  ArrowLeftIcon,
  MapPinIcon,
  SendIcon,
  SquareIcon,
} from "lucide-react"

import type { Lesson03UIMessage } from "@/app/api/lesson-03-client-tools/route"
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
  const { messages, sendMessage, addToolOutput, status, stop } =
    useChat<Lesson03UIMessage>({
      transport: new DefaultChatTransport({
        api: "/api/lesson-03-client-tools",
      }),
      // Without this, the model's tool call hangs after we addToolOutput —
      // the SDK won't auto-resume to fetch the final assistant text.
      sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
      // Run client-side tools as their inputs arrive.
      async onToolCall({ toolCall }) {
        // Always check `dynamic` first — without it, TS won't narrow the
        // toolName to the typed union.
        if (toolCall.dynamic) return

        if (toolCall.toolName === "getLocation") {
          const coords = await getBrowserLocation()
          // No `await` on addToolOutput itself — avoids deadlocks.
          addToolOutput({
            tool: "getLocation",
            toolCallId: toolCall.toolCallId,
            output: coords,
          })
        }
      },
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
          Lesson 03 · lesson-03-client-tools
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Client-side tools
        </h1>
        <p className="text-muted-foreground">
          The tool is declared on the server with no <code>execute</code>. The
          actual work happens in the browser via <code>onToolCall</code> +{" "}
          <code>addToolOutput</code>.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Server vs client tools</CardTitle>
          <CardDescription>
            Same <code>tool({"{ description, inputSchema }"})</code> shape — minus the{" "}
            <code>execute</code> function. <code>useChat</code>&apos;s{" "}
            <code>onToolCall</code> fires when the model calls the tool. You
            do the work (here: <code>navigator.geolocation</code>) and call{" "}
            <code>addToolOutput</code>. Set{" "}
            <code>sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls</code>{" "}
            so the model resumes once the result is back.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`// server: just the schema
tools: {
  getLocation: tool({
    description: "Read user's lat/lon from the browser.",
    inputSchema: z.object({}),
  }),
}

// client: do the work, addToolOutput
onToolCall({ toolCall }) {
  if (toolCall.dynamic) return
  if (toolCall.toolName === "getLocation") {
    const coords = await navigator.geolocation...
    addToolOutput({ tool: "getLocation", toolCallId, output: coords })
  }
}`}
          </pre>
          <p className="text-muted-foreground mt-2 text-xs">
            Try: &ldquo;Where am I roughly?&rdquo; (your browser will prompt
            for permission)
          </p>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Ask anything that needs your location.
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
              if (part.type === "tool-getLocation") {
                return <LocationToolPart key={i} part={part} />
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
            placeholder="Ask about your location…"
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
              The geolocation prompt comes from your browser, not the server.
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

type LocationPart = Extract<
  Lesson03UIMessage["parts"][number],
  { type: "tool-getLocation" }
>

function LocationToolPart({ part }: { part: LocationPart }) {
  return (
    <div className="border-border bg-card mt-2 flex flex-col gap-1 rounded-md border p-2 text-xs">
      <div className="text-muted-foreground flex items-center gap-1.5">
        <MapPinIcon className="size-3" />
        <span className="font-mono">tool-getLocation</span>
        <Badge variant="outline" className="ml-auto font-mono text-[10px]">
          {part.state}
        </Badge>
      </div>
      {part.state === "input-available" && (
        <span className="text-muted-foreground italic">
          Asking the browser for permission…
        </span>
      )}
      {part.state === "output-available" && (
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

async function getBrowserLocation(): Promise<
  | { latitude: number; longitude: number; accuracyMeters: number }
  | { error: string }
> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return { error: "Geolocation not available in this browser." }
  }
  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracyMeters: pos.coords.accuracy,
        }),
      (err) => resolve({ error: err.message }),
      { enableHighAccuracy: false, timeout: 10_000 }
    )
  })
}
