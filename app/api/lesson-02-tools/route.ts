import { openai } from "@ai-sdk/openai"
import {
  convertToModelMessages,
  stepCountIs,
  streamText,
  tool,
  type InferUITools,
  type UIMessage,
} from "ai"
import { z } from "zod"

import { CHAT_MODEL } from "@/lib/models"

export const maxDuration = 30

const tools = {
  weather: tool({
    description: "Get the current weather for a city.",
    inputSchema: z.object({
      city: z.string().describe("City name, e.g. Helsinki"),
    }),
    execute: async ({ city }) => {
      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`
      ).then((r) => r.json())
      const place = geo?.results?.[0]
      if (!place) return { error: `Could not locate "${city}".` }

      const w = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,wind_speed_10m`
      ).then((r) => r.json())

      return {
        city: place.name,
        country: place.country,
        temperatureC: w.current.temperature_2m,
        windKph: w.current.wind_speed_10m,
        weatherCode: w.current.weather_code,
      }
    },
  }),
}

export type Lesson02UIMessage = UIMessage<
  unknown,
  never,
  InferUITools<typeof tools>
>

export async function POST(req: Request) {
  const { messages }: { messages: Lesson02UIMessage[] } = await req.json()

  const result = streamText({
    model: openai(CHAT_MODEL),
    system:
      "You are a weather assistant. When the user asks about weather, " +
      "call the `weather` tool. Then summarise the result in one sentence.",
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(3),
    tools,
  })

  return result.toUIMessageStreamResponse()
}
