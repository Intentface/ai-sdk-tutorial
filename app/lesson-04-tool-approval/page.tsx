"use client"

import Link from "next/link"
import { useState } from "react"
import { useChat } from "@ai-sdk/react"
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithApprovalResponses,
} from "ai"
import {
  ArrowLeftIcon,
  CheckIcon,
  MailIcon,
  SendIcon,
  SquareIcon,
  XIcon,
} from "lucide-react"

import type { Lesson04UIMessage } from "@/app/api/lesson-04-tool-approval/route"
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
  const { messages, sendMessage, addToolApprovalResponse, status, stop } =
    useChat<Lesson04UIMessage>({
      transport: new DefaultChatTransport({
        api: "/api/lesson-04-tool-approval",
      }),
      sendAutomaticallyWhen:
        lastAssistantMessageIsCompleteWithApprovalResponses,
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
          Lesson 04 · lesson-04-tool-approval
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight">
          Tool approval (human-in-the-loop)
        </h1>
        <p className="text-muted-foreground">
          A tool flagged with <code>needsApproval</code> halts before
          executing. The user approves or denies inline; only on approve does{" "}
          <code>execute</code> run.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">What this lesson teaches</CardTitle>
          <CardDescription>
            Mark sensitive tools with <code>needsApproval: true</code> (or a
            function for dynamic gating). The tool part state becomes{" "}
            <code>approval-requested</code>. Render approve / deny in the
            chat, call <code>addToolApprovalResponse</code>, and use{" "}
            <code>lastAssistantMessageIsCompleteWithApprovalResponses</code>{" "}
            to auto-resume.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="bg-muted overflow-x-auto rounded-md p-3 text-xs leading-relaxed">
            {`sendEmail: tool({
  inputSchema: z.object({ to, subject, body }),
  needsApproval: true,            // halt before execute
  execute: async (args) => { ... },
})

// client
addToolApprovalResponse({
  id: part.approval.id,
  approved: true,
})`}
          </pre>
          <p className="text-muted-foreground mt-2 text-xs">
            Try: &ldquo;Email valtteri@intentface.com — let him know lesson 4
            is done.&rdquo;
          </p>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground py-8 text-center text-sm">
            Ask the assistant to send an email. Nothing actually goes out —
            this is a mock provider.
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
              if (part.type === "tool-sendEmail") {
                return (
                  <SendEmailToolPart
                    key={i}
                    part={part}
                    onApprove={(id) =>
                      addToolApprovalResponse({ id, approved: true })
                    }
                    onDeny={(id) =>
                      addToolApprovalResponse({ id, approved: false })
                    }
                  />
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
            placeholder="Ask to send an email…"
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
              The tool can&apos;t run until you approve.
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

type SendEmailPart = Extract<
  Lesson04UIMessage["parts"][number],
  { type: "tool-sendEmail" }
>

function SendEmailToolPart({
  part,
  onApprove,
  onDeny,
}: {
  part: SendEmailPart
  onApprove: (id: string) => void
  onDeny: (id: string) => void
}) {
  return (
    <div className="border-border bg-card mt-2 flex flex-col gap-2 rounded-md border p-3 text-xs">
      <div className="text-muted-foreground flex items-center gap-1.5">
        <MailIcon className="size-3" />
        <span className="font-mono">tool-sendEmail</span>
        <Badge variant="outline" className="ml-auto font-mono text-[10px]">
          {part.state}
        </Badge>
      </div>

      {part.input && (
        <div className="bg-muted flex flex-col gap-1 rounded p-2">
          <div>
            <span className="text-muted-foreground">to: </span>
            {part.input.to}
          </div>
          <div>
            <span className="text-muted-foreground">subject: </span>
            {part.input.subject}
          </div>
          <pre className="text-muted-foreground whitespace-pre-wrap">
            {part.input.body}
          </pre>
        </div>
      )}

      {part.state === "approval-requested" && (
        <div className="flex gap-2">
          <Button size="sm" onClick={() => onApprove(part.approval.id)}>
            <CheckIcon data-icon="inline-start" />
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onDeny(part.approval.id)}
          >
            <XIcon data-icon="inline-start" />
            Deny
          </Button>
        </div>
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
