# SarojAstra AI

A single cohesive product flow: cinematic landing page → login → main AI
workspace. No real backend, auth provider, RAG, Ollama, or model inference is
wired up yet — the login is a mock/dev session (see `src/lib/auth.tsx`) and
all chat/AI-status/document data in the workspace is static demo content.

## Flow

```
/            Landing page (unchanged design)
   ↓  "Start with SarojAstra"
/login       Login page (email/password + mock Google login)
   ↓  successful login
/app         Main SarojAstra AI Workspace (the one post-login interface)
```

`/app` is gated: visiting it without an active session redirects back to
`/login` (see `WorkspacePage.tsx`). Logging out (avatar menu → Log out)
clears the session and returns to `/`.

## Stack

React 18 + TypeScript + Vite + Tailwind CSS + React Router + motion/react +
lucide-react.

## Run locally

```bash
npm install
npm run dev
```

Then open the printed local URL (typically http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

## Structure

```
src/
  App.tsx                          route table (/, /login, /app) + AuthProvider
  index.css                        fonts, liquid-glass, shiny gradient, scrollbar
  lib/
    auth.tsx                       mock session (sessionStorage) — swap for real auth
    motionVariants.ts              shared framer-motion variants
  pages/
    LandingPage.tsx                same landing sections as before, now routable
    LoginPage.tsx                  login screen — email/password + Google, dark/light toggle
    WorkspacePage.tsx              post-login shell: sidebar + top bar + chat + right panel
  components/
    LogoMark.tsx                   single shared brand mark (purple atom/star) — used
                                    everywhere: navbar, footer, login, sidebar, chat avatar
    Navbar.tsx, Hero.tsx, SystemBar.tsx, WorkspaceMockup.tsx, Orchestration.tsx,
    Capabilities.tsx, Experience.tsx, ArchitectureWatermark.tsx, FinalCTA.tsx,
    Footer.tsx, NoiseFilters.tsx, BackgroundVideo.tsx, GuideLines.tsx,
    OnlineOfflineCard.tsx          — landing page sections, visually unchanged
    workspace/
      WorkspaceSidebar.tsx         nav, AI tools, knowledge & memory, plan/usage footer
      WorkspaceTopBar.tsx          model selector, search, theme, notifications, avatar
      ChatPanel.tsx                capability chips, message thread, input bar
      RightPanel.tsx               AI status, today's overview, recent docs, quick actions
```

## Branding

The old diamond mark has been fully removed. `LogoMark.tsx` is now the single
source of truth for the brand mark (a purple/blue gradient pinwheel "atom-star"),
imported by every screen — there is no second logo definition anywhere in the
app, so branding can't drift between pages again.

## Extending the workspace

Routes are modular on purpose: add `/app/chat`, `/app/documents`, `/app/memory`,
etc. as their own `<Route>` entries in `App.tsx` reusing `WorkspaceSidebar` /
`WorkspaceTopBar` as the shared shell, same pattern as `WorkspacePage.tsx`.
Sidebar clicks currently swap the center panel via local state instead of a
route change — wire real routes as each tool gets built out.
