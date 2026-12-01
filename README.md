# NEXUS — The Living Universe

NEXUS is an evolving cosmic social space. Public ideas are represented as stars, replies, and private worlds. The current rebuild preserves the existing Supabase backend and its token-based ownership model.

## Stack

- Vite + JavaScript
- Three.js with OrbitControls for the interactive 3D universe
- Supabase Auth, Postgres, RPCs, RLS, and Realtime
- Vercel previews from GitHub branch `rebuild/nexus-experience`

## Run locally

1. Use Node.js 20+.
2. Clone this repository and run `npm install`.
3. Set these Vite variables in `.env.local`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Run `npm run dev`.
5. Run `npm run build` to verify a production build.

The publishable/anon key is intended for browser use. Never put a Supabase `service_role` key in frontend code.

## Implemented in the current rebuild

- Procedural Three.js galaxy with layered star fields, background galaxies, nebula particles, and emissive star objects.
- OrbitControls camera: rotate, pan, zoom, reset.
- Real public stars are represented as selectable 3D objects.
- Random Tour avoids stars visited in the current browser session history, then starts a fresh cycle.
- Star deep links using `?star=<id>`.
- Local-device bookmarks.
- Search-as-you-type over the currently loaded public stars, with the existing server search action available for broader results.
- Shareable PNG star cards.
- Bilingual Arabic/English shell, guide, and About panels.
- My Contributions view based on locally stored ownership tokens and the existing archive RPC.
- Google OAuth entry point through Supabase Auth.
- Existing star/reply creation, editing, archive, private-planet passcodes, reports, and access-token export/import remain connected to the existing RPC layer.

## Google OAuth setup

Google sign-in requires configuration in the Supabase project:

1. Enable the Google provider under Authentication → Providers.
2. Configure the Google OAuth client credentials in Supabase.
3. Add the deployed site origins to Supabase Authentication → URL Configuration → Redirect URLs. Include the production origin and the Vercel preview/branch origin used for testing.
4. Keep the Google client secret in Supabase provider settings, never in Vite variables or browser code.

If Google OAuth is not enabled in Supabase, the sign-in action will return the provider configuration error from Supabase.

## Current backend contract and limitations

The existing database schema is intentionally preserved. Its current data model is:

- `stars`: public posts with token-based owner controls.
- `replies`: public replies with author/parent-owner controls.
- `planets`: passcode-protected private notes attached to a star.
- `planet_replies`: private replies within a private planet.
- `reports`: public content reports.

This is not yet the expanded multi-galaxy model described in the product specification. The following require an additive database migration and secure server-side implementation before they can be enabled:

- Persistent thematic galaxies and automatic capacity-based galaxy creation.
- Spectral type and per-star visual metadata persisted in the database.
- Star Glow uniqueness and server-maintained glow counters.
- Private stars with encrypted content and encrypted private replies.
- Frozen discussions enforced by database RPCs.
- Account-synchronized bookmarks and contribution history.
- Admin Console, admin identity/claims, announcement and featured-star management, moderation queue actions, analytics, and exports.
- Planet-as-reply and moon-as-nested-reply data-model migration.

Do not simulate these features only in the browser. In particular, never expose Supabase service-role credentials in the client. Administrative operations must run through a trusted server/Edge Function and be authorized against an explicit admin allowlist or role table.

## Deployment

Vercel is connected to this GitHub repository. Pushes to `rebuild/nexus-experience` create Preview deployments; production remains on the existing production branch.

- Build command: `npm run build`
- Output directory: `dist`
- Required Vercel variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

The current Vercel project has SSO protection enabled for preview deployments. A signed-in project member may be required to open the preview URL.

## Data safety

The rebuild branch is isolated from the production branch. Existing Supabase tables and user data must be preserved. Any future schema work must be additive, reviewed, backed up, and applied as a separate migration; do not run destructive resets against the existing project.
