import OpenAI from "openai";
import { maxChunkCharacters } from "../../../lib/chunk-text";
import { embeddingBatchSize, maxQuestionLength } from "../../../lib/embeddings";
import { createEmbeddings } from "../../../lib/create-embeddings";

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
    return Response.json({ error: "Send the chunks as JSON." }, { status: 415 });
  }

  const body = await request.json().catch(() => null);
  const isQuestion = body?.question !== undefined;
  const chunks = isQuestion ? [body.question] : body?.chunks;
  if (!Array.isArray(chunks) || chunks.length < 1 || chunks.length > embeddingBatchSize) {
    return Response.json({ error: `Send between 1 and ${embeddingBatchSize} chunks per request.` }, { status: 400 });
  }
  if (isQuestion) {
    if (body.chunks !== undefined || typeof body.question !== "string" || !body.question.trim() || body.question.length > maxQuestionLength) {
      return Response.json({ error: "Send one question between 1 and 4,000 characters." }, { status: 400 });
    }
  } else if (!chunks.every((text) => typeof text === "string" && text.trim() && Array.from(text).length <= maxChunkCharacters)) {
    return Response.json({ error: `Each chunk needs text and can contain up to ${maxChunkCharacters} characters.` }, { status: 400 });
  }
  if (!process.env.OPENAI_API_KEY) {
    return Response.json({ error: "Set OPENAI_API_KEY on the server." }, { status: 503 });
  }

  try {
    const openai = new OpenAI({ timeout: 45_000, maxRetries: 0 });
    const batch = await createEmbeddings(openai, chunks, request.signal);
    if (!batch) {
      return Response.json({ error: "OpenAI returned an incomplete embedding batch. Try again." }, { status: 502 });
    }
    return Response.json(batch);
  } catch (error) {
    if (error instanceof OpenAI.APIError) {
      if (error.status === 401 || error.status === 403) {
        return Response.json({ error: "Check the project key and its Embeddings request permission." }, { status: 502 });
      }
      if (error.status === 429) {
        return Response.json({ error: "OpenAI reached a usage limit. Check project billing or retry shortly." }, { status: 429 });
      }
    }
    return Response.json({ error: "Could not generate this batch. Please try again." }, { status: 502 });
  }
}
