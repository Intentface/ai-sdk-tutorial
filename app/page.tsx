import Link from "next/link"
import { ArrowRightIcon, BookOpenIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

const lessons = [
  {
    n: "01",
    branch: "lesson-01-basics",
    href: "/lesson-01-basics",
    title: "useChat + streamText",
    blurb:
      "Build a streaming chat with the React hook and a Next.js route handler. The minimum viable AI app.",
  },
  {
    n: "02",
    branch: "lesson-02-tools",
    href: "/lesson-02-tools",
    title: "Server-side tool calling",
    blurb:
      "Give the model a typed `weather` tool that runs on the server. Watch tool parts stream into the UI.",
  },
  {
    n: "03",
    branch: "lesson-03-client-tools",
    href: "/lesson-03-client-tools",
    title: "Client-side tools",
    blurb:
      "Define a tool with no server `execute` and run it in the browser via `onToolCall` + `addToolOutput`.",
  },
  {
    n: "04",
    branch: "lesson-04-tool-approval",
    href: "/lesson-04-tool-approval",
    title: "Tool approval (HITL)",
    blurb:
      "Mark tools as `needsApproval` and gate execution behind an inline approve / deny UI.",
  },
  {
    n: "05",
    branch: "lesson-05-custom-data",
    href: "/lesson-05-custom-data",
    title: "Custom data streaming",
    blurb:
      "Stream your own typed `data-*` parts (progress, sources, citations…) alongside the model output.",
  },
  {
    n: "06",
    branch: "lesson-06-message-types",
    href: "/lesson-06-message-types",
    title: "UIMessage vs ModelMessage",
    blurb:
      "Inspect what `convertToModelMessages` actually does. Why two message types exist.",
  },
  {
    n: "07",
    branch: "lesson-07-provider-options",
    href: "/lesson-07-provider-options",
    title: "Provider options + reasoning",
    blurb:
      "Pass `providerOptions.openai.reasoningSummary` to a reasoning model and render reasoning parts.",
  },
] as const

export default function Page() {
  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-8 p-6 py-12">
      <header className="flex flex-col gap-3">
        <Badge variant="secondary" className="w-fit">
          Intentface · Internal
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          AI SDK Tutorial
        </h1>
        <p className="text-muted-foreground max-w-2xl text-balance">
          A hands-on tour of Vercel AI SDK v6. Seven small lessons, one per
          branch. Start with the primer, then work through them in order.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button render={<Link href="/intro" />}>
            <BookOpenIcon data-icon="inline-start" />
            How LLMs work — primer
          </Button>
          <Button variant="outline" render={<Link href="/lesson-01-basics" />}>
            Start lesson 01
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        </div>
      </header>

      <Separator />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">Lessons</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {lessons.map((lesson) => (
            <Card key={lesson.n} className="flex flex-col">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="font-mono">
                    {lesson.n}
                  </Badge>
                  <code className="text-muted-foreground text-xs">
                    {lesson.branch}
                  </code>
                </div>
                <CardTitle className="text-base">{lesson.title}</CardTitle>
                <CardDescription>{lesson.blurb}</CardDescription>
              </CardHeader>
              <CardFooter className="mt-auto">
                <Button
                  variant="ghost"
                  size="sm"
                  render={<Link href={lesson.href} />}
                >
                  Open
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Cumulative branches: each branch contains all prior lessons. Run{" "}
          <code className="bg-muted rounded px-1 py-0.5">
            git diff lesson-01-basics lesson-02-tools
          </code>{" "}
          to see what each lesson adds.
        </p>
      </section>
    </main>
  )
}
