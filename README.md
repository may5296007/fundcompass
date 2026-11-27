# FundCompass

**An investor-education web app built by a licensed mutual fund representative.**
It turns what happens in a one-hour meeting with an advisor into a guided, interactive experience:

- **Learn** – TFSA (CELI), RRSP (REER), RESP (REEE) and FHSA (CELIAPP) with 2026 limits, the 8 types of mutual funds, how risk ratings work, fees (MER, TER, trailing commissions, series), GICs and a glossary.
- **Risk profile** – a 10-question *Know Your Client* assessment that scores risk **tolerance** and risk **capacity** separately, applies suitability caps (short horizons, no emergency fund), then recommends an account and a fund shortlist. Includes a 2,000-path Monte Carlo projection.
- **Fund explorer** – all **133 BMO mutual funds (Series A)** with risk rating, MER, up to 10 years of calendar returns, holdings and asset mix. Sort, filter, compare up to 3 funds, and read a plain-language explanation of every fund.
- **Calculators** – compound growth with monthly contributions, GIC returns, TFSA contribution room.
- **AI assistant ("Compass")** – a chat grounded in the fund dataset, served by a Firebase Cloud Function that calls the Claude API. The API key never reaches the browser. If the function isn't deployed, the chat falls back to an offline keyword mode.

## Tech

| Layer | Stack |
|---|---|
| Front end | React 19, TypeScript, Vite, React Router, Recharts, hand-written CSS (light/dark themes) |
| Data pipeline | Python (`pdfplumber`) – parses BMO's public Fund Facts PDFs, including reading bar-chart values from PDF coordinates |
| Back end | Firebase Hosting + Cloud Functions (Node 22), Anthropic SDK (`claude-opus-5-5`), Secret Manager |

### The data pipeline

`scripts/parse_fund_facts.py` reads each Fund Facts PDF and extracts the fund code, MER/TER, risk rating, objective, distributions, minimums, top 10 holdings, investment mix, best/worst 3-month returns and long-term average return.
Year-by-year returns only exist as a bar chart, so the parser reads the rotated year labels and the value labels by their x-coordinates and matches them. Every fund's result is validated against the sentence in the PDF that says *"the series dropped in value in N of the M years"* – all 130 funds with history pass.

```bash
# 1. download Series A Fund Facts PDFs from https://fundfacts.bmo.com/RetailEnglish/ into a folder
pip install pdfplumber
python scripts/parse_fund_facts.py <pdf-folder> funds_raw.json
python scripts/build_data.py funds_raw.json src/data/funds.json
```

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
```

## Deploy to Firebase

```bash
npm install -g firebase-tools
firebase login
firebase projects:create            # or use an existing project
# put your project id in .firebaserc

# Front end only (free Spark plan):
firebase deploy --only hosting

# With the AI assistant (requires the Blaze pay-as-you-go plan for Cloud Functions):
cd functions && npm install && cd ..
firebase functions:secrets:set ANTHROPIC_API_KEY   # paste a key from console.anthropic.com
firebase deploy
```

The assistant is rate-limited (30 questions per visitor per hour per instance, max 3 instances) to keep API costs predictable.

## Disclaimer

FundCompass is an independent educational project and is not affiliated with, endorsed by, or operated by Bank of Montreal or BMO Investments Inc. Fund data comes from publicly available Fund Facts documents dated May 26, 2026. Nothing on this site is personalized investment advice; mutual funds are not guaranteed and past performance may not be repeated.
