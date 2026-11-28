# Voice Khata (वॉयस खाता) — Fintech Edition

> **"Bolo, aur hisaab ho gaya."** — The voice-first digital udhaar ledger and billing assistant for Indian kirana store owners.

---

## 📖 Overview

Voice Khata replaces traditional paper notebooks (udhaar diaries) with a production-grade, voice-first ledger. Shopkeepers can simply tap the microphone and speak naturally in **Hindi or Hinglish** (e.g., *"Ramesh ko 500 rupaye ka udhaar diya"* or *"Sita ne 200 diye"*). 

The application uses an advanced **Gemini AI intent parser** with an automatic rule-based fallback parser, updating running balances, generating WhatsApp UPI payment reminders, and providing instant ledger analytics.

---

## 🎨 Fintech Design System

- **Primary Trust Green**: `#0F5132` (Represents money, security, and stability)
- **Warm Saffron / Amber Accent**: `#F59E0B` (Used for microphone actions and key CTAs)
- **Off-White Background**: `#FAF8F3` (Soft warm paper feel)
- **Typography**: `Plus Jakarta Sans` & `Noto Sans Devanagari` for bilingual readability.
- **Dark Mode**: Fully supported via Tailwind CSS v4 CSS variables.

---

## 🚀 Quick Setup (3 Commands)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Run parser unit tests**:
   ```bash
   npm test
   ```

3. **Start development server**:
   ```bash
   npm run dev
   ```

Open `http://localhost:3000` for the marketing landing page (`/`) or `http://localhost:3000/app` for the live app dashboard.

---

## 🛠️ Project Structure

```text
├── server.ts                 # Express server & API routes co-mounted with Vite
├── server/
│   ├── db.ts                 # SQLite database setup, schema, & helpers
│   └── parser/
│       ├── llm.ts            # Gemini API intent parser (@google/genai)
│       ├── rules.ts          # Rule-based fallback parser & number extractor
│       └── rules.test.ts     # Unit tests for parser
├── src/
│   ├── App.tsx               # Fintech landing page & mobile-first app dashboard
│   ├── index.css             # Tailwind CSS & design tokens
│   └── main.tsx              # React DOM entry point
├── package.json              # Dependencies & scripts
└── README.md                 # Detailed documentation
```

---

## 📡 API Reference

- **`POST /api/parse`**
  - *Body*: `{ transcript: string }`
  - *Returns*: `{ intent, customer, amount, confidence }`
- **`GET /api/customers`**
  - *Returns*: List of all customers with computed running balances.
- **`GET /api/customers/:id`**
  - *Returns*: Customer details and chronological transaction ledger.
- **`POST /api/entries`**
  - *Body*: `{ customer, amount, type ('credit' | 'payment'), transcript }`
  - *Returns*: Success status, updated store summary, and customer list.
- **`POST /api/entries/undo`**
  - *Returns*: Undoes the most recent transaction entry.
- **`GET /api/summary`**
  - *Returns*: Total udhaar pending, total collections, and active customer count.
- **`GET /api/settings` & `PUT /api/settings`**
  - *Description*: Manage store profile (Shop name, owner name, UPI VPA ID, phone, address).
- **`GET /api/export/csv`**
  - *Returns*: Downloadable CSV file of all ledger transactions.

---

## 🎙️ Supported Voice Commands & Examples

| Spoken Transcript (Hindi / Hinglish) | Detected Intent | Extracted Data | Action |
| :--- | :--- | :--- | :--- |
| `"Ramesh ko 500 rupaye ka udhaar diya"` | `add_credit` | Ramesh, ₹500 | Increases Ramesh's balance by ₹500 |
| `"Sita ne do sau rupaye diye"` | `add_payment` | Sita, ₹200 | Reduces Sita's balance by ₹200 |
| `"Ramesh ka kitna baaki hai"` | `query_balance` | Ramesh, null | Opens Ramesh's ledger profile |
| `"Sabka hisaab batao"` | `query_all` | null, null | Displays store summary totals |
