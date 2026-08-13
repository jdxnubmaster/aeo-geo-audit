"use client";

import { useState, useMemo } from "react";
import { AUDIT_ELEMENTS } from "../lib/auditPrompt";

const STATUS_STYLE = {
  PASS: { bg: "#eef7f0", fg: "#1e6b3a", bd: "#bfe2c9", dot: "#2f9e52" },
  PARTIAL: { bg: "#fdf5e6", fg: "#8a5a12", bd: "#f0dcae", dot: "#d99a2b" },
  FAIL: { bg: "#fbeaea", fg: "#992727", bd: "#f0c5c5", dot: "#c9403f" },
  UNVERIFIED: { bg: "#f0f0ef", fg: "#5c5c58", bd: "#dcdcd8", dot: "#8f8f89" },
};

const mono = "'DM Mono', monospace";
const serif = "'Libre Baskerville', Baskerville, Georgia, serif";

function StatusPill({ status }) {
  const s = STATUS_STYLE[status] || STATUS_STYLE.UNVERIFIED;
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 10px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: 0.4,
        fontFamily: mono,
        background: s.bg,
        color: s.fg,
        border: "1px solid " + s.bd,
        whiteSpace: "nowrap",
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.dot, flexShrink: 0 }} />
      {status}
    </span>
  );
}

function Loader({ label }) {
  return (
    <div style={{ padding: "40px 20px", textAlign: "center" }}>
      <div style={{ width: 280, margin: "0 auto" }}>
        <div
          style={{
            fontSize: 10,
            fontFamily: mono,
            letterSpacing: 2,
            textTransform: "uppercase",
            color: "#8b8b88",
            marginBottom: 14,
          }}
        >
          {label}
        </div>
        {[80, 55, 92, 68].map((w, i) => (
          <div key={i} style={{ height: 6, borderRadius: 4, background: "#e5e2db", marginBottom: 8, overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: w + "%",
                borderRadius: 4,
                background: "#1a1a2e",
                opacity: 0.5,
                animation: "geoLd 1.7s ease " + i * 0.18 + "s infinite",
              }}
            />
          </div>
        ))}
      </div>
      <style>{`@keyframes geoLd{0%,100%{opacity:.25;transform:scaleX(.94)}50%{opacity:.6;transform:scaleX(1)}}`}</style>
    </div>
  );
}

export default function Page() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [stage, setStage] = useState("");
  const [error, setError] = useState("");
  const [pageData, setPageData] = useState(null);
  const [result, setResult] = useState(null);
  const [tab, setTab] = useState("scorecard");

  const urlValid = useMemo(() => {
    if (!url.trim()) return false;
    try {
      const u = new URL(url.trim());
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  }, [url]);

  const summary = useMemo(() => {
    if (!result) return null;
    const counts = { PASS: 0, PARTIAL: 0, FAIL: 0, UNVERIFIED: 0 };
    (result.elements || []).forEach((e) => {
      if (counts[e.status] !== undefined) counts[e.status]++;
    });
    return counts;
  }, [result]);

  const runAudit = async () => {
    setLoading(true);
    setError("");
    setResult(null);
    setPageData(null);
    setTab("scorecard");
    try {
      setStage("Fetching live page...");
      const fetchRes = await fetch("/api/fetch-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const fetchJson = await fetchRes.json();
      if (!fetchRes.ok) throw new Error(fetchJson.error || "Failed to fetch page");
      setPageData(fetchJson.pageData);

      setStage("Scoring against 14 elements...");
      const auditRes = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageData: fetchJson.pageData }),
      });
      const auditJson = await auditRes.json();
      if (!auditRes.ok) throw new Error(auditJson.error || "Audit failed");
      setResult(auditJson.result);
    } catch (e) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
      setStage("");
    }
  };

  const inpS = {
    width: "100%",
    padding: "11px 14px",
    borderRadius: 8,
    border: "1px solid #d5d2cb",
    background: "#fff",
    color: "#1a1a1a",
    fontSize: 13,
    fontFamily: mono,
    outline: "none",
    boxSizing: "border-box",
  };

  return (
    <div style={{ fontFamily: serif, background: "#f8f7f4", minHeight: "100vh", color: "#1a1a1a" }}>
      <style>{`
        .geo-inp:focus{border-color:#1a1a2e!important;box-shadow:0 0 0 2px rgba(26,26,46,0.08)!important}
        .geo-btn{transition:all .15s}
        .geo-btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 2px 8px rgba(0,0,0,.12)}
        .geo-btn:disabled{opacity:.45;cursor:not-allowed}
        @keyframes geoFade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}
        .geo-fade{animation:geoFade .25s ease both}
      `}</style>

      <div style={{ background: "#1a1a2e", color: "#e8e8f0", padding: "26px 20px 22px" }}>
        <div style={{ maxWidth: 920, margin: "0 auto" }}>
          <div style={{ fontSize: 10, fontFamily: mono, letterSpacing: 2.5, textTransform: "uppercase", color: "#6b6b88", marginBottom: 8 }}>
            GEO / AEO Citation Readiness
          </div>
          <h1 style={{ fontSize: 23, fontWeight: 700, margin: "0 0 6px", lineHeight: 1.25 }}>
            AI-Answer Readiness Audit
          </h1>
          <p style={{ fontSize: 13, color: "#a8a8c0", margin: 0, maxWidth: 640, lineHeight: 1.6 }}>
            Paste a live Callbox URL. This fetches the page server-side and scores it against the
            14-element GEO/AEO framework — whether it gets cited <i>and named</i> in AI answers, not
            just whether it ranks.
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 920, margin: "0 auto", padding: "22px 20px 60px" }}>
        <div style={{ background: "#fff", border: "1px solid #e5e2db", borderRadius: 12, padding: 20, marginBottom: 22 }}>
          <label style={{ fontSize: 11, fontFamily: mono, fontWeight: 600, textTransform: "uppercase", letterSpacing: 1, color: "#8b8b88", display: "block", marginBottom: 6 }}>
            Page URL
          </label>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              className="geo-inp"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && urlValid && !loading && runAudit()}
              placeholder="https://www.callboxinc.com/..."
              style={{ ...inpS, flex: "1 1 320px" }}
            />
            <button
              className="geo-btn"
              onClick={runAudit}
              disabled={!urlValid || loading}
              style={{
                padding: "10px 22px",
                borderRadius: 8,
                border: "none",
                background: "#1a1a2e",
                color: "#fff",
                fontSize: 13,
                fontFamily: mono,
                fontWeight: 600,
                cursor: !urlValid || loading ? "not-allowed" : "pointer",
                flexShrink: 0,
              }}
            >
              {loading ? "Auditing..." : "Run Audit"}
            </button>
          </div>
          {url.trim() && !urlValid && (
            <div style={{ fontSize: 11, color: "#c9403f", fontFamily: mono, marginTop: 6 }}>
              Enter a full URL, including https://
            </div>
          )}
        </div>

        {error && (
          <div style={{ background: "#fbeaea", border: "1px solid #f0c5c5", color: "#992727", borderRadius: 10, padding: "12px 16px", fontSize: 13, marginBottom: 20 }}>
            {error}
          </div>
        )}

        {loading && <Loader label={stage || "Working..."} />}

        {result && !loading && (
          <div className="geo-fade">
            <div style={{ background: "#fff", border: "1px solid #e5e2db", borderLeft: "4px solid #1a1a2e", borderRadius: 10, padding: "18px 20px", marginBottom: 18 }}>
              <div style={{ fontSize: 10, fontFamily: mono, textTransform: "uppercase", letterSpacing: 1.5, color: "#8b8b88", marginBottom: 8 }}>
                Executive Summary
              </div>
              {(result.executive_summary || "").split("\n\n").map((p, i) => (
                <p key={i} style={{ fontSize: 14, lineHeight: 1.75, margin: "0 0 10px", color: "#333" }}>{p}</p>
              ))}
            </div>

            {summary && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 20 }}>
                {["PASS", "PARTIAL", "FAIL", "UNVERIFIED"].map((s) => {
                  const st = STATUS_STYLE[s];
                  return (
                    <div key={s} style={{ flex: "1 1 120px", padding: "12px 14px", borderRadius: 10, background: st.bg, border: "1px solid " + st.bd, textAlign: "center" }}>
                      <div style={{ fontSize: 24, fontWeight: 700, color: st.fg }}>{summary[s]}</div>
                      <div style={{ fontSize: 10, fontFamily: mono, color: st.fg, textTransform: "uppercase", letterSpacing: 1, marginTop: 2 }}>{s}</div>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ display: "flex", borderBottom: "1px solid #e5e2db", marginBottom: 18 }}>
              {[["scorecard", "Scorecard"], ["findings", "Detailed Findings"], ["plan", "Action Plan"], ["method", "Methodology"]].map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  style={{
                    padding: "10px 16px",
                    border: "none",
                    background: "transparent",
                    borderBottom: tab === id ? "2px solid #1a1a2e" : "2px solid transparent",
                    color: tab === id ? "#1a1a2e" : "#8b8b88",
                    fontWeight: tab === id ? 700 : 400,
                    fontSize: 12,
                    fontFamily: mono,
                    cursor: "pointer",
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === "scorecard" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {(result.elements || []).map((el) => (
                  <div key={el.n} style={{ display: "flex", alignItems: "center", gap: 12, padding: "11px 14px", background: "#fff", border: "1px solid #e5e2db", borderRadius: 8 }}>
                    <span style={{ fontSize: 11, fontFamily: mono, color: "#aaa", width: 18, flexShrink: 0 }}>{String(el.n).padStart(2, "0")}</span>
                    <span style={{ fontSize: 13.5, fontWeight: 600, flex: 1 }}>{el.label}</span>
                    <StatusPill status={el.status} />
                  </div>
                ))}
              </div>
            )}

            {tab === "findings" && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {(result.elements || []).map((el) => {
                  const st = STATUS_STYLE[el.status] || STATUS_STYLE.UNVERIFIED;
                  return (
                    <div key={el.n} style={{ background: "#fff", border: "1px solid #e5e2db", borderLeft: "4px solid " + st.dot, borderRadius: 10, padding: "16px 18px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
                        <div style={{ fontSize: 15, fontWeight: 700 }}>
                          <span style={{ color: "#aaa", fontFamily: mono, fontSize: 12, marginRight: 8 }}>{String(el.n).padStart(2, "0")}</span>
                          {el.label}
                        </div>
                        <StatusPill status={el.status} />
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <div>
                          <div style={{ fontSize: 10, fontFamily: mono, color: "#8b8b88", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>Current state</div>
                          <div style={{ fontSize: 13, lineHeight: 1.65, color: "#333" }}>{el.current_state}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: 10, fontFamily: mono, color: "#8b8b88", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>Gap</div>
                          <div style={{ fontSize: 13, lineHeight: 1.65, color: "#333" }}>{el.gap}</div>
                        </div>
                        <div style={{ background: "#f8f7f4", borderRadius: 8, padding: "10px 12px" }}>
                          <div style={{ fontSize: 10, fontFamily: mono, color: "#8b8b88", textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 }}>Recommendation</div>
                          <div style={{ fontSize: 13, lineHeight: 1.65, color: "#1a1a1a" }}>{el.recommendation}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "plan" && result.action_plan && (
              <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
                {[
                  ["quick_wins", "Quick Wins", "Content, no dev", "#16a34a"],
                  ["medium", "Medium", "Content + design", "#e67e22"],
                  ["technical", "Technical", "Dev / schema", "#8b5cf6"],
                ].map(([key, label, sub, color]) => {
                  const items = result.action_plan[key] || [];
                  return (
                    <div key={key}>
                      <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 }}>
                        <span style={{ fontSize: 15, fontWeight: 700, color }}>{label}</span>
                        <span style={{ fontSize: 11, fontFamily: mono, color: "#8b8b88" }}>{sub}</span>
                      </div>
                      {items.length === 0 ? (
                        <div style={{ fontSize: 12, color: "#aaa", fontFamily: mono, padding: "8px 0" }}>No items in this tier</div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          {items.map((it, i) => (
                            <div key={i} style={{ background: "#fff", border: "1px solid #e5e2db", borderLeft: "4px solid " + color, borderRadius: 8, padding: "12px 14px" }}>
                              <div style={{ fontSize: 13.5, fontWeight: 600, marginBottom: 6 }}>{it.action}</div>
                              <div style={{ fontSize: 12.5, color: "#555", lineHeight: 1.6, marginBottom: 6 }}>{it.why}</div>
                              <div style={{ display: "inline-block", fontSize: 10, fontFamily: mono, color: "#8b8b88", background: "#f0f0ef", padding: "2px 8px", borderRadius: 5 }}>
                                OWNER: {it.owner}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {tab === "method" && (
              <div style={{ background: "#fff", border: "1px solid #e5e2db", borderRadius: 10, padding: "16px 18px", fontSize: 13, lineHeight: 1.75, color: "#333" }}>
                {result.methodology_note}
                {pageData && (
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid #eee", fontSize: 12, fontFamily: mono, color: "#8b8b88" }}>
                    Fetched: {new Date(pageData.fetchedAt).toLocaleString()} · {pageData.imagesTotal} images ·{" "}
                    {pageData.schemaBlocks.length} schema blocks
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {!result && !loading && !error && (
          <div style={{ padding: 40, borderRadius: 12, border: "2px dashed #d5d2cb", textAlign: "center", color: "#8b8b88" }}>
            <div style={{ fontSize: 30, marginBottom: 10 }}>📡</div>
            <div style={{ fontSize: 14, fontFamily: mono }}>Paste a URL above and run the audit.</div>
          </div>
        )}

        <details style={{ marginTop: 30 }}>
          <summary style={{ cursor: "pointer", fontSize: 12, fontFamily: mono, color: "#8b8b88", textTransform: "uppercase", letterSpacing: 1 }}>
            Reference — the 14 scored elements
          </summary>
          <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 4 }}>
            {AUDIT_ELEMENTS.map((el) => (
              <div key={el.n} style={{ display: "flex", gap: 10, fontSize: 12.5, padding: "7px 10px", background: "#fff", border: "1px solid #e5e2db", borderRadius: 6 }}>
                <span style={{ fontFamily: mono, color: "#aaa", width: 18, flexShrink: 0 }}>{String(el.n).padStart(2, "0")}</span>
                <span style={{ fontWeight: 600, flexShrink: 0, minWidth: 150 }}>{el.label}</span>
                <span style={{ color: "#666" }}>{el.desc}</span>
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
