"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import {
  ArrowLeftIcon,
  BrainIcon,
  CpuIcon,
  PlayIcon,
  RotateCcwIcon,
  WrenchIcon,
} from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

// A faux tokenization for illustration. Real BPE tokenizers split differently
// — this is just to show that tokens are sub-word chunks, not whole words.
const SAMPLE = "Helsinki has the best ferries in October."
const FAKE_TOKENS = [
  "Hel",
  "sinki",
  " has",
  " the",
  " best",
  " fer",
  "ries",
  " in",
  " October",
  ".",
]

export default function IntroPage() {
  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-6 p-6 py-12">
      <Button
        variant="ghost"
        size="sm"
        render={<Link href="/" />}
        className="w-fit"
      >
        <ArrowLeftIcon data-icon="inline-start" />
        Back to lessons
      </Button>

      <header className="flex flex-col gap-2">
        <Badge variant="secondary" className="w-fit">
          Primer
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          How LLMs work
        </h1>
        <p className="text-muted-foreground max-w-2xl">
          The minimum mental model you need before touching the AI SDK. Skim
          all six tabs, then jump back to the lessons.
        </p>
      </header>

      <Separator />

      <Tabs defaultValue="tokens" className="gap-4">
        <TabsList className="w-full">
          <TabsTrigger value="tokens">Tokens</TabsTrigger>
          <TabsTrigger value="context">Context</TabsTrigger>
          <TabsTrigger value="streaming">Streaming</TabsTrigger>
          <TabsTrigger value="tools">Tools</TabsTrigger>
          <TabsTrigger value="reasoning">Reasoning</TabsTrigger>
          <TabsTrigger value="sdk">AI SDK</TabsTrigger>
        </TabsList>

        <TabsContent value="tokens">
          <TokensCard />
        </TabsContent>
        <TabsContent value="context">
          <ContextCard />
        </TabsContent>
        <TabsContent value="streaming">
          <StreamingCard />
        </TabsContent>
        <TabsContent value="tools">
          <ToolsCard />
        </TabsContent>
        <TabsContent value="reasoning">
          <ReasoningCard />
        </TabsContent>
        <TabsContent value="sdk">
          <SdkCard />
        </TabsContent>
      </Tabs>
    </main>
  )
}

function TokensCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tokens are the unit of work</CardTitle>
        <CardDescription>
          LLMs don&apos;t see characters or words. They see tokens — sub-word
          chunks (~3–4 chars in English). Models bill, limit, and stream by
          tokens.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm">Source string:</p>
        <pre className="bg-muted rounded-md px-3 py-2 text-sm">{SAMPLE}</pre>
        <p className="text-sm">Approximate tokenization:</p>
        <div className="flex flex-wrap gap-1.5">
          {FAKE_TOKENS.map((t, i) => (
            <span
              key={i}
              className="bg-secondary text-secondary-foreground rounded px-2 py-1 font-mono text-xs"
            >
              {t.replaceAll(" ", "·")}
            </span>
          ))}
        </div>
        <Alert>
          <AlertTitle>Why this matters</AlertTitle>
          <AlertDescription>
            A 128k-token context window is roughly 90k English words. A reply
            of &ldquo;ok&rdquo; might be 1 token; a long URL might be 30. You
            pay per token in &amp; out.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

function ContextCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Context window = the model&apos;s short-term memory</CardTitle>
        <CardDescription>
          Every call sends the full conversation. The model has no state
          between calls. Once the input + output exceeds the window, you must
          truncate or summarise.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="border-border bg-muted/40 grid grid-cols-12 gap-1 rounded-md border p-2 font-mono text-xs">
          <div className="bg-primary/15 col-span-2 rounded px-2 py-3 text-center">
            system
          </div>
          <div className="bg-primary/25 col-span-3 rounded px-2 py-3 text-center">
            history
          </div>
          <div className="bg-primary/40 col-span-2 rounded px-2 py-3 text-center">
            user msg
          </div>
          <div className="border-foreground/30 col-span-3 rounded border border-dashed px-2 py-3 text-center">
            response
          </div>
          <div className="text-muted-foreground col-span-2 px-2 py-3 text-center">
            unused
          </div>
        </div>
        <p className="text-muted-foreground text-xs">
          ← input ────────────────────────── ─── output ──── ── headroom →
        </p>
        <Alert>
          <AlertTitle>Practical effects</AlertTitle>
          <AlertDescription>
            Long chats &rarr; cost grows linearly. RAG and message persistence
            (lesson 06 + the linked guides) are how you keep the relevant bits
            in window.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

function StreamingCard() {
  const FULL =
    "Helsinki ferries run year-round, but October has the calmest seas and the cheapest tickets. Pack a windbreaker — the deck gets cold around the Suomenlinna stop."
  const [shown, setShown] = useState(FULL)
  const [playing, setPlaying] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  function play() {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setShown("")
    setPlaying(true)
    let i = 0
    intervalRef.current = setInterval(() => {
      i += 1
      setShown(FULL.slice(0, i))
      if (i >= FULL.length) {
        if (intervalRef.current) clearInterval(intervalRef.current)
        setPlaying(false)
      }
    }, 25)
  }

  function reset() {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setShown(FULL)
    setPlaying(false)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Streaming = flushing tokens as they generate</CardTitle>
        <CardDescription>
          The model produces one token at a time. The server can either wait
          for the whole response (slow, terrible UX) or flush each token as it
          arrives. The AI SDK&apos;s defaults stream.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="bg-muted/40 min-h-24 rounded-md border p-3 text-sm">
          {shown}
          {playing && (
            <span className="bg-foreground ml-0.5 inline-block h-4 w-1.5 animate-pulse align-text-bottom" />
          )}
        </div>
        <div className="flex gap-2">
          <Button size="sm" onClick={play} disabled={playing}>
            <PlayIcon data-icon="inline-start" />
            Play
          </Button>
          <Button size="sm" variant="outline" onClick={reset}>
            <RotateCcwIcon data-icon="inline-start" />
            Reset
          </Button>
        </div>
        <Alert>
          <AlertTitle>Why streaming matters in code</AlertTitle>
          <AlertDescription>
            With the AI SDK, your route returns{" "}
            <code className="bg-muted rounded px-1 text-xs">
              streamText(...).toUIMessageStreamResponse()
            </code>
            . `useChat` consumes that stream and re-renders incrementally. You
            never write SSE boilerplate.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

function ToolsCard() {
  const steps = [
    { who: "user", text: "What's the weather in Helsinki?" },
    {
      who: "assistant",
      text: 'tool_call: weather({ "city": "Helsinki" })',
      kind: "tool-call",
    },
    {
      who: "tool",
      text: "{ tempC: 6, condition: 'rain' }",
      kind: "tool-result",
    },
    {
      who: "assistant",
      text: "It's 6 °C and raining in Helsinki — pack an umbrella.",
    },
  ] as const

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tool calling: the model asks, your code answers</CardTitle>
        <CardDescription>
          The model can&apos;t fetch a URL or query a database on its own. You
          declare typed tools; when the model wants one, it emits a structured
          tool_call. You execute, return the result, and the model continues.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {steps.map((s, i) => (
          <div
            key={i}
            className={cn(
              "rounded-md border px-3 py-2 text-sm",
              s.who === "user" && "bg-secondary",
              s.who === "assistant" &&
                ("kind" in s && s.kind === "tool-call"
                  ? "bg-primary/5 border-primary/30 font-mono"
                  : "bg-card"),
              s.who === "tool" && "bg-muted font-mono"
            )}
          >
            <div className="text-muted-foreground mb-1 flex items-center gap-2 text-xs">
              <Badge variant="outline" className="font-mono">
                {s.who}
              </Badge>
              {"kind" in s && s.kind === "tool-call" && (
                <span className="flex items-center gap-1">
                  <WrenchIcon className="size-3" />
                  tool call
                </span>
              )}
              {"kind" in s && s.kind === "tool-result" && (
                <span>tool result</span>
              )}
            </div>
            {s.text}
          </div>
        ))}
        <Alert>
          <AlertTitle>Server vs client tools</AlertTitle>
          <AlertDescription>
            Server tools (lesson 02) execute in your route — good for secrets,
            DB access. Client tools (lesson 03) execute in the browser — good
            for geolocation, DOM access. Lesson 04 adds approval gates between
            the call and the execution.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

function ReasoningCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Reasoning models think before they answer</CardTitle>
        <CardDescription>
          OpenAI&apos;s o-series and gpt-5+ produce hidden &ldquo;reasoning&rdquo;
          tokens before the visible reply. They&apos;re slower and more
          expensive, but much better at math, planning, and multi-step
          problems.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="bg-muted/40 rounded-md border p-3">
          <div className="text-muted-foreground mb-2 flex items-center gap-2 text-xs">
            <BrainIcon className="size-3" />
            reasoning (summary)
          </div>
          <p className="text-muted-foreground text-sm italic">
            User asks for the cheapest October ferry. Two operators: Viking
            Line, Tallink. Compare base fares, factor in Helsinki Card
            discount, ignore food packages…
          </p>
        </div>
        <div className="bg-card rounded-md border p-3">
          <div className="text-muted-foreground mb-2 flex items-center gap-2 text-xs">
            <CpuIcon className="size-3" />
            answer
          </div>
          <p className="text-sm">
            Tallink Star, mid-week morning, €12.90 one-way.
          </p>
        </div>
        <Alert>
          <AlertTitle>How you opt in</AlertTitle>
          <AlertDescription>
            Pass{" "}
            <code className="bg-muted rounded px-1 text-xs">
              providerOptions.openai.reasoningSummary: &apos;auto&apos;
            </code>{" "}
            to a reasoning model. The SDK exposes reasoning content as a{" "}
            <code className="bg-muted rounded px-1 text-xs">reasoning</code>{" "}
            part — you choose whether to show it. Lesson 07 wires this up.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

function SdkCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Where the AI SDK fits</CardTitle>
        <CardDescription>
          A thin TypeScript layer between your app and the providers. You get
          one API for OpenAI, Anthropic, Google, Mistral, etc.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-2 text-sm">
          <Layer label="Your React UI" sub="useChat hook → renders messages.parts[]" />
          <Arrow />
          <Layer label="Next.js route /api/chat" sub="streamText({ model, messages, tools })" />
          <Arrow />
          <Layer
            label="Provider package"
            sub="@ai-sdk/openai · @ai-sdk/anthropic · …"
          />
          <Arrow />
          <Layer label="Model" sub="gpt-5.4-mini · claude-sonnet-4 · gemini-2.5 · …" />
        </div>
        <Alert>
          <AlertTitle>Two facts to anchor on</AlertTitle>
          <AlertDescription>
            1) Swap providers by changing the model arg. Same code.
            <br />
            2) Two message types: rich{" "}
            <code className="bg-muted rounded px-1 text-xs">UIMessage</code>{" "}
            for the UI, plain{" "}
            <code className="bg-muted rounded px-1 text-xs">ModelMessage</code>{" "}
            for the model. Convert with{" "}
            <code className="bg-muted rounded px-1 text-xs">
              convertToModelMessages
            </code>
            .
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}

function Layer({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="bg-card flex flex-col rounded-md border px-3 py-2">
      <span className="font-medium">{label}</span>
      <span className="text-muted-foreground font-mono text-xs">{sub}</span>
    </div>
  )
}

function Arrow() {
  return (
    <div className="text-muted-foreground text-center font-mono text-xs">
      ↓
    </div>
  )
}
