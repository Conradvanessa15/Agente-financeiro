import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream, type UIMessage } from "ai";
import { ferramentas, instrucoes, MODELO } from "@/lib/agente";

export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();
  const result = streamText({
    model: MODELO,
    instructions: instrucoes(),
    messages: await convertToModelMessages(messages),
    tools: ferramentas,
    stopWhen: isStepCount(10),
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream }) });
}
