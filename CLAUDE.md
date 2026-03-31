# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- **Dev server:** `npm run dev` (Vite)
- **Build:** `npm run build` (Vite production build)
- **Lint:** `npm run lint` (ESLint flat config)
- **Preview production build:** `npm run preview`

## Architecture

This is a **React + Vite** single-page app that serves as a multi-step quiz/booking funnel for Convertt (a CRO agency). It is deployed on **Vercel**.

### Frontend (`src/`)

Single-component app in `App.jsx` (~1,500+ lines) — a step-based wizard with two paths:

- **"live" path** (existing store): step1 > step2a (URL) > step3a (revenue) > step4a (CVR) > step5a (contact form) > step6 (calendar) > stepSuccess
- **"new" path** (new store): step1 > step2b (category) > step3b (contact form) > step6 (calendar) > stepSuccess
- Both paths can reach **stepSuccessSkip** if user skips the call from step6
- **Reschedule/Cancel flows**: deep-linked via URL params `?action=reschedule&appointmentId=...` or `?action=cancel&appointmentId=...`. Cancel has multi-step UX (stepCancelConfirm1 > stepCancelReason > stepCancelDone).
- **stepPrivacy**: built-in privacy policy page

Step navigation is managed via `useState` with a `step` string. The calendar step (step6) includes a founder card, spots-left tag, skip-to-audit option, and Apple/Google Calendar download on success.

`App.jsx` contains inline sub-components: `PhoneInput` (custom phone input with country selector) and `TimezoneSearch` (searchable timezone selector with popular presets).

Styling uses **Tailwind CSS v4** (via `@tailwindcss/postcss`) plus custom CSS in `App.css` and `index.css`. Custom theme in `tailwind.config.js` defines brand colors (`orange`, `orange-soft`, `text`, `text-secondary`, etc.) and fonts (Inter, Plus Jakarta Sans).

### Multi-Region Calendar Support

The app supports 4 regional calendars selected automatically based on user timezone:

- `CALENDAR_ID_US` — Americas (default)
- `CALENDAR_ID_UK` — UK/Europe/Africa/Middle East
- `CALENDAR_ID_UAE` — Gulf states + South Asia
- `CALENDAR_ID_APAC` — Australia/NZ/East/SE Asia

Region detection uses `regionForTimezone()` in `App.jsx` which maps `Intl.DateTimeFormat` timezones to regions. The `get-slots.js` API accepts a `region` query parameter.

### Serverless API (`api/`)

Seven Vercel serverless functions that proxy to the **GoHighLevel (LeadConnector)** API:

| File | Method | Purpose |
|------|--------|---------|
| `get-slots.js` | GET | Fetches free calendar slots (14 days, picks 4 evenly-spaced per day, returns up to 5 days) |
| `create-contact.js` | POST | Creates a contact in GHL (handles duplicates via PUT fallback with key-based fields) |
| `create-opportunity.js` | POST | Adds a lead to the Sales Pipeline as "New Leads" |
| `update-opportunity.js` | PUT | Moves an opportunity to "Call Booked" stage (supports contactId fallback) |
| `book-appointment.js` | POST | Books a "Free Audit Call" appointment |
| `get-appointment.js` | GET | Fetches appointment details by eventId (for reschedule/cancel) |
| `cancel-appointment.js` | PUT | Cancels an appointment |

All API functions use `process.env.GHL_API_KEY` in production and `process.env.ACCESS_TOKEN` in dev. GHL API version must be `2021-07-28` for all endpoints.

### Local API Development

`vite.config.js` includes a custom `vercelApiPlugin()` middleware that proxies `/api/` routes to the serverless function handlers during `npm run dev`, so Vercel functions work locally without a separate server.

### Analytics & Tracking

- **Facebook Pixel** (`src/pixel.js`): fires `"Lead"` event at form submission and `"Schedule"` at appointment booking
- **Microsoft Clarity** (initialized in `src/main.jsx`): session recording/heatmaps

### URL Parameters

- `cro_src` — source page tracking (stored in sessionStorage as `originPage`)
- `action` — `"reschedule"` or `"cancel"` for deep-linking into appointment management
- `appointmentId` — appointment ID for reschedule/cancel flows

### Lead Flow

1. User completes quiz steps (URL/revenue/CVR or category)
2. User submits contact form > contact created in GHL > opportunity added to "New Leads"
3. User books a call > appointment booked > opportunity moves to "Call Booked"
4. User skips the call > opportunity stays in "New Leads"

### Key Implementation Details

- `opportunityIdRef` (useRef) is used alongside `opportunityId` state to avoid React async state timing issues when updating the pipeline stage during booking
- `update-opportunity.js` has a contactId fallback: if no opportunityId is provided, it searches all opportunities and matches by contactId
- `create-contact.js` handles duplicate contacts: on 422 (duplicate), falls back to PUT with key-based custom fields (uses `idToKey` mapping)
- Slot selection in `get-slots.js`: fetches 14 days, picks up to 4 evenly-spaced slots per day, returns up to 5 days. Frontend further filters out weekends and limits to 3 business days.

## Environment Variables

### Server-side (used by `api/` functions)

| Variable | Description |
|----------|-------------|
| `GHL_API_KEY` | GoHighLevel API key (production, set in Vercel dashboard) |
| `ACCESS_TOKEN` | GoHighLevel API key (dev, set in `.env`) |
| `LOCATION_ID` | GHL location ID |
| `CALENDAR_ID_US` | GHL calendar ID for US/Americas region |
| `CALENDAR_ID_UK` | GHL calendar ID for UK/Europe region |
| `CALENDAR_ID_UAE` | GHL calendar ID for UAE/Gulf/South Asia region |
| `CALENDAR_ID_APAC` | GHL calendar ID for APAC region |
| `PIPELINE_ID` | Sales pipeline ID |
| `STAGE_NEW_LEAD_ID` | Pipeline stage ID for "New Leads" |
| `STAGE_CALL_BOOKED_ID` | Pipeline stage ID for "Call Booked" |

### Client-side (used in `App.jsx`)

| Variable | Description |
|----------|-------------|
| `VITE_LOCATION_ID` | GHL location ID (safe to expose — public identifier) |
| `VITE_CALENDAR_ID` | GHL calendar ID (safe to expose — public identifier) |

## Security Notes

- `.env` is in `.gitignore` — never commit secrets
- API tokens (`ACCESS_TOKEN`, `GHL_API_KEY`) are only used server-side in `api/` functions
- `VITE_` prefixed vars are bundled into client code — only put public identifiers here, never secrets
- All GHL API calls are proxied through serverless functions to keep tokens off the client
