"use client"

import Link from "next/link"
import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import { DefaultChatTransport } from "ai"
import {
  ArrowLeftIcon,
  BrainIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  SendIcon,
  SquareIcon,
} from "lucide-react"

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
import { REASONING_MODEL } from "@/lib/models"

export default function Page() {
  const { messages, sendMessage, status, stop } = useChat({
    transport: new DefaultChatTransport({
      api: "/api/lesson-07-provider-options",
    }),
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
          Lesson 07 · lesson-07-provider-options
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Provider options + reasoning
        </h1>
        <p className="text-muted-foreground">
          Pass provider-specific knobs through{" "}
          <code>providerOptions</code>. Here we ask OpenAI&apos;s{" "}
          <code>{REASONING_MODEL}</code> for a reasoning summary and render it
          as a collapsible part.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What this lesson teaches</CardTitle>
          <CardDescription>
            <code>providerOptions</code> is the escape hatch for things only
            one provider supports. <code>reasoningSummary: &apos;detailed&apos;</code>{" "}
            tells OpenAI to emit a summary of its hidden chain-of-thought.
            The route returns it via{" "}
            <code>toUIMessageStreamResponse({"{ sendReasoning: true }"})</code>{" "}
            and the SDK surfaces it as a <code>reasoning</code> part.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`streamText({
  model: openai("${REASONING_MODEL}"),
  providerOptions: {
    openai: {
      reasoningSummary: "detailed",
    } satisfies OpenAILanguageModelResponsesOptions,
  },
}).toUIMessageStreamResponse({ sendReasoning: true })`}
          </pre>
          <p className="text-muted-foreground mt-2 text-xs">
            Try a problem that needs thinking: &ldquo;If a ferry leaves
            Helsinki at 09:30 and arrives in Tallinn at 11:30, what&apos;s the
            average speed if the route is 90 km?&rdquo;
          </p>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Reasoning models are slower — give it a few seconds.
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
              if (part.type === "reasoning") {
                return <ReasoningPart key={i} text={part.text} />
              }
              return null
            })}
          </Message>
        ))}
        {status === "submitted" && (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Spinner />
            Reasoning…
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
            placeholder="Ask something that benefits from thinking…"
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
              Reasoning summary appears above the answer.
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

function ReasoningPart({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-border/60 bg-muted/40 mt-1 mb-2 flex flex-col gap-1 rounded-md border p-2 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="text-muted-foreground hover:text-foreground flex items-center gap-1.5 text-left"
      >
        {open ? (
          <ChevronDownIcon className="size-3" />
        ) : (
          <ChevronRightIcon className="size-3" />
        )}
        <BrainIcon className="size-3" />
        <span className="font-mono">reasoning</span>
        <span className="text-muted-foreground">
          {open ? "hide" : "show"}
        </span>
      </button>
      {open && (
        <pre className="text-muted-foreground mt-1 whitespace-pre-wrap italic">
          {text}
        </pre>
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
            : "bg-muted flex max-w-[80%] flex-col gap-1 rounded-lg px-3 py-2 text-sm"
        }
      >
        {children}
      </div>
    </div>
  )
}
