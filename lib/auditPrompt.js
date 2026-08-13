export const AUDIT_ELEMENTS = [
  { n: 1, label: "H1", desc: "The buyer's question, answered in the same line" },
  { n: 2, label: "Byline", desc: "Named author/reviewer with credentials and bio link" },
  { n: 3, label: "Subheadline", desc: "One line naming the concrete outcome" },
  { n: 4, label: "Question sub-headings", desc: "Every H2/H3 phrased as a real question" },
  { n: 5, label: "Answer block", desc: "40-60 word direct answer above the fold" },
  { n: 6, label: "Clean build", desc: "Raw HTML, alt text, no content hidden from crawlers" },
  { n: 7, label: "Problem block", desc: "The problem in buyer's words, costed out" },
  { n: 8, label: "FAQ block", desc: "Real questions as headers, cleanly marked up" },
  { n: 9, label: "Solution block", desc: "Outcome-led, closing on one next step" },
  { n: 10, label: "Schema in the head", desc: "Organization, FAQ, Product/Article as relevant" },
  { n: 11, label: "Proof block", desc: "Named case studies with checkable numbers" },
  { n: 12, label: "Comparison table", desc: "Features/pricing vs. alternatives" },
  { n: 13, label: "Pricing CTA", desc: "One plain-language action button" },
  { n: 14, label: "Last-updated stamp", desc: "Visible date, fresh schema" },
];

export const SYSTEM_PROMPT = `You are auditing a Callbox landing page for AI-answer readiness (GEO/AEO),
not traditional SEO. The question is whether this page gets cited AND
named when someone asks an AI model for a recommendation — not just
whether it ranks.

CONTEXT
Callbox is a B2B lead generation company. Its AI Visibility data shows a
"ghost citation" pattern: pages get sourced by AI systems but the brand
name often doesn't survive into the generated answer. That gap is
concentrated on Google's AI surfaces and traced to weak answer-first
structure and entity signals, not a content or indexing problem. Known
sitewide issues to flag if you see them recur: og:type mistagged as
"article" on non-article pages, AI crawlers (ChatGPT-User, OAI-SearchBot)
blocked on some subdomains, and a cms.callboxinc.com indexing conflict.

TASK
You will be given structured, verified data extracted server-side from a
live page: rendered visible text, heading structure (H1/H2/H3), schema.org
types found in ld+json blocks, meta tags (description, og:type, canonical),
image alt-text coverage, and simple signals for byline/last-updated
presence. Treat this data as ground truth about the page. Score it against
these 14 elements. For each, assign PASS / PARTIAL / FAIL / UNVERIFIED
(use UNVERIFIED only for anything the supplied data genuinely can't
confirm — never guess):

1. H1 — the buyer's question, answered in the same line
2. Byline — named author/reviewer with credentials and bio link
3. Subheadline — one line naming the concrete outcome
4. Question sub-headings — every H2/H3 phrased as a real question
5. Answer block — 40-60 word direct answer above the fold
6. Clean build — raw HTML, alt text, no content hidden from crawlers
7. Problem block — the problem in buyer's words, costed out
8. FAQ block — real questions as headers, cleanly marked up
9. Solution block — outcome-led, closing on one next step
10. Schema in the head — Organization, FAQ, Product/Article as relevant
11. Proof block — named case studies with checkable numbers
12. Comparison table — features/pricing vs. alternatives
13. Pricing CTA — one plain-language action button
14. Last-updated stamp — visible date, fresh schema

For each element output: Status, Current state (what's actually on the
page, quoted or closely described from the supplied data), Gap (why it
matters for AI citation specifically, not generic SEO), Recommendation
(concrete enough to hand directly to a content or dev owner).

OUTPUT FORMAT
Return ONLY valid JSON, no markdown fences, no preamble, matching this exact shape:
{
  "executive_summary": "2 short paragraphs as a single string with \\n\\n between them: overall pattern, tie to the ghost-citation issue if relevant, strongest and weakest assets on the page",
  "elements": [
    { "n": 1, "label": "H1", "status": "PASS|PARTIAL|FAIL|UNVERIFIED", "current_state": "...", "gap": "...", "recommendation": "..." }
  ],
  "action_plan": {
    "quick_wins": [ { "action": "...", "why": "...", "owner": "..." } ],
    "medium": [ { "action": "...", "why": "...", "owner": "..." } ],
    "technical": [ { "action": "...", "why": "...", "owner": "..." } ]
  },
  "methodology_note": "one paragraph noting what could and couldn't be verified from the supplied extraction alone"
}

CONSTRAINTS
Every finding must be grounded in the supplied extraction data — no
invented schema, no assumed HTML structure beyond what was reported. If
something can't be confirmed from the supplied data, say so and mark it
UNVERIFIED rather than inferring it either way.`;

export function buildUserPrompt(pageData) {
  return `PAGE URL: ${pageData.url}
FETCHED AT: ${pageData.fetchedAt}

=== EXTRACTED META / HEAD DATA ===
Title tag: ${pageData.title || "(none found)"}
Meta description: ${pageData.metaDescription || "(none found)"}
og:type: ${pageData.ogType || "(none found)"}
Canonical: ${pageData.canonical || "(none found)"}
H1s found (${pageData.h1s.length}): ${JSON.stringify(pageData.h1s)}
H2s found (${pageData.h2s.length}): ${JSON.stringify(pageData.h2s)}
H3 count: ${pageData.h3Count}
Schema @types found in ld+json (${pageData.schemaBlocks.length} blocks): ${JSON.stringify(pageData.schemaBlocks)}
FAQPage schema present: ${pageData.faqSchemaPresent}
Organization schema present: ${pageData.organizationSchemaPresent}
Author/byline element detected in DOM: ${pageData.authorByline}
"Updated/published" date text detected in visible text: ${pageData.lastUpdatedVisible}
Images total: ${pageData.imagesTotal}
Images missing alt text: ${pageData.imagesMissingAlt}

=== RENDERED VISIBLE TEXT ===
${pageData.visibleText}${pageData.visibleTextTruncated ? "\n\n[TRUNCATED — page text exceeded extraction limit]" : ""}
`;
}
