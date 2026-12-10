import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "MY_GEMINI_API_KEY") {
    return undefined;
  }
  return key;
}

function createAiClient(): GoogleGenAI | null {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, retries = 2, delayMs = 800): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = typeof err === "object" && err !== null && "status" in err ? (err as { status?: number }).status : undefined;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, "");
  } catch {
    return "source";
  }
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

interface LiveNewsItem {
  title: string;
  url: string;
  sourceName: string;
  sourceDomain: string;
  pubDate: string;
}

async function fetchGoogleNewsRss(query: string): Promise<LiveNewsItem[]> {
  try {
    const endpoint = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(5000),
      headers: { "User-Agent": "TruthScan-Verifier/1.0" },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items: LiveNewsItem[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/g;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < 6) {
      const block = match[1];
      const titleMatch = /<title>([\s\S]*?)<\/title>/.exec(block);
      const linkMatch = /<link>([\s\S]*?)<\/link>/.exec(block);
      const dateMatch = /<pubDate>([\s\S]*?)<\/pubDate>/.exec(block);
      const sourceMatch = /<source(?:\s+url="([^"]*)")?>([\s\S]*?)<\/source>/.exec(block);

      const title = titleMatch ? decodeXmlEntities(titleMatch[1]) : "";
      const url = linkMatch ? decodeXmlEntities(linkMatch[1]) : "";
      const pubDate = dateMatch ? decodeXmlEntities(dateMatch[1]) : "";
      const sourceUrl = sourceMatch?.[1] ? decodeXmlEntities(sourceMatch[1]) : url;
      const sourceName = sourceMatch?.[2] ? decodeXmlEntities(sourceMatch[2]) : extractDomain(sourceUrl);

      if (title && url) {
        items.push({
          title,
          url,
          sourceName,
          sourceDomain: extractDomain(sourceUrl),
          pubDate,
        });
      }
    }
    return items;
  } catch {
    return [];
  }
}

interface WikiSearchResult {
  title: string;
  snippet: string;
  url: string;
}

async function fetchWikipediaSearch(query: string): Promise<WikiSearchResult[]> {
  try {
    const endpoint = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`;
    const res = await fetch(endpoint, {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": "TruthScan-Verifier/1.0" },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      query?: { search?: Array<{ title?: string; snippet?: string }> };
    };
    const results = data?.query?.search;
    if (!Array.isArray(results)) return [];
    return results
      .filter((r) => typeof r.title === "string" && r.title.trim().length > 0)
      .map((r) => {
        const title = r.title!.trim();
        const cleanSnippet = (r.snippet || "").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").trim();
        return {
          title,
          snippet: cleanSnippet,
          url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, "_"))}`,
        };
      });
  } catch {
    return [];
  }
}

function buildFallbackSearchQuery(text: string): string {
  const stopWords = new Set([
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "of", "with",
    "by", "from", "is", "are", "was", "were", "be", "been", "being", "that", "this",
    "these", "those", "it", "its", "as", "has", "have", "had", "will", "would", "can",
    "could", "should", "yesterday", "today", "tomorrow", "breaking", "urgent", "exposed",
    "confirmed", "reportedly", "according", "share", "before", "deleted", "says", "said",
  ]);
  const words = text
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 2 && !stopWords.has(w.toLowerCase()));
  return words.slice(0, 8).join(" ") || text.slice(0, 80);
}

interface RawGroundingSource {
  title: string;
  url: string;
  domain: string;
}

interface StructuredAnalysisPayload {
  verdict: "LIKELY_REAL" | "LIKELY_FAKE" | "UNVERIFIED";
  confidenceScore: number;
  summary: string;
  detailedExplanation: string;
  factVsPredictionNote: string;
  claims: Array<{
    statement: string;
    status: "SUPPORTED" | "CONTRADICTED" | "UNVERIFIED";
    rationale: string;
  }>;
  suspiciousPhrases: Array<{
    phrase: string;
    reason: string;
    severity: "HIGH" | "MEDIUM";
  }>;
  recommendation: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Health & AI readiness check
  app.get("/api/health", (_req: Request, res: Response) => {
    const aiConfigured = Boolean(getApiKey());
    res.json({
      ok: true,
      aiConfigured,
      demoMode: !aiConfigured,
    });
  });

  // AI News Verification Endpoint
  app.post("/api/analyze", async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === "string" ? req.body.text : "";
    const text = rawText.trim();

    if (!text) {
      return res.status(400).json({
        error: "EMPTY_INPUT",
        message: "Please enter a news article, headline, or social media post to analyze.",
      });
    }

    if (text.length < 15) {
      return res.status(400).json({
        error: "INPUT_TOO_SHORT",
        message: "Please provide at least 15 characters so TruthScan can extract meaningful claims.",
      });
    }

    if (text.length > 15000) {
      return res.status(400).json({
        error: "INPUT_TOO_LONG",
        message: "Submitted text exceeds the 15,000-character limit. Please trim the excerpt and try again.",
      });
    }

    const ai = createAiClient();
    if (!ai) {
      return res.status(503).json({
        error: "AI_NOT_CONFIGURED",
        demoMode: true,
        message:
          "No GEMINI_API_KEY is configured on the server. TruthScan is currently running in Demo Mode — please explore the curated sample demonstrations or configure GEMINI_API_KEY in your server environment.",
      });
    }

    try {
      const todayIso = new Date().toISOString().slice(0, 10);
      let searchFindings = "";
      const sourcesMap = new Map<string, RawGroundingSource>();

      // Stage 1A: Try Gemini Google Search Grounding first
      const groundingPrompt = `Current date: ${todayIso}.
You are a neutral, rigorous fact-checking research analyst.
Analyze the following submitted news text, identify its specific factual claims, and use Google Search to check credible news organizations, official institutions, academic publications, and established fact-checking databases.

Submitted text:
"""
${text}
"""

Provide an objective research summary detailing what search evidence supports, contradicts, or leaves unverified for each key claim.`;

      try {
        const searchResponse = await withRetry(() =>
          ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: groundingPrompt,
            config: {
              tools: [{ googleSearch: {} }],
            },
          })
        );

        searchFindings = searchResponse.text ?? "";
        const chunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          for (const chunk of chunks) {
            const web = chunk?.web;
            if (web?.uri && typeof web.uri === "string") {
              const cleanUrl = web.uri.trim();
              if (!sourcesMap.has(cleanUrl)) {
                sourcesMap.set(cleanUrl, {
                  title: (web.title && web.title.trim()) || extractDomain(cleanUrl),
                  url: cleanUrl,
                  domain: extractDomain(cleanUrl),
                });
              }
            }
          }
        }
      } catch {
        // Stage 1B: Live Web Fallback via Google News RSS & Wikipedia Search
        let searchQuery = buildFallbackSearchQuery(text);
        try {
          const queryGen = await ai.models.generateContent({
            model: "gemini-4-hydrogen",
            contents: `Extract one concise 4-to-7 word web search query (keywords only, no quotes) to fact-check the main claim in this text:\n\n${text.slice(0, 1200)}`,
            config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
          });
          const candidateQuery = (queryGen.text ?? "").replace(/["\n\r]/g, " ").trim();
          if (candidateQuery.length >= 3 && candidateQuery.length <= 100) {
            searchQuery = candidateQuery;
          }
        } catch {
          // Keep keyword-extracted fallback query
        }

        const [newsItems, wikiItems] = await Promise.all([
          fetchGoogleNewsRss(searchQuery),
          fetchWikipediaSearch(searchQuery),
        ]);

        for (const item of newsItems) {
          if (!sourcesMap.has(item.url)) {
            sourcesMap.set(item.url, {
              title: item.title,
              url: item.url,
              domain: item.sourceDomain || item.sourceName,
            });
          }
        }
        for (const wiki of wikiItems) {
          if (!sourcesMap.has(wiki.url)) {
            sourcesMap.set(wiki.url, {
              title: `${wiki.title} — Wikipedia`,
              url: wiki.url,
              domain: "en.wikipedia.org",
            });
          }
        }

        const newsSummary =
          newsItems.length > 0
            ? newsItems
                .map((n, i) => `${i + 1}. "${n.title}" — ${n.sourceName} (${n.pubDate || "recent"})`)
                .join("\n")
            : "No matching articles returned from Google News RSS for this query.";

        const wikiSummary =
          wikiItems.length > 0
            ? wikiItems.map((w, i) => `${i + 1}. ${w.title}: ${w.snippet}`).join("\n")
            : "No matching Wikipedia reference entries found.";

        searchFindings = `Live Web Retrieval Query: "${searchQuery}" (Current Date: ${todayIso})

Google News Headlines Found:
${newsSummary}

Wikipedia Reference Snippets:
${wikiSummary}`;
      }

      const discoveredSources = Array.from(sourcesMap.values()).slice(0, 8);

      // Stage 2: Structured Fact-Check Report Generation
      const synthesisPrompt = `Current date: ${todayIso}.
You are TruthScan's verification synthesis engine.
Produce a structured JSON fact-check assessment based on the submitted text and the live web retrieval findings below.

CRITICAL VERIFICATION STANDARDS:
1. Verdict selection:
   - "LIKELY_REAL": Credible retrieved news headlines, official records, or established factual knowledge corroborate the core claims without contradiction.
   - "LIKELY_FAKE": Credible evidence directly contradicts the core claims, OR the text asserts scientifically/legally impossible events, fabricated decrees, or clear hoax mechanics.
   - "UNVERIFIED": Retrieved news results do not corroborate the specific claim, details are too vague (e.g., unnamed sources, unanchored relative dates with no matching news coverage), or evidence is conflicting. Never mark uncorroborated claims as LIKELY_REAL or LIKELY_FAKE.
2. Confidence Score (integer 0 to 100):
   - Measure your evidentiary confidence in the assigned verdict (do NOT default to any fixed number like 40 or 50).
   - High evidentiary alignment or clear factual refutation across multiple sources: 78-96.
   - Moderate alignment (e.g., partial corroboration or strong linguistic hoax cues without external confirmation): 55-77.
   - Weak/sparse evidence or ambiguous short claims with zero corroborating news matches: 18-52, reflecting the exact degree of uncertainty.
3. Distinction:
   - In "factVsPredictionNote", explicitly separate AI linguistic/consistency signals from what the retrieved news/reference sources actually verify or fail to confirm.
4. Suspicious Phrases:
   - Extract ONLY exact verbatim substrings that literally appear inside the "Submitted Text" below (case-sensitive match). If none exist, return an empty array []. Do NOT invent phrases not present in the submitted text.

Submitted Text:
"""
${text}
"""

Live Web & Reference Findings:
"""
${searchFindings}
"""

Discovered Sources: ${discoveredSources.map((s) => `${s.title} (${s.domain})`).join("; ") || "None discovered"}`;

      const structuredResponse = await withRetry(() =>
        ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: synthesisPrompt,
          config: {
            responseMimeType: "application/json",
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                verdict: {
                  type: Type.STRING,
                  description: "Must be one of: LIKELY_REAL, LIKELY_FAKE, UNVERIFIED",
                },
                confidenceScore: {
                  type: Type.INTEGER,
                  description: "Confidence percentage from 0 to 100 reflecting evidence strength.",
                },
                summary: {
                  type: Type.STRING,
                  description: "Concise 1-2 sentence summary of the verification outcome.",
                },
                detailedExplanation: {
                  type: Type.STRING,
                  description: "Clear, objective explanation of why the content is likely real, likely fake, or unverified.",
                },
                factVsPredictionNote: {
                  type: Type.STRING,
                  description: "Explicit distinction between AI predictive signals and verified external facts.",
                },
                claims: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      statement: { type: Type.STRING },
                      status: {
                        type: Type.STRING,
                        description: "Must be one of: SUPPORTED, CONTRADICTED, UNVERIFIED",
                      },
                      rationale: { type: Type.STRING },
                    },
                    required: ["statement", "status", "rationale"],
                  },
                },
                suspiciousPhrases: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phrase: {
                        type: Type.STRING,
                        description: "Exact verbatim substring from the submitted text.",
                      },
                      reason: { type: Type.STRING },
                      severity: {
                        type: Type.STRING,
                        description: "Must be HIGH or MEDIUM",
                      },
                    },
                    required: ["phrase", "reason", "severity"],
                  },
                },
                recommendation: {
                  type: Type.STRING,
                  description: "Actionable guidance for verifying the information before sharing.",
                },
              },
              required: [
                "verdict",
                "confidenceScore",
                "summary",
                "detailedExplanation",
                "factVsPredictionNote",
                "claims",
                "suspiciousPhrases",
                "recommendation",
              ],
            },
          },
        })
      );

      const rawJson = (structuredResponse.text ?? "{}").trim();
      const parsed = JSON.parse(rawJson) as StructuredAnalysisPayload;

      // Normalize verdict and bounds safely
      const allowedVerdicts = new Set(["LIKELY_REAL", "LIKELY_FAKE", "UNVERIFIED"]);
      const verdict = allowedVerdicts.has(parsed.verdict) ? parsed.verdict : "UNVERIFIED";
      const confidenceScore = Math.max(0, Math.min(100, Math.round(Number(parsed.confidenceScore) || 50)));

      // Filter suspicious phrases so only genuine substrings of the submitted text are returned
      const verifiedPhrases = Array.isArray(parsed.suspiciousPhrases)
        ? parsed.suspiciousPhrases.filter(
            (item) =>
              item &&
              typeof item.phrase === "string" &&
              item.phrase.trim().length >= 3 &&
              text.includes(item.phrase)
          )
        : [];

      const normalizedClaims = Array.isArray(parsed.claims)
        ? parsed.claims.map((c) => ({
            statement: String(c.statement ?? ""),
            status:
              c.status === "SUPPORTED" || c.status === "CONTRADICTED" || c.status === "UNVERIFIED"
                ? c.status
                : ("UNVERIFIED" as const),
            rationale: String(c.rationale ?? ""),
          }))
        : [];

      return res.json({
        id: `scan_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        analyzedAt: new Date().toISOString(),
        inputText: text,
        verdict,
        confidenceScore,
        summary: parsed.summary || "Analysis completed.",
        detailedExplanation: parsed.detailedExplanation || "",
        factVsPredictionNote:
          parsed.factVsPredictionNote ||
          "AI predictions evaluate linguistic and contextual patterns alongside available search evidence; verify primary sources directly.",
        claims: normalizedClaims,
        suspiciousPhrases: verifiedPhrases.map((p) => ({
          phrase: p.phrase,
          reason: p.reason,
          severity: p.severity === "HIGH" ? ("HIGH" as const) : ("MEDIUM" as const),
        })),
        sources: discoveredSources,
        recommendation:
          parsed.recommendation ||
          "Cross-check primary institutional sources and multiple independent newsrooms before sharing.",
        isDemoSample: false,
      });
    } catch (err: unknown) {
      console.error("Analysis error:", err);
      const message = err instanceof Error ? err.message : "Failed to analyze news content.";
      const status =
        typeof err === "object" && err !== null && "status" in err ? Number((err as { status?: number }).status) : 500;

      if (status === 403 || status === 400) {
        return res.status(status).json({
          error: "GEMINI_API_ERROR",
          message:
            "The AI verification service could not authenticate or process this request. Please verify GEMINI_API_KEY configuration.",
        });
      }

      if (status === 429) {
        return res.status(429).json({
          error: "RATE_LIMITED",
          message: "Verification service is temporarily rate-limited. Please wait a moment and try again.",
        });
      }

      return res.status(500).json({
        error: "ANALYSIS_FAILED",
        message: `Verification failed: ${message}`,
      });
    }
  });

  // Contact form endpoint
  app.post("/api/contact", (req: Request, res: Response) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    const subject = typeof req.body?.subject === "string" ? req.body.subject.trim() : "";
    const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";

    if (!name || name.length < 2) {
      return res.status(400).json({ error: "INVALID_NAME", message: "Please enter your full name." });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "INVALID_EMAIL", message: "Please provide a valid email address." });
    }
    if (!message || message.length < 10) {
      return res.status(400).json({ error: "INVALID_MESSAGE", message: "Please enter a message of at least 10 characters." });
    }

    return res.json({
      ok: true,
      ticketId: `TS-${Date.now().toString(36).toUpperCase()}`,
      receivedAt: new Date().toISOString(),
      summary: { name, email, subject: subject || "General Inquiry" },
    });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`TruthScan server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
