# CLAUDE.md — cpp-ui-ba-assistant (UI)

This is the **Angular 19 chat UI** of the **CPP AI-assisted Business-Analyst** tool. The
backend (API + knowledge base) is the repo
**`cpp-context-ai-assisted-business-analyst`** (clone it beside this one): a Node/TypeScript
Fastify API hosted on **Azure AKS**. **Its `AGENTS.md` and `docs/` are the canonical project
documentation.** Read them for the app's design, the knowledge layers, the BA role and the
HTTP/SSE contract (`docs/04-request-lifecycle.md`).

## This repo
- Angular 19 standalone SPA. `npm start` → `http://localhost:4200/ba-ai-assisted/` (the app is served under
  `/ba-ai-assisted/`: `baseHref` in `angular.json` and `<base href>` in `index.html`; asset paths are
  relative so they follow it). `proxy.conf.json` proxies `/cpp-context-ai-assisted-business-analyst` →
  `http://localhost:4550`, so run the backend's `npm run dev` alongside it.
- The API is called on the same host under **`/cpp-context-ai-assisted-business-analyst/api`** (`API_ROOT` in
  `src/app/core/services/ba-api.service.ts`, the only code that talks HTTP): the backend's route in AKS,
  as its release in cpp-aks-deploy names it. Below, `/api/…` means under that path: `GET /api/kb`,
  `GET /api/config`, the SSE stream `POST /api/chat`, and the two PDF prints `POST /api/designs/pdf`
  and `POST /api/conversations/pdf`. The wire types mirror
  the backend's contract in `src/app/shared/model/api.model.ts`; the SSE frames are parsed by the
  pure `src/app/core/utils/sse-frames.ts`.
- **The header's "Your Account" and "Sign out" links** come from the environment's
  `app.override.config.json` (`idamProfilePage`, `idamLogoutPage`), the file every cpp-ui-* app gets
  beside its `index.html` (`core/services/runtime-config.service.ts`). Unlike the others, start-up does
  not wait for it, and without it (local development) the header has no account links.
- **Access is the backend's** (its ADR-0003): it answers 401 (no CPP user), 403 (not in an allowed
  group) or 503 (users-groups down) with `{ error }`. The config call on page load returns that
  refusal instead of swallowing it, and the page shows the API's message at the top; the chat shows
  the same message as the answer's error.
- **`CppHttp` URLs have no leading slash** (`` url: `${API_ROOT}/kb` ``). `@cpp/core` concatenates
  `${baseUrl}${url}` with `baseUrl` `'/'`, so a leading slash makes `//…`, a protocol-relative
  URL to another host. That fails silently (the calls catch and return empty).
- It depends on private `@cpp/*` libs from the HMCTS-internal Artifactory
  (`libraries.mdv.cpp.nonlive`). A fresh `npm install` needs the HMCTS network and a local
  `.npmrc` pointing at it (README "Run locally"). `.npmrc` is git-ignored, as in every `cpp-ui-*`
  app: CI copies its own from the `npmrc` secure file.

## How the code is organised
Laid out like the other `cpp-ui-*` apps (cpp-ui-courtscheduler): `core/` (the API service, the SSE
parser, the fake-session header), `shared/model/` (the wire types) and `features/chat/`
(`containers/`, `components/`, `services/`, `directives/`, `model/`, `utils/`, `pipes/`).
`AppComponent` is only the CPP layout around the router outlet; the one route loads the chat page.
- **State is signals in plain `@Injectable` services, no NgRx feature store.** `ConversationService`
  holds the exchanges; `PreferencesService` the persona and depth (localStorage);
  `ServerSettingsService` the config and KB catalogue (`toSignal`). RxJS only at the HTTP/SSE edge
  (`BaApiService`). The root `provideStore({})`/`provideEffects([])` stay only because
  `@cpp/application` and `@cpp/users-groups` need them.
- **Stream events are applied by the pure `features/chat/utils/apply-stream-event.ts`.** Notices
  and errors are kept out of the answer text: `retry`/`interim` count characters the server
  streamed, and text the UI added would make them cut the wrong part.
- **The history sent with a question leaves out failed or empty exchanges**
  (`conversation-history.ts`): the model rejects an empty assistant turn.
- **Screen designs** (the UX designer persona): an `artifact` event adds a design to its answer;
  `DesignPdfService` prints each one once (`POST /api/designs/pdf`, via `fetch` like the chat) and
  keeps its bytes (for the viewer) and an object URL (for the download) until the session ends.
  Designs go back with their answer in the history, so a later question can revise them.
- **Exporting a conversation** ("Export as PDF" / "Export as Markdown", beside New session): both
  start from the same Markdown (`features/chat/utils/conversation-export.ts`: each question with
  what it was asked as, the answer with its own headings nested under "### Answer", the documents
  used). Markdown is saved in the browser; the PDF is printed by the API from that Markdown
  (`POST /api/conversations/pdf`, server-side Chromium, so it is a direct download with real text
  in every browser — the user chose this over the browser's print dialog or a JS PDF library).
  The API draws Mermaid diagrams for the PDF with its own copy of `mermaid`, pinned to the same
  version as this app's: bump both together, or diagrams in a PDF can differ from the screen.
- **PDFs are drawn by pdf.js in the page, never in an iframe** — as cpp-ui-bulkscan, -defence and
  -prosecution-casefile do (`ng2-pdf-viewer`): the browser's own viewer may be turned off by policy
  on managed devices, and a frame needs a CSP that allows `blob:`. `design-pdf-viewer` is a
  `@defer` chunk (pdf.js is ~0.5 MB), gets a copy of the bytes each time (pdf.js empties the buffer
  it is given), and keeps `isEvalSupported: false` (CVE-2024-4367). Its worker and character maps
  are copied into `assets/pdfjs/` by `angular.json`: ng2-pdf-viewer otherwise fetches them from
  jsdelivr/unpkg. Every spec gets a stand-in viewer (`test-setup.ts`): jsdom has no canvas.
- **One container, presentational components.** `ChatContainer` is the only part that injects the
  services; every component under `components/` is OnPush, takes signal `input()`s and emits
  `output()`s, and injects nothing.
- **Comments explain only what the code cannot**: a workaround, a non-obvious constraint, a
  decision that looks wrong without its reason. No comments restating standard Angular, CPP or
  GOV.UK setup, or what a well-named function or field already says.
- **Use PDK components only; flag anything PDK lacks before building it.** What PDK lacks and is
  ours: `answer-body` (Markdown rendering, unencapsulated styles — Angular's emulated
  encapsulation does not reach `[innerHTML]` content), `MermaidDirective` (diagrams, drawn only
  once an answer is complete) and `StickToBottomDirective` (the page follows a streaming answer
  while the reader is at the bottom), and the knowledge-base list's scroll box in Settings
  (`.kb-docs`: PDK has no scrolling container; it is a focusable, labelled region so keyboard
  users can scroll it), and the screen-design PDF viewer `design-pdf-viewer` (PDK has no document
  viewer).
- **"Page loading" only on first open, never for API calls.** `src/index.html` carries the static
  placeholder (as cpp-ui-courtscheduler), which Angular replaces when it starts. Do not bind the
  layout's `[activity]` (a full-page overlay, which the other cpp-ui-* apps show on every API call);
  `app.component.spec.ts` fails if it is. A streaming answer shows an inline `role="status"` line.
- **No fixed heights and no sticky boxes.** The page scrolls normally and the question box sits
  after the conversation. A `height: 100%` body cut the GOV.UK white background off at the window,
  and a sticky 8-line question box covered the content. The layout's `pdk-main` already applies
  `pdk-container` (the GOV.UK width container); don't add another inside it.
- **Markdown is `marked` with a GOV.UK renderer** (`features/chat/utils/govuk-markdown.ts`, after
  cpp-ui-ai-intelligence's renderer): answer headings start at `<h3>` under the question's `<h2>`,
  cited links open in a new tab (following one in the same tab would lose the conversation).
  Not `ngx-markdown`: its Mermaid support needs a global `mermaid` script (the big dependency in
  the initial bundle instead of a lazy chunk) and runs on every render, half-written diagrams
  included; its render is async; and it needs `marked` 15. The GOV.UK renderer was all it added.
- **Before using a PDK component, copy its documented pattern** from the PDK docs app,
  `cpp-context-ai-assisted-business-analyst/repos/cpp-ui-pdk2/projects/docs/src/app/components/pages/<component>.ts`
  (KB §46 is the catalogue). The type declarations give selectors and inputs, not how the parts
  combine: a textarea is `pdk-text-input pdk-input pdk-resize` — `pdk-input` loads the GOV.UK
  input styles, and without it the browser's 13px monospace shows. Then look at it in a browser.
- PDK's `[pdk-button]` input IS the attribute: `pdk-button="secondary"`, not `buttonType=…` (which
  does nothing). `pdk-activity-indicator` (and the layout's `[activity]`) is a full-page
  "Page loading" overlay — not for a streaming answer, which shows an inline `role="status"` line.

## Who the user is
The backend reads the caller from the `CJSCPPUID` header, like every CPP backend (backend ADR-0003).
- In AKS the CPP front end sets the header from the IDAM sign-in, and this app adds nothing.
- The development build provides `@cpp/core`'s fake session (`src/environments/environment.development.ts`).
  `src/app/core/http/fake-session-user.ts` sends that user as `CJSCPPUID` on every call, including the
  `fetch`-based chat stream. Open `?CJSCPPUID=<user id>` to be someone else.
- With no users-groups to reach locally, leave the backend's `CP_BASE_URL` unset: there is then no group check.

## Settings are the backend's business; the persona is the user's
The UI never chooses the models or the budgets. The backend's `ANSWER_MODEL`, `KB_ONLY_MODEL`,
`ROUTER_MODEL`, `MAX_TOKENS` and `MAX_TOOL_ITERS` decide them, and a chat request carries only
`{ messages, persona, depth }`. The **Settings** section (a collapsed GOV.UK details above the conversation) is a **read-only** view of those values, from
`GET /api/config`, below the one editable setting:

The **"Answer as"** drop-down at the top of Settings is the one choice the user makes: the persona the
answer is written for (business analyst, the default; developer; DevOps engineer). Its options
come from `GET /api/config` (`personas`, `defaultPersona`), so a persona added on the backend
appears with no UI change. The pick is remembered in `localStorage` and applies from the next
question; each answer shows the persona it was written as (from the `meta` event). With no
personas in the config (an older backend) the drop-down hides and requests carry no `persona`.

The **Depth** drop-down in Settings, under "Answer as", is the user's other choice: `Quick` (knowledge
base only — fastest, cheapest, may lag the code), `Standard` (the default: the backend decides per
question type) or `In depth` (code and history checked one step further; slower, about 2–3× the
cost). It is remembered in `localStorage` and sent with every question. Each answer not already in
depth has a **Re-ask in depth** button: it sends the same question at `deep` with the
conversation only up to that question, so the deeper answer is not anchored on the shallower one.
Answers show their depth (from the `meta` event) when it is not Standard. The backend's
docs/05 §7 describes what each depth does.

## Checks
Before calling a change done: `npm run lint`, `npm run ci:test` and `npm run build:prod` must
all pass. **Not `ci:lint` for this**: it runs `ng lint --force` (as in cpp-ui-courtscheduler) to
write the checkstyle report for CI, so it exits 0 even with lint errors. Tests are jest via `@angular-builders/jest` (`jest.config.js`, `test-setup.ts`); lint
is `eslint.config.mjs` (the cpp-ui-* selector rules plus typescript-eslint's recommended ones).

## CI
`azure-pipelines.yaml` delegates to the shared `hmcts/cpp-azure-devops-templates` UI templates,
like the other `cpp-ui-*` apps. They run `mvn package -f pom.xml`, which runs the npm scripts
`ci:lint`, `ci:test`, `build` and `build:prod` (`pom.xml`, as in cpp-ui-courtscheduler).

## Build and deploy
Like every `cpp-ui-*` app: no Dockerfile. The shared pipeline templates build with `pom.xml`
(`npm ci`, lint, tests, `build:prod`) and `assembly/bin.xml` packages `dist/` as the artifact the
CPP platform hosts. The app calls `/cpp-context-ai-assisted-business-analyst/api/*` on its own origin, so wherever it is
hosted, that path must be routed to the backend (its AKS route), with response buffering off for the `POST /api/chat`
SSE stream (`proxy.conf.json` does this for `ng serve`).

## Git
Never commit or push unless explicitly asked.
