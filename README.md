# cpp-ui-ba-assistant

Angular 19 chat UI for the CPP **Business-Analyst assistant**. It renders the streamed
answer (text, thinking, the KB docs used, and each live source/git lookup) from the
backend API.

- **Backend / API:** [`cpp-context-ai-assisted-business-analyst`](../cpp-context-ai-assisted-business-analyst)
  — the Fastify/TypeScript server (`POST /cpp-context-ai-assisted-business-analyst/api/chat`, SSE) plus the curated knowledge base. It
  alone chooses the models and budgets; the Settings section only shows them. The user
  chooses only the persona the answer is written for (the "Answer as" drop-down in Settings; business
  analyst by default) and how far each answer digs (the Depth drop-down in Settings, and
  a "Re-ask in depth" button on each answer). This repo is the **frontend only**.

## Run locally

The `@cpp/*` packages come from the HMCTS-internal Artifactory, so `npm install` needs the HMCTS
network (VPN) and a local `.npmrc`. Like every `cpp-ui-*` app, `.npmrc` is not in git (CI supplies
its own); create it in the repo root:

```
registry=https://libraries.mdv.cpp.nonlive/artifactory/api/npm/npm-virtual
strict-ssl=false
```

```bash
npm install
npm start            # http://localhost:4200/ba-ai-assisted/
npm test             # jest unit tests (watch); `npm run ci:test` once, with coverage
npm run lint         # angular-eslint + typescript-eslint
npm run format       # prettier
```

`proxy.conf.json` proxies `/cpp-context-ai-assisted-business-analyst` (the API's route in AKS) → `http://localhost:4550`, so
start the backend API (`npm run dev` there) alongside it.

**Who you are.** The API checks the caller the same way as every CPP backend: the `CJSCPPUID`
header names the user, and users-groups must put them in an allowed group. In AKS the CPP front
end sets the header from the IDAM sign-in, and the production build adds nothing. `npm start`
(the development build) provides `@cpp/core`'s fake session as a CPP user, by default
`LEGAL_ADVISER_III` from `@cpp/testing` (`src/environments/environment.development.ts`).
`src/app/core/http/fake-session-user.ts` sends that user as `CJSCPPUID` on every API call, including the
chat stream. To be someone else, open `http://localhost:4200/ba-ai-assisted/?CJSCPPUID=<user id>`. With no
`CP_BASE_URL`, the API makes no users-groups check.

## How it is built

Laid out like the other `cpp-ui-*` apps (cpp-ui-courtscheduler), on `@cpp/pdk` components only:

```
src/app/
  app.component.ts        the CPP layout around the router outlet
  core/                   BaApiService (the only HTTP code), SSE parser, fake-session header
  shared/model/           the wire types, a copy of the backend's contract
  features/chat/
    containers/chat/      ChatContainer: the only part that knows the services
    components/           presentational, OnPush, signal inputs/outputs
    services/             state as signals: conversation, preferences, server settings
    utils/                pure logic: stream events → answer, history, GOV.UK Markdown
    directives/           Mermaid diagrams, follow-the-stream scrolling
```

No NgRx store of its own: state is signals in plain services. `CLAUDE.md` explains the rules and
the few things built outside PDK, and why.

## CI / deploy

The shared `ui-verify.yaml` template builds with `mvn package -f pom.xml`. The `pom.xml`
(laid out like cpp-ui-courtscheduler's, parent `uk.gov.moj.cpp.ui:frontend-parent`) runs
`npm ci`, `ci:lint`, `ci:test`, `build` and `build:prod`.

The build writes straight into `dist/` (`outputPath` `{ base: "dist", browser: "" }`, as every
other cpp-ui-* app), so `index.html` is at the root of the zip `assembly/bin.xml` packs. Each
environment supplies `app.override.config.json` beside it, as for the other apps; this app reads
`idamProfilePage` and `idamLogoutPage` from it for the header's account links.

`azure-pipelines.yaml` delegates to the shared `cpp-azure-devops-templates` UI templates
(`ui-verify.yaml` on PR, `ui-validation.yaml` on CI), the same pattern as the other
`cpp-ui-*` apps.
