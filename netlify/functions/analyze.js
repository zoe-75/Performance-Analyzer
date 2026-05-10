import { GoogleGenAI } from "@google/genai";
import pdf from "pdf-parse/lib/pdf-parse.js";
import crypto from "crypto";

const GEMINI_MODEL = "gemini-2.5-flash";
const AI_TIMEOUT_MS = Number(process.env.GEMINI_TIMEOUT_MS) || 25000;


const ALLOWED_EMAILS = new Set(
  (process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map(e =>
      e
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "")
    )
    .filter(Boolean)
);

const parseCache = new Map();

/** STRICT PROMPT (UNCHANGED) */
const STRICT_PROMPT = `You are extracting structured data from a report.

Task:
Extract the BRM Summary table.
Exrtact cluster manager full name.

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
* If extraction fails, return { "brms": [] }
`;

const jsonResponse = (status, body) => ({
  statusCode: status,
  headers: { 
    "Content-Type": "application/json" },
  body: JSON.stringify(body),
});


const getCacheKey = (buffer) =>
  crypto.createHash("sha256").update(buffer).digest("hex");



/**
 * ✅ NETLIFY IDENTITY SAFE DECODE (NO JWT SECRET)
 * This replaces jwt.verify entirely
 */


const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("TIMEOUT")), ms)
    ),
  ]);

const callGemini = async (text) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("MISSING_GEMINI_KEY");

  const ai = new GoogleGenAI({ apiKey: key });

  const result = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: `${STRICT_PROMPT}\n\n${text}`,
    config: {
      temperature: 0,
      responseMimeType: "application/json",
    },
  });

  return String(result.text || "").trim();
};

const parseJSON = (text) => {
  return JSON.parse(
    String(text || "")
      .replace(/```json|```/g, "")
      .trim()
  );
};

export const handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    // -------------------------
    // 1. AUTH (SIMPLIFIED)
    // -------------------------


    // -------------------------
    // 2. INPUT VALIDATION
    // -------------------------
    const { pdfBase64 } = JSON.parse(event.body || "{}");

    if (!pdfBase64) {
      return jsonResponse(400, { error: "Missing PDF" });
    }

    const buffer = Buffer.from(pdfBase64, "base64");
    const cacheKey = getCacheKey(buffer);

    if (parseCache.has(cacheKey)) {
      return jsonResponse(200, parseCache.get(cacheKey));
    }



    // -------------------------
    // 3. PDF EXTRACTION
    // -------------------------
    const extracted = await pdf(buffer);
    const text = extracted.text || "";

    const idx = text.toLowerCase().indexOf("brm summary");
    if (idx === -1) {
      return jsonResponse(400, { error: "BRM Summary not found" });
    }

    const section = text.slice(idx, idx + 10000);



    // -------------------------
    // 4. GEMINI CALL
    // -------------------------
    let raw;

    try {
      raw = await withTimeout(callGemini(section), AI_TIMEOUT_MS);
    } catch (e) {
      return jsonResponse(502, { error: "AI failed" });
    }

    let parsed;
    try {
      parsed = parseJSON(raw);
    } catch {
      return jsonResponse(502, { error: "Invalid AI response" });
    }

    const brms = (parsed.brms || []).filter(
      (b) =>
        b?.name &&
        b?.boRetentionRate != null &&
        b?.terminalActivityRate != null
    );

    if (brms.length < 3) {
      return jsonResponse(400, { error: "Invalid extraction" });
    }

    const result = {
      date: parsed.date || "Unknown",
      clusterManager: parsed.clusterManager || "Unknown",
      brms,
    };

    parseCache.set(cacheKey, result);

    return jsonResponse(200, result);
  } catch (err) {
    return jsonResponse(500, {
      error: err.message || "Server error",
    });
  }
};