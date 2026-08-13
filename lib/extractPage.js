import * as cheerio from "cheerio";

/**
 * Fetches a live URL server-side and extracts everything the GEO/AEO
 * audit needs: rendered text, heading structure, schema blocks, meta
 * tags, image alt coverage, and byline/date signals.
 *
 * Runs on the server (Vercel serverless function), so there is no
 * browser-extension or client-sandbox dependency — this is the piece
 * that lets anyone with the deployed URL run an audit with just a
 * page URL, no paste-box and no claude-in-chrome required.
 */
export async function extractPage(url) {
  let res;
  try {
    res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; CallboxGEOAudit/1.0; +https://www.callboxinc.com)",
      },
      redirect: "follow",
    });
  } catch (err) {
    throw new Error("Could not reach that URL: " + err.message);
  }

  if (!res.ok) {
    throw new Error("Page returned HTTP " + res.status + " " + res.statusText);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  // Strip script/style/nav noise before extracting visible text
  const $body = $("body").clone();
  $body.find("script, style, noscript, svg").remove();
  const visibleText = $body
    .text()
    .replace(/\s+/g, " ")
    .replace(/ +\n/g, "\n")
    .trim();

  const h1s = $("h1")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  const h2s = $("h2")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);
  const h3s = $("h3")
    .map((_, el) => $(el).text().trim())
    .get()
    .filter(Boolean);

  const schemaBlocks = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).contents().text());
      const types = Array.isArray(parsed)
        ? parsed.map((p) => p["@type"]).filter(Boolean)
        : [parsed["@type"]].filter(Boolean);
      schemaBlocks.push(...types);
    } catch {
      schemaBlocks.push("parse-error");
    }
  });

  const images = $("img");
  const imagesTotal = images.length;
  let imagesMissingAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (!alt || !alt.trim()) imagesMissingAlt++;
  });

  const metaDescription = $('meta[name="description"]').attr("content") || null;
  const ogType = $('meta[property="og:type"]').attr("content") || null;
  const ogTitle = $('meta[property="og:title"]').attr("content") || null;
  const canonical = $('link[rel="canonical"]').attr("href") || null;
  const title = $("title").text().trim() || null;

  const authorByline =
    $('[class*="author"], [class*="byline"], [rel="author"]').length > 0;

  const lastUpdatedVisible = /updated|last modified|published on/i.test(
    visibleText
  );

  const faqSchemaPresent = schemaBlocks.includes("FAQPage");
  const organizationSchemaPresent = schemaBlocks.includes("Organization");

  return {
    url,
    fetchedAt: new Date().toISOString(),
    title,
    metaDescription,
    ogType,
    ogTitle,
    canonical,
    h1s,
    h2s,
    h3Count: h3s.length,
    h3s,
    schemaBlocks,
    faqSchemaPresent,
    organizationSchemaPresent,
    authorByline,
    lastUpdatedVisible,
    imagesTotal,
    imagesMissingAlt,
    visibleText: visibleText.slice(0, 18000), // cap to keep audit prompt reasonable
    visibleTextTruncated: visibleText.length > 18000,
  };
}
