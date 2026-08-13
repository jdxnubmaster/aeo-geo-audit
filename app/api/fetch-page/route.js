import { NextResponse } from "next/server";
import { extractPage } from "../../../lib/extractPage";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const { url } = body || {};
  if (!url || typeof url !== "string") {
    return NextResponse.json({ error: "Missing 'url'" }, { status: 400 });
  }

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return NextResponse.json({ error: "Not a valid URL" }, { status: 400 });
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return NextResponse.json({ error: "Only http/https URLs are allowed" }, { status: 400 });
  }

  try {
    const pageData = await extractPage(parsed.toString());
    return NextResponse.json({ pageData });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Failed to fetch and extract the page" },
      { status: 502 }
    );
  }
}
