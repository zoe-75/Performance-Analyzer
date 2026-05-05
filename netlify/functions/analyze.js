import { GoogleGenAI } from "@google/genai";
import pdf from "pdf-parse/lib/pdf-parse.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";

const GEMINI_MODEL = "gemini-2.5-flash";
const AI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 25_000;
const JWT_SECRET = process.env.JWT_SECRET;
const ALLOWED_EMAILS = new Set(
  String(process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

const parseCache = new Map();

/** EXACT prompt — do not modify */
const STRICT_PROMPT = `You are extracting structured data from a report.

Task:
Extract the BRM Summary table.

Return ONLY valid JSON in this format:

{
"date": "string",
"clusterManager": "string",
"brms": [
{
"name": "string",
"boRetentionRate": number,
"terminalActivityRate": number
}
]
}

Rules:

* Extract only real BRM names (2–4 words)
* Ignore headers like "RETENTION RATE", "BRM", etc.
* Convert percentages to numbers (add %)
* Values must be between 0 and 100
* If unsure about a row, skip it
* Do NOT include explanations or text outside JSON
* If extraction fails, return:
  { "brms": [] }

`;

const jsonResponse = (statusCode, body) => ({
  statusCode,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body)
});

const getCacheKey = (pdfBuffer) =>
  crypto.createHash("sha256").update(pdfBuffer).digest("hex");

const sliceBRMSummarySection = (rawText) => {
  const text = String(rawText || "");
  const idx = text.toLowerCase().indexOf("brm summary");
  if (idx === -1) return null;
  return text.slice(idx, idx + 10_000);
};

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(Object.assign(new Error("TIMEOUT"), { code: "TIMEOUT" })), ms)
    )
  ]);

const isGeminiQuotaError = (err) => {
  const code = err?.status ?? err?.statusCode ?? err?.error?.code ?? err?.cause?.status;
  if (code === 429) return true;
  const msg = String(err?.message || "").toLowerCase();
  return msg.includes("429") || msg.includes("resource exhausted") || msg.includes("quota");
};

const parseAIJson = (text) => {
  const cleaned = String(text || "")
    .replace(/```json\s*|```/gi, "")
    .trim();
  return JSON.parse(cleaned);
};

const toFiniteRate = (value) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = parseFloat(String(value).replace(/%/g, "").trim());
    if (Number.isFinite(n)) return n;
  }
  return null;
};

const validateAndFilterBrms = (parsed) => {
  const raw = Array.isArray(parsed?.brms) ? parsed.brms : [];
  const out = [];

  for (const row of raw) {
    if (!row || typeof row.name !== "string") continue;
    const name = row.name.trim();
    if (!name) continue;

    const words = name.split(/\s+/).filter(Boolean);
    if (words.length < 2 || words.length > 4) continue;

    const bo = toFiniteRate(row.boRetentionRate);
    const ta = toFiniteRate(row.terminalActivityRate);
    if (bo === null || ta === null) continue;
    if (bo < 0 || bo > 100 || ta < 0 || ta > 100) continue;

    out.push({
      name,
      boRetentionRate: bo,
      terminalActivityRate: ta
    });
  }

  return out;
};

const normalizeOutput = (parsed, brms) => {
  const date =
    parsed?.date != null && String(parsed.date).trim()
      ? String(parsed.date).trim()
      : "Unknown";
  const clusterManager =
    parsed?.clusterManager != null && String(parsed.clusterManager).trim()
      ? String(parsed.clusterManager).trim()
      : "Unknown";

  return { date, clusterManager, brms };
};

const getBearerToken = (headers = {}) => {
  const authHeader = headers.authorization || headers.Authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim();
};

const getTokenEmail = (decoded) => {
  if (!decoded || typeof decoded !== "object") return "";
  return String(decoded.email || decoded.sub || "").trim().toLowerCase();
};

async function callGemini(sectionText) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    const e = new Error("NO_GEMINI_KEY");
    e.code = "NO_GEMINI_KEY";
    throw e;
  }

  const ai = new GoogleGenAI({ apiKey: key });
  const contents = `${STRICT_PROMPT}\n\n${sectionText}`;

  const result = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: {
      temperature: 0,
      responseMimeType: "application/json"
    }
  });

  return String(result.text ?? "").trim();
}

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  const handlerStart = Date.now();

  try {
    const token = getBearerToken(event.headers);
    if (!token) {
      return jsonResponse(401, { error: "Missing bearer token" });
    }

    if (!JWT_SECRET) {
      return jsonResponse(500, { error: "JWT_SECRET is not configured" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch {
      return jsonResponse(401, { error: "Invalid token" });
    }

    const email = getTokenEmail(decoded);
    if (!email) {
      return jsonResponse(401, { error: "Token has no email identity" });
    }

    if (!ALLOWED_EMAILS.has(email)) {
      return jsonResponse(403, { error: "User is not whitelisted" });
    }

    const { pdfBase64 } = JSON.parse(event.body || "{}");

    if (!pdfBase64 || typeof pdfBase64 !== "string") {
      return jsonResponse(400, { error: "pdfBase64 is required" });
    }

    const pdfBuffer = Buffer.from(pdfBase64, "base64");
    const cacheKey = getCacheKey(pdfBuffer);

    if (parseCache.has(cacheKey)) {
      console.log("[analyze] cache=hit");
      return jsonResponse(200, parseCache.get(cacheKey));
    }

    const extracted = await pdf(pdfBuffer);
    const rawText = String(extracted.text || "");

    if (!rawText.trim()) {
      return jsonResponse(400, { error: "No readable text in PDF" });
    }

    const sectionText = sliceBRMSummarySection(rawText);
    if (!sectionText) {
      return jsonResponse(400, { error: "BRM Summary not found" });
    }

    const aiStart = Date.now();
    let parsed = null;
    let geminiErr = null;

    try {
      const geminiRaw = await withTimeout(callGemini(sectionText), AI_TIMEOUT_MS);
      try {
        parsed = parseAIJson(geminiRaw);
      } catch {
        geminiErr = Object.assign(new Error("INVALID_JSON"), { code: "INVALID_JSON" });
      }
    } catch (err) {
      geminiErr = err;
    }

    const elapsedOnFail = Date.now() - aiStart;

    if (parsed === null) {
      if (geminiErr?.code === "NO_GEMINI_KEY") {
        console.log(`[analyze] provider=Gemini err=no_api_key durationMs=${elapsedOnFail}`);
        return jsonResponse(500, { error: "GEMINI_API_KEY is not configured" });
      }
      if (geminiErr?.code === "TIMEOUT") {
        console.log(`[analyze] provider=Gemini err=timeout durationMs=${elapsedOnFail}`);
        return jsonResponse(504, { error: "Gemini request timed out" });
      }
      if (isGeminiQuotaError(geminiErr)) {
        console.log(`[analyze] provider=Gemini err=quota durationMs=${elapsedOnFail}`);
        return jsonResponse(429, { error: "Gemini quota exceeded" });
      }
      if (geminiErr?.code === "INVALID_JSON") {
        console.log(`[analyze] provider=Gemini err=invalid_json durationMs=${elapsedOnFail}`);
        return jsonResponse(502, { error: "Gemini returned invalid JSON" });
      }
      console.log(
        `[analyze] provider=Gemini err=${geminiErr?.message || "unknown"} durationMs=${elapsedOnFail}`
      );
      return jsonResponse(502, {
        error: geminiErr?.message || "Gemini extraction failed"
      });
    }

    const brms = validateAndFilterBrms(parsed);

    if (brms.length < 3) {
      const elapsed = Date.now() - aiStart;
      console.log(
        `[analyze] provider=Gemini brms=${brms.length} durationMs=${elapsed} validation=failed`
      );
      return jsonResponse(502, { error: "Invalid extraction" });
    }

    const body = normalizeOutput(parsed, brms);
    const elapsed = Date.now() - aiStart;

    console.log(
      `[analyze] provider=Gemini brms=${body.brms.length} durationMs=${elapsed} totalMs=${Date.now() - handlerStart}`
    );

    parseCache.set(cacheKey, body);
    return jsonResponse(200, body);
  } catch (error) {
    console.error("[analyze] error", error);
    return jsonResponse(500, {
      error: error.message || "Could not analyze the PDF"
    });
  }
};
