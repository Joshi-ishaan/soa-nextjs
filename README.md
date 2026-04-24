# SoA 2022 Reference Tool

AI-powered search and chat tool for Scales of Accommodation for Defence Services 2022.

## Features
- **Instant Search** — TF-IDF search across 1,579 sections of the document
- **AI Chat** — Ask questions in plain English, get precise answers with page references
- **Table-aware** — Tables properly parsed and included in search/chat context

## Deploy to Vercel (One-time setup)

### Step 1 — Install tools
```bash
npm install -g vercel
```

### Step 2 — Login to Vercel
```bash
vercel login
```

### Step 3 — Deploy
```bash
cd soa-2022-rag
vercel deploy --prod
```

When prompted:
- Set up and deploy? → **Y**
- Which scope? → Select your account
- Link to existing project? → **N**
- Project name? → `soa-2022` (or anything)
- Directory? → **. (current)**

### Step 4 — Set API Key (IMPORTANT)
After deploy, go to:
**Vercel Dashboard → Your Project → Settings → Environment Variables**

Add:
- Name: `ANTHROPIC_API_KEY`
- Value: `sk-ant-your-key-here`
- Environment: Production + Preview + Development

Then redeploy:
```bash
vercel deploy --prod
```

### Done!
Your app is live at `https://soa-2022-xxxx.vercel.app`

## Local Development
```bash
# Create .env.local
echo "ANTHROPIC_API_KEY=sk-ant-your-key" > .env.local

# Install dependencies
npm install

# Run dev server
npm run dev
# Open http://localhost:3000
```

## Notes
- API key is stored as Vercel env variable — never exposed to users
- Search works without any API calls (pure TF-IDF)
- Chat uses Claude Sonnet with RAG — retrieves top 7 relevant sections per query
