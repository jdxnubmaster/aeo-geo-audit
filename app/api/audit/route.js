import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { SYSTEM_PROMPT, buildUserPrompt } from "../../../lib/auditPrompt";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL_ID = "gemini-3.1-pro-preview";

function parseJSON(text) {
  try {
    const cleaned = text.replace(/```json|```/g, "").trim();
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

export async function POST(req) {
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error: "Server is missing GEMINI_API_KEY. Set it in Vercel project env vars." },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { pageData } = body || {};
  if (!pageData || !pageData.url) {
    return NextResponse.json({ error: "Missing 'pageData' from fetch step" }, { status: 400 });
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: MODEL_ID,
    systemInstruction: SYSTEM_PROMPT,
    generationConfig: {
      // Belt-and-suspenders: ask Gemini for JSON directly via config,
      // in addition to the JSON-only instruction already in SYSTEM_PROMPT.
      // The defensive parseJSON() below still runs regardless, since
      // response_mime_type support/behavior can vary by model version.
      responseMimeType: "application/json",
      maxOutputTokens: 8000,
    },
  });

  try {
    const result = await model.generateContent(buildUserPrompt(pageData));
    const text = result.response.text();
    const parsed = parseJSON(text);

    if (!parsed || !Array.isArray(parsed.elements)) {
      return NextResponse.json(
        { error: "Could not parse a structured audit from the model response." },
        { status: 502 }
      );
    }

    return NextResponse.json({ result: parsed });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Audit request failed" },
      { status: 502 }
    );
  }
}
