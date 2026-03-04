# CLAUDE.md — PortfolioCOP: Inversiones Colombia

> This file provides context, conventions, and workflows for AI assistants working on this codebase.

---

## Project Overview

**PortfolioCOP** is a personal investment portfolio tracker tailored for Colombian investors. It supports tracking assets in both COP (Colombian Peso) and USD, with weighted-average-cost (WAC) calculations, dual-currency accounting, CDT/fixed-income projections, and a dashboard with pie-chart visualization.

**Tech Stack:**
- React 19 + TypeScript (ES2022)
- Vite 6 (build tool, dev server on port 3000)
- Tailwind CSS (CDN via import map in `index.html`)
- Recharts (pie chart)
- Lucide React (icons)
- LocalStorage (persistence — no backend)

---

## Repository Structure

```
PORTAFOLIO-FINANZAS/
├── index.html            # HTML shell; loads Tailwind CDN + ESM import map
├── index.tsx             # React entry point — mounts <App /> in StrictMode
├── App.tsx               # Root component: state, business logic, layout
├── types.ts              # All TypeScript interfaces and union types
├── constants.ts          # INITIAL_ASSETS, INITIAL_TRANSACTIONS, COLORS
├── metadata.json         # App metadata (name, description)
├── vite.config.ts        # Vite config: port 3000, @ alias, GEMINI_API_KEY env
├── tsconfig.json         # TS config: ES2022, ESNext modules, @ path alias
├── package.json          # Dependencies and npm scripts
├── components/
│   ├── Dashboard.tsx     # Portfolio KPIs, assets table, pie chart
│   ├── AssetForms.tsx    # NewAssetForm + TransactionForm (create/edit)
│   └── TransactionList.tsx # Filterable transaction history table
└── utils/
    └── financials.ts     # WAC, CDT projection, currency formatting, history replay
```

---

## Core Concepts

### Asset Types
Defined in `types.ts` as `AssetType` enum:
`STOCK | ETF | BOND | INVESTMENT_FUND | FIDUCIA | FIXED_INCOME | REAL_ESTATE`

CDT-specific fields (`cdtTerm`, `cdtRate`) are only relevant for `FIXED_INCOME`.

### Dual-Currency Tracking
Every `Asset` stores cost in two ways:
- `avgPriceOriginal` — in the asset's native currency (COP or USD)
- `avgPriceCOP` — always in COP (converted via TRM at purchase time)

The global TRM (exchange rate USD→COP) is stored in `localStorage` and managed in `Dashboard.tsx`.

### Weighted Average Cost (WAC)
`utils/financials.ts:calculateNewWAC()` recalculates WAC on every BUY:
```
newAvg = (currentQty × currentAvg + newQty × newPrice) / (currentQty + newQty)
```
On SELL, only quantity changes; the average price stays the same.

### Transaction History Replay
When a transaction is edited, `recalculateAssetFromHistory()` sorts all transactions by date and replays them from scratch to produce a correct quantity and WAC. This is the source of truth for asset state.

---

## State Management

All state lives in `App.tsx` using React hooks:

| State | Type | Persisted |
|---|---|---|
| `assets` | `Asset[]` | `localStorage` (`portfolio_assets`) |
| `transactions` | `Transaction[]` | `localStorage` (`portfolio_transactions`) |
| `activeTab` | `'dashboard' \| 'records'` | No |
| `editingAsset` | `Asset \| null` | No |
| `editingTransaction` | `Transaction \| null` | No |
| `txFilters` | `TransactionFilters` | No |

State flows down via props; no global store (no Redux/Zustand/Context).

---

## Development Workflow

### Setup
```bash
npm install
npm run dev       # Dev server at http://localhost:3000
```

### Build & Preview
```bash
npm run build     # Outputs to /dist
npm run preview   # Preview production build locally
```

### Environment Variables
Create a `.env.local` file if Gemini AI integration is needed:
```
GEMINI_API_KEY=your_key_here
```
This is exposed to the app via `vite.config.ts` under `define`.

---

## Code Conventions

### Language
- **UI text is in Spanish** (target users are Colombian investors). Keep all user-facing strings in Spanish.
- Variable/function names use English for code; Spanish only for user-facing labels.

### TypeScript
- All types and interfaces are in `types.ts`. Add new types there, not inline.
- Use the `@/` path alias (maps to repository root) for all imports.
- No `any` types. Prefer explicit interface definitions.

### Styling
- **Tailwind CSS only** — no CSS files, no CSS-in-JS.
- Dark theme by default: `bg-slate-900`, `bg-slate-800`, `bg-slate-700`.
- Text: `text-white`, `text-slate-300`, `text-slate-400`.
- Accent colors: `emerald` for positive/buy, `red` for negative/sell.
- Responsive utilities: `sm:`, `md:`, `lg:` breakpoints.
- Chart colors are centralized in `constants.ts` (`COLORS` array).

### Components
- One component per file (except `AssetForms.tsx` which bundles two closely-related forms).
- Functional components only — no class components.
- Props typed with inline interfaces or imported types.
- Keep components focused; business logic belongs in `App.tsx` or `utils/`.

### Financial Logic
- All monetary arithmetic belongs in `utils/financials.ts`.
- Always use `formatCurrency()` from `utils/financials.ts` for display; it uses `es-CO` locale.
- COP: 0 decimal places. USD: 2 decimal places.
- Market values are currently **mocked** (1 % gain for FIXED_INCOME, 5 % for others). Real market data integration would need this to change.

### File Naming
- Components: `PascalCase.tsx`
- Utilities: `camelCase.ts`
- Types/constants: `camelCase.ts` at root level

---

## Key Data Flows

### Adding a BUY transaction
1. User fills `TransactionForm` → calls `App.handleAddTransaction()`
2. `calculateNewWAC()` updates the matching `Asset`
3. New `Transaction` appended to `transactions`
4. Both arrays saved to `localStorage`

### Adding a SELL transaction
1. Same form, type set to SELL
2. App validates `quantity ≤ asset.quantity`
3. Asset quantity decremented; average price unchanged
4. Transaction saved

### Editing a transaction
1. `editingTransaction` state set → form pre-populated
2. On submit, old transaction replaced in array
3. `recalculateAssetFromHistory()` replays all transactions for that asset → asset updated
4. Both arrays saved to `localStorage`

### Editing an asset (metadata only)
1. `editingAsset` state set → `NewAssetForm` pre-populated
2. Only non-financial fields editable (ticker, name, type, CDT fields)
3. Financial fields (quantity, avgPrice) recomputed by transaction replay, not form

---

## Important Constraints

- **No backend / no API calls** (except optional Gemini key, currently unused in UI).
- **No test suite** — be careful with financial calculation changes; validate manually.
- **CDN dependencies** — Tailwind, React, ReactDOM, lucide-react, and recharts are loaded via `<script>` import map in `index.html`. Do not import these from `node_modules` in source files; they are provided as globals/externals.
- **localStorage is the only data store.** Clearing browser storage deletes all user data.
- **No routing library** — tab navigation is manual state (`activeTab`).

---

## Areas for Future Improvement

- Real market price integration (currently mocked at fixed percentages)
- Gemini AI integration (`GEMINI_API_KEY` is wired but not used in UI)
- Export to CSV / PDF
- Test coverage (no tests exist)
- Multi-portfolio support
- Backend/cloud sync for data persistence
