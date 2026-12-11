# Handoff

## 2026-12-11: Package updates (v1.10.4)

Jake asked to merge and build everything. The only open PR left was Dependabot's grouped update (#21, from 30 November). Its lock file predated v1.10.1–1.10.3, so it was redone on current `main` rather than merged.

**Changed**
- With `npx npm@11.21.3` (the Docker build's npm): `better-sqlite3` ^13.2.0, `discord.js` ^14.28.1, `dotenv` ^18.0.10, dev `@tailwindcss/cli` ^4.3.5, `@types/node` ^26.6.12, `autoprefixer` ^10.7.1, `postcss` ^8.5.34, and `npm update tailwindcss` (4.3.5 under the existing ^4.3.3 range). PR 21 closed as superseded.
- `public/styles.css` rebuilt by Tailwind 4.3.5: only the version comment, `var(--x, )` spacing and one `@supports` condition changed.
- Bumped to 1.10.4 with CHANGELOG, `docs/releases/v1.10.4.md` and README.

**Checked (Node 24.13 on the Mac)**
- Lock file keeps `ws` 8.23.1, `effect` 3.22.5, `cross-spawn` 7.1.2 and all 12 `@emnapi` entries.
- Fresh `npx npm@11.21.3 ci`, then `npm test` 60 of 60.
- Headless Chrome with fixture data at 1440 and 390: lobby, event page and form preview unchanged, no sideways scrolling.
- npm 11.21 skips install scripts unless approved (esbuild, fsevents, prisma were listed); tests still pass, and earlier Docker builds used the same npm.

**Not checked**
- The bot on Jake's live container with `discord.js` 14.28.1.

**Next step**
Jake pulls `:latest` (v1.10.4) and checks a Discord sign-up post still works.

## 2026-12-11: Security update for ws (v1.10.3)

Jake asked to fix Dependabot alert 38 (high): `ws` before 8.23.0 can be made to exhaust memory with unbounded automatic pong replies. `ws` comes in through `discord.js` → `@discordjs/ws`, whose range allows the fix.

**Changed**
- `package-lock.json`: only the `ws` entry (8.21.1 → 8.23.1: version, resolved, integrity) and the two version lines. Taken from Dependabot's PR 28, applied as a diff so its stale 1.10.0 version lines did not come along. PR 28 is superseded.
- Bumped to 1.10.3 with CHANGELOG, `docs/releases/v1.10.3.md` and the README version table. No app code changed.
- Also merged on 2026-12-11: PR 31 (v1.10.2, ruleset badge) and PR 30 (Impeccable hook config). Both image builds passed and published `:latest` and `:v1.10.2`.

**Checked (Node 24.13 on the Mac)**
- `npx npm@11.21.3 ci` (the Docker build's npm) accepts the lock file; `npm ls ws` shows 8.23.1 with no invalid entries; `npm test` 60 of 60.

**Not checked**
- The bot on Jake's live container after the update.

**Next step**
Merge, let the build publish `:v1.10.3`, and Jake pulls `:latest`. Then confirm alert 38 shows as fixed.

## 2026-12-09: The ruleset on WoW run pictures (v1.10.2)

After the crests went out, Jake asked for the ruleset on the badge too, named PvP, PvE, RP-PvP and RP-PvE.

**Changed**
- `src/activities.ts`: `rulesetLabel()` maps Blizzard's names to the short ones (Normal → PvE, Roleplay → RP-PvE, Roleplay PvP → RP-PvP; PvP and Hardcore unchanged; anything unknown keeps its own name). The database still stores Blizzard's names, so there is no migration.
- The badge (`partials/art.ejs`) shows the ruleset after the faction, behind a thin divider (`.badge-ruleset`). The form's options keep Blizzard's names as their values but show the short names, and `public/app.js` copies the chosen one into the preview badge and tags.
- Short names also in the card tags, the month calendar, Discord posts (`bot.ts`) and lobby search (either name matches).
- Hardcore was kept: Blizzard lists it and runs may already use it. Jake's four names cover the other four rulesets.
- Bumped to 1.10.2 with CHANGELOG, `docs/releases/v1.10.2.md` and README.

**Checked (Node 24.13 on the Mac)**
- `npm test`: 60 of 60. The crest test now covers the ruleset in the badge on the event page and lobby, the short name in the tags, all five form options, the stored value staying "Roleplay PvP", and `rulesetLabel` on empty or unknown input. The Discord test expects "PvE".
- Headless Chrome (playwright-core with the Mac's Chrome, fixture data only) at 1440 and 390 wide: lobby, event page, calendar and the form preview after picking Horde and RP-PvP. No sideways scrolling; badges fit on phone cards.

**Not checked**
- A real Discord post, and Jake's live container.

**Next step**
Merge, build, then move the WoW container to `:v1.10.2`.

## 2026-12-09: Faction crests on WoW run pictures (v1.10.1, merged by pull request)

Jake forwarded (via OpenBot from his phone) a Discord suggestion from a community member: put a Horde / Alliance logo in the top-left corner of each run card's picture, because the small "Horde" tag is easy to miss.

**Changed**
- `src/activities.ts`: `factionCrest(faction)` returns Blizzard's own faction icon (`render.worldofwarcraft.com/us/icons/56/ui_hordeicon.jpg` / `ui_allianceicon.jpg`) from a fixed lookup, or `null` for anything else (null, other strings, `__proto__`). Linked, not copied, like the activity pictures. Passed to views as `factionCrest` in `web.ts`.
- `partials/art.ejs`: when the session has a faction, a `.faction-badge` (crest plus the faction name, red or blue edge) sits top-left on the picture. This covers lobby tickets, the featured "Next up" card and the event page. Custom titles on the coloured placeholder get it too.
- Form preview: the faction radios carry `data-crest`, and `public/app.js` shows the same badge in the "Lobby preview" when a faction is picked.
- Styles in `src/styles/app.css` (and the rebuilt, tracked `public/styles.css`). The icon is only 56 px, so the crest is drawn at 28 px.
- Left alone on purpose: the Discord post and the month-calendar chips (the request was about the website card).
- Bumped to 1.10.1 (`package.json`, the two version lines in `package-lock.json` edited by hand), CHANGELOG, `docs/releases/v1.10.1.md`, README (WoW features list, and the version table now has 1.10.0 and 1.10.1).

**Checked (Node 24.13 on the Mac)**
- `npm test`: 60 of 60. New test in `wow.test.cjs`: Horde and Alliance runs show the right crest on their event page, the Horde one on the lobby ticket, a custom run still shows it, a pre-upgrade run shows none, the form carries both crest links, and `factionCrest` rejects odd input. `editions.test.cjs`: a WoW-made run shows its crest in the original edition, a game session shows none.
- Both crest links return 200 with a browser-style Referer.
- `npx npm@11.21.3 ci` accepts the lock file (only its two version lines changed), then `npm test` 60 of 60 again.
- With the crest pointed at a dead link, the badge collapses to a tidy name-only pill in Chrome (no broken-image icon).
- The image workflow only runs on pushes to `main`, so this branch push built and published nothing.
- Headless Chrome with sample data at 1440 wide and in 390-wide frames: lobby (featured card, three queue cards incl. a placeholder one), event page and the form preview after clicking Horde then Alliance. Badges sit top-left, clear of the title, no sideways scrolling.

**Not checked**
- Jake's live site and container.

**Released**
- OpenBot's merge was blocked on the Mac, so a later Claude session merged PR 29 (`7bb7e1a`) when Jake asked. The squash message kept a `[skip ci]` commit line, so the push built nothing. The image workflow was then started by hand (`workflow_dispatch`, run 48244282173) and published `ghcr.io/mckenna654/freetoplay:latest` and `:v1.10.1`. No git tag or GitHub release.
- Lesson: don't put `[skip ci]` in commits on a branch that will be squash-merged, or remove the line from the squash message.

**Next step**
Once the build is green, Jake moves his WoW container to `:v1.10.1` (no settings change) and checks a run card in the lobby. `:v1.10.0` is a safe way back.

## 2026-12-02: WoW edition as a run calendar any community can host (v1.10.0, merged as PR 27)

Jake asked for the WoW edition to work for any Discord community: no hard-coded branding, the name from `COMMUNITY_NAME`, "WoW Run Calendar" when it is empty, and his install still showing "Bedtime Raiders". He reviewed it locally first, then asked for the merge and build.

**Audit**
- No "Bedtime Raiders", guild URL, Discord ID or channel name was hard-coded in the app: the name already came from `COMMUNITY_NAME` (only the tests used it). What still said FreeToPlay in WoW mode: the browser tab when no name is set, the FREE TO PLAY sidebar wordmark, the footer, the members-only wording ("the The …" for names starting with "The"), the Discord post's FreeToPlay logo thumbnail (a link to this GitHub repo) and the `freetoplay-session.ics` file name.
- Left alone on purpose: the calendar file's `PRODID` and `UID@freetoplay` (not shown, and changing the UID would duplicate events people already added), the container and image names, the controller icon, and the past release notes.

**Changed**
- `src/edition.ts`: `communityName()`, `editionName()` (FreeToPlay or WoW Run Calendar), `siteName()` and `communityServer()` ("the X Discord server" / "our Discord server"). `web.ts` passes them to the views. `bot.ts` uses `siteName()`.
- `layout.ejs`: in WoW mode, the sidebar shows the site name in place of the FREE TO PLAY wordmark (`.brand-name` wraps long names). It also adds the description, application-name and Open Graph tags to every page, in both editions. The footer reads "<name> · WoW Run Calendar" or "WoW Run Calendar". `gate.ejs` uses `communityServer`.
- WoW Discord posts: a footer with the site name instead of the logo thumbnail. Fields, picture and buttons unchanged. Original edition posts keep the thumbnail.
- WoW calendar download: `wow-run.ics`.
- Docs: README (env table, WoW section, an example `.env.wow` with placeholders), `.env.example`, `docker-compose.wow.yml` comments. Bumped to 1.10.0 with CHANGELOG and `docs/releases/v1.10.0.md`. No new setting and no migration.

**Checked (Node 24.13 on the Mac)**
- `npm test`: 59 of 59 (52 before). New `tests/branding.test.cjs`: WoW with `COMMUNITY_NAME` empty and set, covering titles, sidebar, footer, meta tags, sign-in, not-a-member and Discord-unreachable screens, a "The …" name, HTML escaping, the Discord post and the calendar file name. It also checks that no WoW page contains "FreeToPlay", "Bedtime" or "mckenna654" when the name is empty. New test in `editions.test.cjs`: the original edition keeps its wordmark, footer, logo thumbnail and `.ics` name. `wow.test.cjs` still runs with `COMMUNITY_NAME=Bedtime Raiders` and passes unchanged.
- Five deliberate breakages (default name, bot footer, gate wording, sidebar, "The" handling) each failed a test.
- `npx npm@11.21.3 ci` accepts the lock file (only its version lines changed), then 59 of 59 again.
- Headless Chrome with sample data, at 1440 and 390 wide: sign-in screen and lobby with no name, "Bedtime Raiders" and a very long name. No sideways scrolling; long names wrap.

**Not checked**
- A real Discord post with the new footer, and Jake's running container. His container must still have `COMMUNITY_NAME=Bedtime Raiders` set (not visible from here) for the name to show.

**Released**
- Jake asked for the merge. PR 27 was squash-merged to `main` (`c65d433`), and the build published `ghcr.io/mckenna654/freetoplay:latest` and `:v1.10.0` (same digest, `sha256:b1ae63f7…`), with 59 of 59 tests passing inside it. The branch is deleted. No git tag or GitHub release was created.

**Next step**
Jake moves his WoW container to `:v1.10.0` (no settings change needed if `COMMUNITY_NAME=Bedtime Raiders` is set), then checks the website and the footer on the next Discord post.

## 2026-12-01: Security updates (v1.9.2, PR 25, lock file fixed in PR 26)

Jake asked to fix GitHub's two Dependabot alerts on `main`.

**Changed**
- `cross-spawn` 7.0.6 → 7.1.2 (alert 37, critical, Windows-only). It comes in through `prisma` → `@prisma/dev` → `foreground-child`, whose `^7.0.6` range allows the fix, so only the lock file changed.
- `effect` 3.20.0 → 3.22.5 (alert 36, high, ReDoS). `@prisma/config` 7.10.1 pins `effect` to exactly 3.20.0, and no newer Prisma 7 release changes that, so `package.json` has `"overrides": { "effect": "^3.22.1" }`. Remove the override once Prisma ships a fixed pin.
- First attempt (PR 25) let the Mac's npm 11.6 rewrite the lock file. It dropped two `@emnapi` entries that the Docker build's npm 11.21 requires, so `npm ci` failed in the image build and nothing was published. PR 26 rebuilt the lock file from the 1.9.1 one and changed only the `cross-spawn` and `effect` entries (version, resolved, integrity).
- **For lock file changes, run `npx npm@11.21.3 ci`** (the npm in `node:26-bookworm-slim` at this date) before merging. The Mac's own npm accepts lock files the build rejects.
- Bumped to 1.9.2. No app code changed.
- Dependabot PR 23 (cross-spawn) is covered by this. PR 21 (8 grouped updates) is separate and still open.

**Checked (Node 24.13 on the Mac)**
- `npm audit`: 0 vulnerabilities.
- `npm test`: 52 of 52. `prisma migrate deploy` on an empty database, `prisma generate` and `prisma validate` all succeed with the new `effect`, as the container's start-up runs them.
- With npm 11.21.3: the PR 25 lock file fails `npm ci` with the same error as the build, and the rebuilt one passes. Then `prisma generate`, `npm test` 52 of 52, `npm audit` 0, and `prisma migrate deploy` on an empty database.

**Released**
- Jake asked for the merge. The PR 26 build published `ghcr.io/mckenna654/freetoplay:latest` and `:v1.9.2`, with 52 of 52 tests passing inside it. Dependabot alerts 36 and 37 show as fixed, and Dependabot PR 23 closed itself. Both branches are deleted. PR 21 (grouped updates) is still open and untouched.

**Next step**
Optional: Jake moves the WoW container to `:v1.9.2`. Still owed: a screenshot of a real Discord post with the 1.9.1 picture.

## 2026-12-01: Pictures for WoW runs (v1.9.1, merged as PR 24)

Jake sent a screenshot of a real Hall of Thanes post in Discord (from his running WoW container: role counts, buttons and thumbnail all showing) and asked for a picture of the chosen activity, like the game art in the original edition.

**Changed**
- Each entry in `src/activities.ts` has an `image`: the first screenshot under that dungeon or raid in Blizzard's news posts 24301455 and 24303009, linked from `bnetcmsus-a.akamaihd.net`. Linked rather than copied into `public/`, because Discord must fetch it and `BASE_URL` is members-only, and to keep Blizzard's art out of the repo.
- `sessionArt(session)` in `src/session-utils.ts` returns the IGDB cover, or the catalogue picture for the session's `activityId`. `coverUrl` is unchanged and still only accepts IGDB, so a form can't point the picture anywhere else.
- `buildSessionMessage` (Discord), `partials/art.ejs` (lobby ticket and event page) use `sessionArt`. The form preview in `new-run.ejs` / `public/app.js` shows the picture when a listed activity is picked.
- Nothing is saved in the database, so existing runs get pictures with no migration.
- Footer credit now reads "details and pictures". Bumped to 1.9.1.

**Checked (Node 24.13 on the Mac)**
- All 12 picture links return 200 (1280×720; served as JPEG though the names end in .png). I looked at each one: all are in-game scenery, none is a map or table.
- `npm test`: 52 of 52. New test: listed dungeon and raid posts carry their picture, a custom run has none, a posted non-IGDB `imageUrl` is still dropped, an IGDB cover still wins, and the website and form show the picture. Breaking `bot.ts` or `art.ejs` on purpose fails it.
- Headless Chrome with sample data: the lobby, event page and form preview load the pictures; a custom title falls back to the placeholder; the event page still fits 390 wide.

**Not checked**
- How Discord shows the Blizzard picture in a real post. Expected to work like the IGDB covers, but not seen.

**Released**
- Jake asked for the merge. PR 24 was squash-merged to `main`, and the build published `ghcr.io/mckenna654/freetoplay:latest` and `:v1.9.1`, with the tests passing inside it. The branch is deleted. No git tag or GitHub release was created.

**Next step**
Jake's WoW container is pinned to `:v1.9.0`, so he changes the tag to `:v1.9.1` and applies. Then ask for a screenshot of a new or updated post.

## 2026-12-01: WoW Forever edition as a setting (v1.9.0, merged as PR 22)

Jake chose one project over two: the WoW edition is the same code and image, switched on with `EDITION=wow`.

**Changed**
- `src/edition.ts` reads `EDITION`. It decides the host form (`new-session.ejs` or `new-run.ejs`), the validator (`validateSession` or `validateRun`), the lobby wording and the footer. Everything about a saved session is read from the session itself, so a session looks and behaves the same in both editions.
- `src/activities.ts` is the activity list: the nine new dungeons and three raids from Blizzard's 20 October 2026 news posts, plus the factions and rulesets. Returning dungeons aren't in Blizzard's posts, so they are custom titles.
- `saveRsvp` in `src/rsvp.ts` takes a role. A session with the three role limits set needs a role to confirm; any other session uses `maxPlayers` as before.
- `src/membership.ts` checks `DISCORD_GUILD_ID` membership with the bot's token. The website is members-only when `EDITION=wow` or when a server ID is set. With `EDITION=wow` and no ID, or when Discord can't be reached, it stays closed.
- `buildSessionMessage` in `src/bot.ts` builds the Discord post for both new and edited posts.
- Migration `20261201000000_wow_forever` only adds optional columns.
- `public/app.js` holds both forms' scripts and picks one by what the page contains.
- New files: `docker-compose.wow.yml`, `src/views/new-run.ejs`, `gate.ejs`, `partials/tags.ejs`, `partials/roles.ejs`, `tests/wow.test.cjs`, `tests/editions.test.cjs`.
- Bumped to 1.9.0, so merging does not overwrite the `v1.8.4` image.

**Checked (Node 24.13 on the Mac)**
- `npm test`: 51 of 51, on the temporary test database. `tests/app.test.cjs` and `tests/sessions.test.cjs` are identical to `main` and pass, which is the evidence that the original edition is unchanged.
- A fresh clone of the branch: `npm ci`, `prisma generate` and `npm test`, the same steps the Dockerfile's build stage runs.
- Each new rule was broken on purpose once, and the matching test failed each time.
- `prisma migrate deploy` over a database made with only the two older migrations kept its session and RSVP unchanged. `prisma migrate diff` finds no difference between the migrations and the schema.
- Going back: the 1.8.4 code passed `prisma migrate deploy`, started, served the lobby and saved RSVPs on a database already upgraded by 1.9.0.
- In headless Chrome with sample data, both editions side by side. WoW: the picker, the role split, creating a dungeon, switching role, a full role shown as unavailable to someone else. Original: the game form, creating a session, a guest seeing the lobby. Pages checked at 1440 and 390 wide.

**Released**
- Jake asked for the merge. PR 22 was squash-merged to `main`, and the build published `ghcr.io/mckenna654/freetoplay:latest` and `:v1.9.0`. The build ran the tests on Linux with Node 26: 51 of 51.
- The `wow-forever` branch is deleted. No git tag or GitHub release was created for 1.9.0.

**Not checked**
- Anything against real Discord: sign-in, the membership lookup, the buttons in the sign-up channel, and how the post looks there.
- That the member lookup works with the privileged intents off. Discord's reference lists no intent for it, but it has not been tried.
- The image has not been started anywhere, and nothing ran on Unraid. `docker-compose.wow.yml` has never been run.
- Real IGDB search. After the script was reorganised, the original form's search was tried in Chrome with stand-in results (list, arrow keys, Enter, cover saved with the session), not with real IGDB credentials.

**Take care**
- Merging to `main` publishes `latest` and `v1.9.0`, and the original container picks it up on its next update. Its database gains the new columns on start. `v1.8.4` is the rollback.

**Next step**
Jake adds the second container on Unraid with `EDITION=wow` (README, "Running it beside the original FreeToPlay"). Signed out, the site must say "Members only". Then try a real sign-in and a button click in a test channel before pointing it at `#run-signups`. GitHub also reports 2 Dependabot alerts on `main`, and Dependabot PR 21 is open.

## 2026-11-05: Logo cleanup

**Changed**
- Removed the violet corner marks and old tagline from `public/logo.svg`, and regenerated `public/large-logo.png` from it.
- `public/small-logo.png` and `public/icon.svg` had neither and are unchanged, so the Discord thumbnail and favicon stay the same.
- The running app uses neither changed file, so this merged with `[skip ci]` and no new image or version.

**Also done, with Jake's approval**
- Created tags and GitHub releases for 1.8.0 to 1.8.4, with 1.8.4 marked as latest.
- Deleted the merged branches from GitHub. The notes in `~/agent-config` now say FreeToPlay runs on Node 26.

**Next step**
Pull `latest` on Unraid and run the checks in the v1.8.3 and login entries below. None of today's work has run there yet.

## 2026-11-05: Forged-request check on plain http (v1.8.4, branch `claude/origin-check`)

**Changed**
- `isOwnSiteRequest` in `src/session-utils.ts` now decides. It uses `Sec-Fetch-Site` when present, otherwise compares
  `Origin`, including its scheme, with the request's own address and `BASE_URL`. Requests with neither header are allowed, because browsers always
  send `Origin` on a POST.

**Checked**
- `npm test`: 36 of 36 on Node 24.13 on the Mac.
- Chrome over plain `http` on the Mac's LAN address: no `Sec-Fetch-Site` was sent, a page on another port was refused
  and changed nothing, and a form on the app's own origin still worked.

**Not checked**
- The image on Unraid, sign-in through Nginx Proxy Manager, and a real Discord sign-in.

**Next step**
Jake decides on the merge. The 1.8.3 checks for Discord sign-in on the live setup still apply.

## 2026-11-05: Fixes from the full code review (v1.8.3, branch `claude/review-fixes`)

**Changed**
- Discord handler can't reject, the client has an `error` listener, and `src/index.ts` logs stray rejections.
- `SameSite=Lax`, a `Sec-Fetch-Site` check on non-GET requests, POST `/logout`, and OAuth `state: true`.
- `src/rsvp.ts` is now the only place RSVPs are saved, and it enforces `maxPlayers` in a transaction.
- `public/app.js` moves calendar entries to the viewer's local day. The server query is padded by a day each side.
- Cancelling deletes first and uses the saved channel. Cleanup also uses the saved channel.
- `coverUrl` only accepts `https://images.igdb.com`. `prisma.config.ts` loads `.env`. A failed port bind exits with code 1.
- Rewrote the failed migration message, which used to recommend deleting `prod.db`.

**Checked**
- `npm test`: 34 of 34 on Node 24.13 on the Mac.
- With the server on UTC, headless Chrome placed entries on the correct day for Sydney, UTC and Los Angeles viewers.

**Not checked**
- A real Discord sign-in through the new `state` check, real Discord button clicks, and the bot against real Discord.
- The image on Unraid, and sign-in through Nginx Proxy Manager.

**Next step**
Jake decides on the merge. Afterwards, sign in with Discord once to confirm the `state` check passes on the live setup.

## 2026-11-05: Docker image moved to Node 26 (v1.8.2)

**Changed**
- Merged Dependabot's PR 3 at Jake's request, which moves both Dockerfile stages to `node:26-bookworm-slim`.
- `.nvmrc`, `AGENTS.md` and the README now say Node 26. `engines` stays at `>=24`.
- Bumped to 1.8.2, so `v1.8.1` remains a Node 24 image to fall back on.

**Checked**
- On Node 26.13 on the Mac: `npm ci`, `npm test` (22 of 22), `prisma migrate deploy`, and the built app started and served the home page.

**Not checked**
- The new image on Unraid, including `better-sqlite3` loading against a database on the appdata share.
- A real Discord sign-in, and the bot connecting to Discord under Node 26.

**Next step**
Pull `latest` on Unraid and run the checks in the login entry below. If Node 26 misbehaves, pin `:v1.8.1`.

## 2026-11-05: Login secret and saved logins (v1.8.1)

**Changed (branch `claude/secure-login-sessions`)**
- `SESSION_SECRET` no longer falls back to a hard-coded value. If it is empty or a public example value, the
  app generates a random secret and saves it as `session-secret` next to the database.
- Logins are saved in `sessions.db` next to the database, using the existing `better-sqlite3` package through
  `src/session-store.ts`. No new dependency, and no Prisma migration because it is a separate file.
- Bumped to 1.8.1 so merging does not overwrite the `v1.8.0` image.

**Checked (Node 24.13 on the Mac)**
- `npm ci`, `npx prisma generate` and `npm test` pass.
- The tests start the real app with no secret, restart it, stay signed in, and reject a cookie forged with
  `super-secret`. These end-to-end tests fail against the old session setup.

**Not checked**
- No Docker image was built, because Docker was not running. Nothing was tested on Linux or on Unraid.
- A real Discord sign-in needs real credentials. The tests use a saved login instead.

**Next step**
Jake decides on the merge. After merging, check on Unraid that `session-secret` and `sessions.db` appear in
`/mnt/user/appdata/freetoplay/data/`, and that a sign-in survives a container restart.

## 2026-11-05: Lobby redesign (branch `claude/unslop-ui`)

**Changed**
- Rewrote `src/styles/app.css` and all views: graphite surfaces, lime as the only accent, Bricolage Grotesque and
  IBM Plex Mono bundled in `public/fonts/`, Lucide icons in `src/views/partials/icon.ejs`.
- The hero now shows the real next session as a ticket. The queue below lists the next three after it, so the
  upcoming query takes 4 and includes each RSVP's user.
- Seat markers (`partials/seats.ejs`) replace the capacity bar and `2/4 going`. Lists over 12 seats show text only.
- Games without a cover get a colour from `artIndex`, repeated in `public/app.js` for the live form preview.
- Removed `public/lobby-art.webp`, `docs/lobby-art.md`, the top bar and the sidebar slogan block.
- Regenerated the README screenshots, except `docs/screenshots/lobby-banner.png`, which only the v1.7.0 notes use.

**Checked**
- `npm test` passes. Lobby, agenda, session and form pages viewed at 1440 wide and on phone sizes, signed in and out.
- Covers were checked with a stand-in image, not real IGDB art.

**Not checked**
- Real IGDB covers and Discord avatars, real Discord sign-in, and the Docker image on Unraid.
- `public/logo.svg` and the PNG logos still carry violet details and the old tagline. They were left alone.

**Next step**
Released as version 1.8.0, so the image publishes as `latest` and `v1.8.0`, and `v1.7.0` keeps the previous look as a
rollback. No git tag or GitHub release was created. Check a real IGDB cover and Discord sign-in on the live app.

## 2026-11-05: Dependabot and `npm audit` review

**Changed (branch `claude/audit-fixes`)**
- Removed `nodemon`. Nothing used it (`npm run dev` uses `tsx watch`), and it was the only source of the
  `minimatch` and `brace-expansion` warnings.
- Updated `body-parser` to 2.4.0, which also moves `qs` to 6.17.1.

**Checked (Node 24.13 on the Mac, clean copy each time)**
- `npm ci`, `npx prisma generate` and `npm test` pass on this branch and on PRs 5, 6, 7 and 8 separately.
- A rehearsal of this branch plus PRs 5, 7 and 8 passes all 9 tests and `npm audit` reports 0 vulnerabilities.
- On PR 5 and on the rehearsal, the rendered HTML of the main pages matches `main`. PR 5 also ran
  `prisma migrate deploy` against a database made with the old Prisma, then started and served the home page.

**Not checked**
- No Docker image was built, because Docker was not running. Nothing was tested on Linux.
- PR 3 (Node 26) was not run. PR 4 (GitHub Actions) can only run on `main`, where it publishes an image.
- Discord login and the bot need real credentials, so they were not exercised.

**Next step**
Jake decides on merges. Suggested order: PR 4, this branch, PR 5, PR 7, PR 8. Hold PR 3. PR 6 is not needed
once this branch or PR 5 lands. Each merge to `main` rebuilds the image and overwrites `latest` and `v1.7.0`.
