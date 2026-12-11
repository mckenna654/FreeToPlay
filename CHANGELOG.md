# Changelog

All notable changes to FreeToPlay are documented here.  
The project follows [Semantic Versioning](https://semver.org/) on a **1.x** line.

---

## [1.10.4] — 2026-12-11

### Changed
- **Package updates.** `discord.js` 14.28.1, `better-sqlite3` 13.2.0, `dotenv` 18.0.10, and for building the stylesheet `tailwindcss` and `@tailwindcss/cli` 4.3.5, `autoprefixer` 10.7.1, `postcss` 8.5.34 and `@types/node` 26.6.12. These are the updates Dependabot grouped in its pull request, redone on the current code so this week's security fixes stay in place.
- No app code, settings or database changed. The rebuilt stylesheet differs only in Tailwind's own formatting.

---

## [1.10.3] — 2026-12-11

### Security
- **`ws` 8.21.1 → 8.23.1.** Closes GitHub's high-severity alert for `ws`, the WebSocket package the Discord bot's library (`discord.js`) uses to talk to Discord. Older versions could be made to use up memory by a flood of "ping" messages. FreeToPlay only connects out to Discord's own servers, so the risk was low, but the update removes it.
- No app code, settings or database changed. Both editions behave exactly as in 1.10.2.

---

## [1.10.2] — 2026-12-09

### Added
- **The ruleset on each WoW run's picture.** The badge in the top-left corner now shows the ruleset beside the faction, for example "Horde | RP-PvP". It appears on the lobby tickets, the event page and the preview beside the form.

### Changed
- **Rulesets use the short names players use.** Normal reads as **PvE**, Roleplay as **RP-PvE** and Roleplay PvP as **RP-PvP**. PvP and Hardcore are unchanged. This covers the form, the badge, the tags under each card, the month calendar and Discord posts. Searching the lobby works with either name.
- Saved runs keep Blizzard's ruleset names in the database, so nothing is migrated and older runs show the new names straight away.

---

## [1.10.1] — 2026-12-09

### Added
- **Faction crests on WoW runs.** Each run's picture now shows a Horde or Alliance badge in its top-left corner: the faction's crest and name, edged in red or blue. It appears on the lobby tickets, the event page and the preview beside the form, so the faction stands out at a glance instead of only in the small tag underneath. Suggested by a member of the community.
- Runs already on the calendar get the badge too. Runs with no faction (original edition sessions) show none.
- The crests are Blizzard's own faction icons, linked from Blizzard's icon site like the activity pictures, not copied into FreeToPlay.

---

## [1.10.0] — 2026-12-02

### Changed
- **The WoW edition is now a run calendar any Discord community can host.** Nothing on its website or in its Discord posts names FreeToPlay or one particular community any more. It takes its name from `COMMUNITY_NAME`, or calls itself **WoW Run Calendar** when that is empty.
  - The browser tab, the sidebar name, the page footer, the members-only screens and new page descriptions for link previews all use that name.
  - Discord sign-up posts show the name in their footer instead of the FreeToPlay logo. Everything else on the card is the same: picture, roles, counts and buttons. Existing posts pick it up the next time they change.
  - Calendar downloads are called `wow-run.ics`.
  - A name that already starts with "The" no longer reads "the The …".
- Settings stay the same: an install that already sets `COMMUNITY_NAME` keeps showing it. The original edition is unchanged.
- The README, `.env.example` and `docker-compose.wow.yml` explain the naming, and the README has an example `.env.wow` with placeholders.

---

## [1.9.2] — 2026-12-01

### Security
- Updated two packages that Prisma's command-line tool uses, closing GitHub's two security alerts: `cross-spawn` 7.0.6 → 7.1.2 (critical, but only affects Windows) and `effect` 3.20.0 → 3.22.5 (high, a slow-regex issue). Prisma 7.10.1 pins `effect` to the old version, so `package.json` now overrides it. No app code changed.

---

## [1.9.1] — 2026-12-01

### Added
- **Pictures for WoW runs.** Each listed dungeon and raid now shows Blizzard's picture of it on the Discord post, the lobby ticket, the event page and the form preview, as game art does in the original edition. Existing runs get theirs too, because the picture comes from the activity list rather than being saved with the run. Custom titles and PvP keep the coloured placeholder.

---

## [1.9.0] — 2026-12-01

### Added
- **WoW Forever edition.** Set `EDITION=wow` and the same image runs as a run calendar for WoW: Forever. Without it, FreeToPlay works as before.
  - An activity picker with Dungeon, Raid, PvP and Custom, and a bundled list of the dungeons and raids Blizzard has published, with suggested levels and group size. Other names are saved as custom titles.
  - Faction and ruleset on the form, the event cards and the Discord post.
  - Role limits for dungeons and raids, with Tank, Healer, DPS, Maybe and Withdraw buttons in Discord and on the web. A switch into a full role keeps the existing spot, and Maybe holds no spot.
  - Hosts can pick a role or organise without taking a spot.
- `DISCORD_GUILD_ID`: when set, only members of that Discord server can open the website. The WoW edition always needs it. The original edition stays open unless you set it.
- `COMMUNITY_NAME`: your community's name, shown on the website in place of FreeToPlay.

### Database
- One migration that only adds optional columns. Existing sessions and RSVPs are kept as they are.

---

## [1.8.4] — 2026-11-05

### Security
- Closed a gap in the 1.8.3 forged-request protection on plain `http` installs, such as a LAN address. Browsers don't send `Sec-Fetch-Site` there, so a page on another port of the same address could still act as a signed-in user. Requests are now also checked against their `Origin`.

---

## [1.8.3] — 2026-11-05

### Security
- Requests from other sites can no longer change sessions or RSVPs: login cookies use `SameSite=Lax`, cross-site requests are refused, and signing out now needs a POST.
- Discord sign-in checks the OAuth `state`, so a sign-in response the browser didn't start is refused.
- Session covers are only accepted from IGDB's image host. Older sessions with covers from elsewhere show box art instead.

### Fixed
- A failed Discord button reply, or a Discord connection error, can no longer crash the website.
- RSVPs now respect the player limit on the web and in Discord. Maybe and can't make it still work when a session is full.
- Calendar entries appear on the correct day for each viewer, whatever timezone the server uses.
- Cancelling deletes the session before announcing it, and tidying up Discord posts uses the channel they went to.
- `prisma` commands now read `.env`, so the README's local setup uses the same database as the app.
- The app now exits with an error when its port is taken, instead of reporting that it's listening.
- The message shown after a failed migration no longer tells you to delete your database.

### Added
- Optional `TZ` setting for calendar days when JavaScript is off.

---

## [1.8.2] — 2026-11-05

### Changed
- The Docker image and `.nvmrc` now use Node 26. Node 24 still works for local development.

---

## [1.8.1] — 2026-11-05

### Security
- `SESSION_SECRET` no longer falls back to a hard-coded value. When it is empty or a publicly known example value, the app generates a random secret and saves it as `session-secret` next to the database.

### Fixed
- Logins are saved in `sessions.db` next to the database instead of in memory, so restarts no longer sign everyone out and the memory leak warning is gone.

### Changed
- `SESSION_SECRET` is now optional. Existing values other than the public examples keep working.

---

## [1.8.0] — 2026-11-05

### Added
- Seat markers showing filled and open player slots on tickets, the calendar, the agenda, and session pages.
- Type-set box art in a stable colour for games with no cover image.
- Bundled Bricolage Grotesque and IBM Plex Mono fonts, and Lucide icons.

### Changed
- Redesigned every screen around quiet dark surfaces with lime as the only accent.
- The lobby hero now shows the real next session as a ticket, and the queue lists the sessions after it.
- Calendar entry times now use the viewer's local time, and time formats match across the app.
- Replaced slogans with plain wording and Australian spelling.

### Fixed
- The agenda no longer says "1 spots open".

### Removed
- The sci-fi hero artwork, the top bar, and the sidebar slogan block.

---

## [1.7.0] — 2026-10-14

### Added
- Calendar/agenda switch, session search, open-spots and my-sessions filters.
- Session calendar downloads (.ics), copyable invite links, and date shortcuts from the calendar.
- Guided session form with live preview, keyboard-accessible IGDB suggestions, and preserved input on validation errors.
- Integration tests using an isolated SQLite database.

### Changed
- Redesigned the dashboard, event details, and scheduling flow as a co-op gaming lobby with original sci-fi artwork, dark surfaces, violet/lime accents, and bold game-menu typography.
- Mobile navigation now includes hosting and personal sessions; phones default to the agenda view.
- New controller logo, matching Discord thumbnail and browser icon, and updated desktop/mobile screenshots in the README.

### Fixed
- Session start times now preserve the browser's selected instant across server timezones.
- Creating a session and reserving its host's spot is atomic.
- Game suggestions render as text instead of injecting HTML.
- Corrected asset and template paths when running the TypeScript development server.
- Updated Docker build and runtime stages to Node 24 to support the current SQLite and Prisma dependencies; documented the matching local development requirement.

---

## [1.6.1] — 2026-07-31

### Added
- Added visual loading states and error messages to the IGDB autocomplete search dropdown so users know when the API is fetching or failing.

---

## [1.6.1] — 2026-07-31

### Fixed
- **High-Res Images:** Fixed an issue where IGDB images appeared pixelated in the web dashboard banners and Discord embeds. The API now fetches `1080p` resolution images, preferring beautiful 16:9 gameplay artworks over vertical box art when available.

---

## [1.6.0] — 2026-07-31

### Changed
- **Game Search Provider:** Migrated game search and artwork to the **IGDB API** (powered by Twitch).
- Autocomplete search now securely authenticates with Twitch, caches the OAuth token automatically, and pulls high-resolution box art.
- Added `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` for IGDB authentication.

### Fixed
- Added robust loading states ("Searching IGDB...") and explicit error messaging to the search dropdown.
- Fixed severe Node.js 20 networking bugs (`ENOTFOUND`) by shifting the Docker base image to Debian `bookworm-slim` and globally forcing `ipv4first` DNS resolution to guarantee API connectivity on all Unraid networks.

---

## [1.5.1] — 2026-07-31

### Fixed
- Docker images are only built from `main` (historical release tags no longer rebuild old broken images)
- Clearer container startup errors when a migration fails
- Recovery guidance if `prod.db` is stuck after a bad update

### Upgrade / recovery
If the container loops on Prisma migration errors after a Force Update:

```bash
rm -f /mnt/user/appdata/freetoplay/data/prod.db
rm -f /mnt/user/appdata/freetoplay/data/prod.db-journal
```

Then set the image to `ghcr.io/mckenna654/freetoplay:latest` (or `:v1.5.1`) and restart.

---

## [1.5.0] — 2026-07-31

### Added
- Final branding with `large-logo.png` (README) and `small-logo.png` (web UI)
- MIT License
- Polished README, topics, and Docker/Unraid docs
- Larger sidebar logo treatment

### Changed
- Consolidated public docs around the stable 1.x release line

---

## [1.4.0] — 2026-07-31

### Added
- Discord embed **Web Dashboard** link button
- Clickable event title linking to the session page
- Reverse proxy support (`trust proxy` + secure cookies for HTTPS / Nginx Proxy Manager)

---

## [1.3.0] — 2026-07-31

### Added
- Hosts can cancel/delete their own events from the web UI
- Discord cancellation sync: deletes the original embed and posts a cancel notice
- Stores Discord message IDs for reliable cleanup

---

## [1.2.0] — 2026-07-31

### Added
- Modern dark SaaS dashboard (slate theme)
- Full monthly calendar grid
- Sidebar: upcoming sessions + active members
- Event detail pages with cover banner, roster, capacity bar
- RSVP statuses: Confirmed / Tentative / Declined
- Interactive Discord buttons (Join / Tentative / Decline)
- Prisma schema overhaul (`GameSession`, `RSVP`)

---

## [1.1.0] — 2026-07-31

### Added
- Video game database API integration
- Game name autocomplete when scheduling
- Automatic cover art on dashboard cards and Discord embeds

---

## [1.0.0] — 2026-07-31

### Added
- Initial FreeToPlay release
- Discord OAuth login
- Create / join gaming sessions via web UI
- Discord bot announcements for new sessions
- SQLite + Prisma persistence
- Docker image + Unraid-friendly compose/volume layout
- Tailwind dark UI foundation
