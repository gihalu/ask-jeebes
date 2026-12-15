# Ask Jeebes

A chat page where you can ask a polite digital butler about my engineering experience, and see the answer alongside a visual: a career timeline, a skills overview, the API, or how the site itself is built.

**Live site:** https://ask-jeebes.vercel.app

My day-to-day stack is Vue 3 and TypeScript. I built this to sharpen my React, so the code is meant to be read as much as the site is meant to be used.

## How it works

```
React client (src/app/page.tsx)
  │  POST /api/chat  { messages: [{ role, content }] }
  ▼
Route handler (src/app/api/chat/route.ts)
  │  validates and trims the conversation, adds the resume as context
  ▼
Gemini, structured JSON output
  │  { text, activeWidget }
  ▼
Client renders the reply and the matching widget
```

A few decisions worth calling out:

- **The model picks a widget, it doesn't fill one.** Gemini only returns a widget id from a fixed list. The timeline and skills data live in [`src/data/profile.ts`](src/data/profile.ts), so the visuals can never show an invented job or skill.
- **One source of truth for the wire format.** [`src/lib/chat-types.ts`](src/lib/chat-types.ts) holds the request and response types and the list of widget ids. The client, the route handler and the Gemini response schema all use it.
- **The public endpoint is bounded.** [`src/lib/chat.ts`](src/lib/chat.ts) caps the conversation at 20 messages, limits each question to 1,000 characters, clips long earlier replies and rejects anything malformed before it reaches the model.
- **Answers are grounded.** The system prompt includes [`src/data/public-resume.md`](src/data/public-resume.md) and tells the model to say so when the resume doesn't cover a question, rather than guess.
- **Model fallback on the v1beta API.** The route tries several Flash generations in turn, because which models a key can use depends on its tier. Each model gets up to 15 seconds, since answers over the whole resume often take about 10, and never less than the 10-second minimum Gemini accepts. The whole reply gets 30, thinking is set to low so answers come back in time, and one log line names every failure. It pins the Gemini API to v1beta, because the SDK's default v1 doesn't serve newer models or the `gemini-flash-latest` alias.
- **The code is part of the page.** The View code switch in the header puts a View code button on each section, and Ctrl+click (Cmd+click on a Mac) opens a section's source directly. The viewer shows the original TypeScript from the repo, not the compiled bundle: [`src/app/source/[id]/route.ts`](src/app/source/[id]/route.ts) reads each file at build time and serves it as static text. Only the files listed in [`src/lib/source-files.ts`](src/lib/source-files.ts) are served, and a test checks that none of them holds a key or reads environment variables. The highlighter in [`src/lib/highlight.ts`](src/lib/highlight.ts) is about 100 lines and renders React elements, so no HTML strings are injected.
- **A backup model from a second provider.** If every Gemini model fails, the route asks one more model, by default `gpt-oss-120b` on Cerebras, through the OpenAI-compatible chat completions API with plain `fetch` and a strict JSON schema ([`src/lib/backup-model.ts`](src/lib/backup-model.ts)). It gets 10 seconds, taken out of the 30-second total so the visitor's wait doesn't grow. It is off unless `BACKUP_API_KEY` is set, and any other OpenAI-compatible provider works by setting its address and model.
- **Useful without the model.** Every panel can be opened from the tab bar, so a visitor can browse the experience, skills and architecture even if Gemini is slow or down.
- **Backup answers, and fewer model calls.** If no model can answer, for example when both free tiers are used up, the suggested questions are answered from [`src/data/prepared-answers.ts`](src/data/prepared-answers.ts), written ahead from the resume and labelled as prepared in the chat. Other questions get a short note pointing to the panels and the suggested questions. After a full Gemini failure the route skips Gemini for a minute and goes straight to the backup, so visitors aren't each kept waiting. Answers to opening questions are kept in memory for six hours ([`src/lib/answer-cache.ts`](src/lib/answer-cache.ts)), so many visitors clicking the same suggested question cost one model call. Each reply says where it came from in an `origin` field.
- **Accessible by default.** The page targets WCAG 2.1 AA, the standard Section 508 points to. Text and control borders were measured against their backgrounds (body text 7:1 or better, input borders over 3:1). The conversation is a live region, panel changes are announced, focus follows the view on phones, every control is labelled and reachable by keyboard, and animation respects the visitor's reduced-motion setting. [`src/app/a11y.test.tsx`](src/app/a11y.test.tsx) runs axe-core against the page and every panel in CI, and the View code tests do the same with the code viewer open. jsdom can't compute colors, so contrast isn't part of that check.

## Project layout

```
src/
  app/
    page.tsx              Chat UI, panel tabs and the phone layout
    layout.tsx            Fonts and page metadata
    api/chat/route.ts     Gemini with model fallback, then the backup model, saved and prepared answers
    source/[id]/route.ts  Static copies of the source files the code viewer shows
  components/
    TieredLoadingIndicator.tsx   Loading messages that change the longer a reply takes
    source/               View code mode, its buttons and the code viewer
    widgets/              One component per panel, in a shared WidgetCard frame
  data/
    public-resume.md      Context the model answers from
    prepared-answers.ts   Backup answers to the suggested questions
    profile.ts            Structured data the widgets render
  lib/
    answer-cache.ts       Short-lived cache of answers to opening questions
    backup-model.ts       The second provider's model, called with fetch
    chat-types.ts         Shared request and response types
    chat.ts               Request validation and Gemini formatting
    highlight.ts          Syntax highlighting for the code viewer
    questions.ts          Normalizes questions so near-identical ones match
    source-files.ts       Which files the code viewer may show
    widgets.ts            Panel names shown in tabs and chat buttons
```

## Running it locally

You need Node.js 20 or later and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
npm install
echo "GEMINI_API_KEY=your-key-here" > .env.local
npm run dev
```

Then open http://localhost:3000.

| Variable          | Required | What it does                                                                                                                                    |
| ----------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `GEMINI_API_KEY`  | Yes      | Server-only key for the Gemini API. Never sent to the browser.                                                                                  |
| `GEMINI_MODEL`    | No       | A model to try before the built-in list (gemini-3.8-flash, gemini-3.6-flash, gemini-3.5-flash, gemini-3.1-flash-lite, gemini-flash-latest).     |
| `BACKUP_API_KEY`  | No       | Key for the backup model. Leave it unset to turn the backup off. Cerebras gives a free key; see [its docs](https://inference-docs.cerebras.ai). |
| `BACKUP_BASE_URL` | No       | Another OpenAI-compatible provider's address, such as `https://openrouter.ai/api/v1`. Defaults to Cerebras.                                     |
| `BACKUP_MODEL`    | No       | The backup model's id. Defaults to `gpt-oss-120b`.                                                                                              |

## Stack

Next.js (App Router) · React 19 · TypeScript (strict) · Tailwind CSS · Motion · Gemini via `@google/genai`, with a Cerebras backup · deployed on Vercel

## Scripts

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the dev server                          |
| `npm test`          | Run the Vitest unit and route tests           |
| `npm run lint`      | ESLint with the Next.js and React Hooks rules |
| `npm run typecheck` | Generate Next.js route types, then run `tsc`  |
| `npm run build`     | Production build                              |

CI runs lint, typecheck and tests on every pull request.

TypeScript is pinned to 6.x for now because typescript-eslint doesn't yet support the TypeScript 7 native compiler.

## What's next

- Rate limiting per visitor on `/api/chat`
- Streaming replies so the first words appear sooner
- One end-to-end test of the chat flow
