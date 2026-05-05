# Moniepoint BRM Performance Analyzer

This project is a pitch-ready prototype for analyzing Moniepoint Cluster Manager Daily Report PDFs. A user uploads a PDF, the app extracts the relevant BRM report text, sends only that text to Gemini, and displays ranked BRM performance tables and charts.

It also includes demo/sample mode, so the app can still be shown during a pitch even without an API key, internet access, or Gemini quota.

## Current Stack

- React for the frontend UI
- Vite for the frontend build
- Netlify Functions for the backend API
- Gemini API through Google AI Studio
- `pdf-parse` for extracting text from uploaded PDFs
- Recharts for charts
- ESLint for code checks

## What The App Does

1. User uploads a PDF report.
2. Browser converts the PDF file to base64.
3. Frontend sends the base64 PDF to `/.netlify/functions/analyze`.
4. Netlify Function converts the PDF into text using `pdf-parse`.
5. Function trims the text down to the likely BRM summary section.
6. Function sends that smaller text section to Gemini.
7. Gemini returns structured JSON.
8. Function validates the JSON.
9. Frontend ranks the BRMs by BO Retention Rate and Terminal Activity Rate.
10. Frontend displays summary cards, ranked tables, and charts.

## Why We Send Only BRM Text To Gemini

Sending the whole PDF to AI can cost more and may be slower. This project first extracts text from the PDF and sends only the report section that likely contains:

- BRM Summary
- Top BO Retention Rate
- Terminal Activity Rate
- BRM names and metric rows

That makes the app cheaper, faster, and better suited for a free-tier prototype.

## Project Structure

```txt
.
|-- index.html
|-- package.json
|-- package-lock.json
|-- vite.config.js
|-- netlify.toml
|-- eslint.config.js
|-- .env.example
|-- .gitignore
|-- README.md
|-- react.jsx
|-- netlify
|   `-- functions
|       `-- analyze.js
`-- src
    |-- App.jsx
    |-- main.jsx
    |-- sampleData.js
    `-- styles.css
```

`react.jsx` is the old original loose component. The real app now runs from `src/App.jsx`.

## Environment Variables

Create a local `.env` file:

```bash
copy .env.example .env
```

On macOS/Linux:

```bash
cp .env.example .env
```

Add your Gemini API key:

```env
GEMINI_API_KEY=your_real_key_here
GEMINI_MODEL=gemini-2.5-flash
```

For Netlify deployment, add the same variables in:

```txt
Netlify Dashboard -> Site settings -> Environment variables
```

## Getting A Gemini API Key

1. Go to `https://aistudio.google.com`.
2. Sign in with a Google account.
3. Open the API key section.
4. Create a Gemini API key.
5. Put it in `.env` locally and in Netlify environment variables when deployed.

Gemini has a developer free tier, but free-tier limits can change. For a pitch/demo, it is a good option. For production, the organization should provide its own approved API/billing account.

## Install

```bash
npm install
```

## Run Locally

Use Netlify Dev so the frontend and serverless function run together:

```bash
npm run dev
```

Netlify Dev usually opens the app at:

```txt
http://localhost:8888
```

The frontend can call the function at:

```txt
/.netlify/functions/analyze
```

## Build

```bash
npm run build
```

The production frontend build is created in:

```txt
dist
```

## Lint

```bash
npm run lint
```

## Package Scripts

```json
{
  "dev": "netlify dev",
  "dev:vite": "vite",
  "build": "vite build",
  "preview": "vite preview",
  "lint": "eslint ."
}
```

`npm run dev` runs Netlify Dev, which starts Vite and makes Netlify Functions available locally.

`npm run build` builds the frontend for deployment.

`npm run lint` checks the code.

## Netlify Configuration

File: `netlify.toml`

```toml
[build]
  command = "npm run build"
  publish = "dist"

[dev]
  command = "npm run dev:vite"
  targetPort = 5173
  port = 8888
  publish = "dist"

[functions]
  directory = "netlify/functions"
  node_bundler = "esbuild"
```

This tells Netlify:

- how to build the frontend
- where the final frontend files live
- where serverless functions live
- how to run the project locally with Netlify Dev

## Frontend Code

Main file: `src/App.jsx`

Important constants:

```js
const BO_THRESHOLD = 92;
const TA_THRESHOLD = 72;
```

These control the green/red performance status:

- BO Retention Rate green if `>= 92`
- Terminal Activity Rate green if `>= 72`

### Main State

`src/App.jsx` uses React state for:

- `file`: selected PDF file
- `loading`: analysis loading state
- `loadMsg`: rotating loading text
- `data`: sorted BRM data for display
- `error`: error message
- `meta`: report summary values
- `activeTab`: selected tab

### Upload Flow

The upload area accepts a PDF by click upload or drag-and-drop.

```js
const handleFile = (selectedFile) => {
  if (!selectedFile) return;

  if (selectedFile.type !== "application/pdf") {
    setError("Please upload a PDF report.");
    return;
  }

  setFile(selectedFile);
  setError(null);
};
```

### Real Analysis Flow

When the user clicks `Analyze & Rank Performance`, the app:

1. Reads the PDF with `FileReader`.
2. Converts it to base64.
3. Sends it to the Netlify function.

```js
const response = await fetch("/.netlify/functions/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ pdfBase64 })
});
```

The frontend does not call Gemini directly and does not contain the API key.

### Demo Mode

Demo data lives in:

```txt
src/sampleData.js
```

The `Try Demo Data` button loads this data instantly:

```js
const loadDemo = () => {
  setError(null);
  setFile(null);
  showReport(sampleReport);
};
```

This is useful for pitching because the app can still demonstrate the dashboard even if API quota, network, or environment variables are not ready.

### Ranking And Summary

After real or demo data is loaded, the app sorts BRMs:

```js
const sortedByBO = [...parsed.brms].sort(
  (a, b) => b.boRetentionRate - a.boRetentionRate
);

const sortedByTA = [...parsed.brms].sort(
  (a, b) => b.terminalActivityRate - a.terminalActivityRate
);
```

Then it counts green performers:

```js
const boGreen = parsed.brms.filter(
  (brm) => brm.boRetentionRate >= BO_THRESHOLD
).length;

const taGreen = parsed.brms.filter(
  (brm) => brm.terminalActivityRate >= TA_THRESHOLD
).length;
```

## Backend Function

Main file:

```txt
netlify/functions/analyze.js
```

This file replaces the old Express backend. It runs as a Netlify Function.

### Request

The frontend sends:

```json
{
  "pdfBase64": "base64_pdf_content"
}
```

### Function Steps

1. Reject non-POST requests.
2. Check `GEMINI_API_KEY`.
3. Read `pdfBase64` from the request body.
4. Convert base64 to a `Buffer`.
5. Extract text from the PDF using `pdf-parse`.
6. Find the most relevant report section.
7. Send that section to Gemini.
8. Parse Gemini's JSON.
9. Validate BRM names and numeric rates.
10. Return clean JSON to the frontend.

### Relevant Text Extraction

The function searches for anchors like:

```js
["brm summary", "top bo retention", "terminal activity", "retention rate"]
```

If it finds one, it sends nearby text to Gemini instead of sending the entire PDF text.

### Gemini Prompt

The function asks Gemini to return exactly this shape:

```json
{
  "date": "...",
  "clusterManager": "...",
  "brms": [
    {
      "name": "...",
      "boRetentionRate": 0.0,
      "terminalActivityRate": 0.0
    }
  ]
}
```

### Response

Success response:

```json
{
  "date": "Demo Report",
  "clusterManager": "Sample Cluster Manager",
  "brms": [
    {
      "name": "Ada Okafor",
      "boRetentionRate": 98.4,
      "terminalActivityRate": 82.1
    }
  ]
}
```

Error response:

```json
{
  "error": "Missing GEMINI_API_KEY environment variable"
}
```

## Deploy To Netlify

1. Push the project to GitHub.
2. Log in to Netlify.
3. Create a new site from the GitHub repo.
4. Set build command:

```bash
npm run build
```

5. Set publish directory:

```txt
dist
```

6. Add environment variables:

```env
GEMINI_API_KEY=your_real_key_here
GEMINI_MODEL=gemini-2.5-flash
```

7. Deploy.
8. Test demo mode first.
9. Test a real PDF upload.

## Rebuilding From Scratch

Create a Vite React app:

```bash
npm create vite@latest . -- --template react
```

Install packages:

```bash
npm install react react-dom recharts @google/genai pdf-parse
```

Install dev tools:

```bash
npm install -D vite @vitejs/plugin-react eslint eslint-plugin-react eslint-plugin-react-hooks globals netlify-cli
```

Create:

```txt
netlify/functions/analyze.js
src/sampleData.js
netlify.toml
.env.example
```

Build the frontend in `src/App.jsx`.

Keep all Gemini API calls inside `netlify/functions/analyze.js`.

Run:

```bash
npm run lint
npm run build
npm run dev
```

## Common Issues

### Demo Works But PDF Analysis Fails

Usually this means the Gemini key is missing, invalid, or out of quota.

Check:

```txt
GEMINI_API_KEY
```

### Function Says No Readable Text Was Found

The PDF may be image-based/scanned instead of text-based. `pdf-parse` works best on PDFs that contain selectable text.

For scanned PDFs, add OCR later.

### Gemini Returned Invalid JSON

The backend catches this and returns an error. A future improvement could retry once with a stricter prompt.

### Netlify Build Fails

Check:

- `npm install` completed
- `netlify.toml` exists
- build command is `npm run build`
- publish directory is `dist`
- environment variables are set in Netlify

## Security Notes

- Never put `GEMINI_API_KEY` in frontend code.
- Never commit `.env`.
- Keep Gemini calls inside Netlify Functions.
- Validate AI output before rendering it.
- Use demo data during pitches so live API issues do not ruin the presentation.

## Prototype Positioning

This is a working prototype, not yet a full organization platform.

For a pitch, the recommended setup is:

```txt
Netlify free hosting
+ Gemini free developer tier
+ demo/sample mode
```

For company-wide production use, the organization should provide:

- official API account
- approved hosting
- authentication
- usage limits
- audit/report history if needed

## Verification

The project was checked with:

```bash
npm run lint
npm run build
```

Both passed after the Netlify + Gemini migration.
