<p align="center">
  <img src="public/large-logo.png" alt="FreeToPlay" width="560">
</p>

<p align="center">
  <strong>Pick a game, set a time, see who’s in. Your gaming lobby + Discord bot.</strong>
</p>

<p align="center">
  <a href="https://github.com/mckenna654/FreeToPlay/releases"><img src="https://img.shields.io/github/v/release/mckenna654/FreeToPlay?style=flat-square&color=a98cff" alt="Release"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/mckenna654/FreeToPlay?style=flat-square&color=6366f1" alt="License"></a>
  <img src="https://img.shields.io/badge/docker-ghcr.io-2496ED?style=flat-square&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/discord-bot-5865F2?style=flat-square&logo=discord&logoColor=white" alt="Discord">
</p>

---

## About

**FreeToPlay** is a self-hosted web app and Discord bot for adult gaming groups who struggle to line up schedules.

Log in with Discord, pick a game, set a time, and let friends RSVP from the web calendar **or** straight from Discord. When someone creates or cancels a session, the bot keeps your channel in sync automatically.

Ideal for Unraid, Docker, Portainer, or any home server — with optional HTTPS via Nginx Proxy Manager.

The same image also runs as a **WoW: Forever run calendar** that any Discord community can host for itself when you set `EDITION=wow`. See [WoW Forever edition](#wow-forever-edition).

---

## Features

### Web dashboard
- **Gaming lobby UI** — your next session up front as a ticket, seat markers showing who’s in, and game art on quiet dark surfaces with one lime accent
- **Calendar and agenda** — monthly planning on desktop; readable agenda by default on phones
- **Find your next session** — search titles, games, or hosts; filter by open spots or your RSVPs
- **Upcoming session tickets** — game artwork, dates, and remaining spots at a glance
- **Event detail pages** — game artwork, host, notes, and a clear roster
- **RSVP statuses** — Going, Maybe, and Can’t make it, synchronized with Discord
- **Calendar downloads and sharing** — download an individual session as an .ics file or copy its invite link
- **Guided scheduling** — live preview, keyboard-accessible game search, and validation that preserves your input
- **Timezone-aware creation** — browser-local start times are stored as a precise instant; event details display your local time
- **Capacity tracking** — max players + live progress bar (e.g. 3/4 filled)
- **Host controls** — creators can cancel/delete their own events
- **Discord login** — Passport OAuth2, no separate accounts

### Game search & art
- **IGDB API autocomplete** — type a game name, pick from live results (powered by Twitch)
- **Cover art** — pulled automatically onto the dashboard and Discord embeds
- Works without an API key (manual game names still work)

### Discord bot
- **Rich embeds** on new sessions (title, game, time, slots, host, cover art)
- **Interactive buttons** — Join / Tentative / Decline, or Tank / Healer / DPS / Maybe / Withdraw on WoW dungeons and raids (syncs to the database)
- **Web Dashboard button** — opens your calendar so others can host too
- **Clickable event title** — links to that session’s web page
- **Cancellation sync** — deletes the original embed and posts a cancel notice

### Deploy & ops
- **Docker / GHCR image** — `ghcr.io/mckenna654/freetoplay:latest`
- **SQLite + Prisma** — simple single-file DB on a volume
- **Reverse proxy ready** — trust proxy + secure cookies for HTTPS domains
- **MIT licensed**

---

## Screenshots

The gaming lobby: quiet dark surfaces, one lime accent, and game art on session tickets. Screenshots use sample sessions and players; the coloured boxes with large game names show the fallback when a session has no IGDB artwork.

### Desktop lobby

![FreeToPlay gaming lobby with upcoming sessions and a monthly calendar](docs/screenshots/lobby.png)

<details>
<summary>Session details and scheduling</summary>

![Session details, roster, RSVP controls, and calendar download](docs/screenshots/session.png)

![Create a session with game search, local-time scheduling, and a live preview](docs/screenshots/create-session.png)

</details>

### Mobile

<p>
  <img src="docs/screenshots/mobile.png" alt="Mobile lobby and agenda" width="300">
  <img src="docs/screenshots/mobile-session.png" alt="Mobile session details and RSVP" width="300">
</p>

---

## Quick start (Docker / Unraid)

**Image:** `ghcr.io/mckenna654/freetoplay:latest`

| Setting | Value |
|--------|--------|
| Network | Bridge |
| Port | `3000` → `3000` |
| Path | Host `/mnt/user/appdata/freetoplay/data/` → Container `/app/data` |

### Environment variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DISCORD_CLIENT_ID` | Yes | Discord application client ID |
| `DISCORD_CLIENT_SECRET` | Yes | Discord application client secret |
| `DISCORD_BOT_TOKEN` | Yes | Bot token |
| `DISCORD_CHANNEL_ID` | Yes | Channel ID for session posts |
| `EDITION` | No | Leave empty for the original FreeToPlay. Set to `wow` for the [WoW Forever edition](#wow-forever-edition) |
| `DISCORD_GUILD_ID` | With `EDITION=wow` | Your Discord server's ID. When set, only its members can open the website, and the bot must be in that server. With `EDITION=wow` and no ID, the website stays closed to everyone |
| `COMMUNITY_NAME` | No | Your community's name. Shown on the website in place of FreeToPlay, and with `EDITION=wow` also in the sidebar, the members-only screens and the footer of Discord posts. Left empty, the WoW edition calls itself **WoW Run Calendar** |
| `BASE_URL` | Yes | Public URL, e.g. `https://f2p.example.com` or `http://192.168.1.50:3000` |
| `DATABASE_URL` | Yes | Must be `file:/app/data/prod.db` |
| `SESSION_SECRET` | No | Signs login cookies. Leave it empty and the app creates a random one for you (see below) |
| `IGDB_CLIENT_ID` | No | Twitch/IGDB Client ID for game search/art. Not used with `EDITION=wow` |
| `IGDB_CLIENT_SECRET` | No | Twitch/IGDB Client Secret |
| `PORT` | No | Defaults to `3000` |
| `TZ` | No | Your group's timezone, e.g. `Australia/Sydney`. Used for calendar days when JavaScript is off |

### Logins

People stay signed in for a week, including across restarts and image updates, as long as the `/app/data` path is mapped. The app keeps two files next to the database:

- `session-secret`: a random secret, created on first start when `SESSION_SECRET` is empty. Keep it private and include it in backups. Example values such as `super-secret` are ignored, because they are public.
- `sessions.db`: the saved logins. Deleting either file while the container is stopped is safe: it only signs everyone out.

---

## Discord setup

1. Create an app in the [Discord Developer Portal](https://discord.com/developers/applications).
2. **OAuth2 → Redirects:** add  
   `{BASE_URL}/auth/discord/callback`  
   Example: `https://f2p.example.com/auth/discord/callback`
3. Create a **Bot**, copy the token, enable message/embed permissions.
4. Invite the bot with the `bot` scope (Send Messages, Embed Links, View Channels, Read Message History).
5. Enable **Developer Mode** in Discord → right-click your channel → **Copy Channel ID**. For a members-only site, also right-click your server → **Copy Server ID** and use it as `DISCORD_GUILD_ID`.

---

## IGDB game database (optional)

FreeToPlay uses Twitch's IGDB to power game search and cover art.
1. Sign up at [dev.twitch.tv](https://dev.twitch.tv/console) and register an application.
2. Generate a Client Secret.
3. Set `IGDB_CLIENT_ID` and `IGDB_CLIENT_SECRET` as environment variables on your container.
4. Restart the container. On **Host a session**, type 3+ letters in **Game** for autocomplete + cover art.

---

## WoW Forever edition

Set `EDITION=wow` and the same image becomes a run calendar for a Discord community that organises pickup groups in WoW: Forever. Any community can host its own: nothing in it is tied to one guild or server, and it takes its name from `COMMUNITY_NAME`. It is one project with one image: a fix or feature in FreeToPlay reaches both editions in the same update. Organisers create runs on the web, and members sign up in Discord or on the web.

- **Activity picker** in place of the game search: Dungeon, Raid, PvP or Custom, with a searchable list of the dungeons and raids Blizzard has published for WoW: Forever, showing the suggested levels and group size. Any other name is saved as a custom title.
- **A picture for each listed dungeon and raid** on the Discord post, the lobby and the event page, in the same place the original edition shows game art. Custom titles and PvP show the coloured placeholder.
- **Faction and ruleset** on the form, the event cards and the Discord post. Each run's picture also shows a Horde or Alliance crest and the ruleset in its corner. Rulesets read as players say them: PvE, PvP, RP-PvE, RP-PvP and Hardcore.
- **Role limits** for dungeons and raids. Dungeons start at 1 tank, 1 healer and 3 DPS. A raid's size comes from the list and the host sets the split. PvP and custom sessions keep one player limit.
- **Tank, Healer, DPS, Maybe and Withdraw** buttons in Discord and on the web, with one RSVP per person and the same limits in both places. A switch into a full role is refused and the existing spot is kept. Maybe holds no spot.
- **Members only.** The calendar, creating sessions and web RSVPs need a Discord account that is in the server set as `DISCORD_GUILD_ID`.
- **Your community's name.** Set `COMMUNITY_NAME` and it appears in the browser tab, the sidebar, the members-only screens ("for members of the *Your Community* Discord server"), the page footer and the footer of each Discord sign-up post. Leave it empty and the calendar calls itself **WoW Run Calendar** and refers to "our Discord server".
- Sessions created before the switch keep their original Join, Tentative and Decline flow.

The list holds the nine new dungeons and three raids from Blizzard's news posts of 20 October 2026 ([dungeons](https://worldofwarcraft.blizzard.com/news/24301455), [raids](https://worldofwarcraft.blizzard.com/news/24303009)); factions and rulesets come from the [ruleset post](https://worldofwarcraft.blizzard.com/news/24302070). Blizzard's posts give no level ranges for returning dungeons, so those are entered as custom titles. The pictures are the first screenshot of each dungeon and raid in those posts. They are linked from Blizzard's site, not copied into this project, so Discord can show them even though the website is members-only. To change the list, edit `src/activities.ts`.

This is a fan-made tool. It is not affiliated with or endorsed by Blizzard Entertainment.

### Running it beside the original FreeToPlay

Run it as a second container from the same image. Give it its own Discord application, port and data folder, so it never shares a database or logins with the original.

1. **Discord application.** In the [Discord Developer Portal](https://discord.com/developers/applications) create a new application for it. Don't reuse the original's.
   - **OAuth2 → Redirects:** add `{BASE_URL}/auth/discord/callback`.
   - **Bot:** create the bot and copy its token. Leave the privileged intents off: Discord's reference lists no intent for looking up one member, which is all the membership check does. This hasn't been tried against real Discord yet, so confirm it with the first sign-in.
   - Invite the bot to your server with the `bot` scope and View Channel, Send Messages, Embed Links and Read Message History in the sign-up channel.
2. **IDs.** With Developer Mode on in Discord, right-click the server → **Copy Server ID** (`DISCORD_GUILD_ID`), and right-click the sign-up channel → **Copy Channel ID** (`DISCORD_CHANNEL_ID`).
3. **Unraid: Add Container.**

   | Setting | Value |
   |--------|--------|
   | Name | `freetoplay-wow` |
   | Repository | `ghcr.io/mckenna654/freetoplay:latest` |
   | Network | Bridge |
   | Port | Host `3001` → Container `3000` |
   | Path | Host `/mnt/user/appdata/freetoplay-wow/data/` → Container `/app/data` |
   | Variables | `EDITION=wow`, `DISCORD_GUILD_ID`, `DISCORD_CHANNEL_ID`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `BASE_URL`, `DATABASE_URL=file:/app/data/prod.db`, and optionally `COMMUNITY_NAME` and `TZ` |

   The host port and the data folder must differ from the original container's.

With Docker Compose instead, copy `.env.example` to `.env.wow`, fill it in and run `docker compose -f docker-compose.wow.yml up -d --build`. A filled-in `.env.wow` looks like this, with your own values in place of the placeholders:

```ini
DISCORD_CLIENT_ID="YOUR_DISCORD_CLIENT_ID"
DISCORD_CLIENT_SECRET="YOUR_DISCORD_CLIENT_SECRET"
DISCORD_BOT_TOKEN="YOUR_DISCORD_BOT_TOKEN"
DISCORD_GUILD_ID="YOUR_DISCORD_SERVER_ID"
DISCORD_CHANNEL_ID="YOUR_SIGN_UP_CHANNEL_ID"
COMMUNITY_NAME="Your Community"
BASE_URL="https://runs.example.com"
DATABASE_URL="file:/app/data/prod.db"
TZ="Australia/Sydney"
```

 That file sets `EDITION=wow`, port `3001` and the `./data-wow` folder for you. Neither route has been run yet.

---

## External hosting (Nginx Proxy Manager)

1. Set `BASE_URL` to your HTTPS domain, e.g. `https://f2p.example.com`.
2. Add the same domain callback in Discord OAuth2 redirects.
3. In NPM, add a Proxy Host:
   - **Domain:** `f2p.example.com`
   - **Forward to:** your server IP, port `3000`
   - **SSL:** Let’s Encrypt + Force SSL
   - Enable Websockets if available

---

## Local development

Use Node.js 24 or newer (`nvm use` selects Node 26). The Docker image uses Node 26 to support the current SQLite and Prisma dependencies.

```bash
git clone https://github.com/mckenna654/FreeToPlay.git
cd FreeToPlay
cp .env.example .env   # fill in Discord + secrets
npm install
npx prisma migrate dev
npm run dev
```

Open `http://localhost:3000`.

Each viewer sees calendar entries on the correct day for their own timezone, shown below the schedule. Which month's sessions are listed follows the server timezone, as do calendar days when JavaScript is off. Set the server/container `TZ` environment variable to your group's timezone (for example, `Australia/Sydney`) if needed. Ticket dates, calendar entry times, and session details are displayed in the viewer's local timezone when JavaScript is enabled. Without JavaScript, the form uses the labeled server timezone.

Run `npm test` to build and check the app against an isolated temporary SQLite database. Tests cover page rendering, search/filter state, session validation and creation, RSVP/cancellation permissions, both editions, role limits, the members-only check, the WoW edition's naming with and without `COMMUNITY_NAME`, upgrading an existing database, calendar exports, and the login secret and saved logins. They do not load your `.env` or connect to Discord.

For a local preview with sample sessions, run `node tests/support.cjs` after building and open the printed localhost URL. This fixture uses a separate temporary database; Discord login is intentionally disabled.

---

## Stack

- **Node.js** + **Express** + **EJS**
- **Prisma** + **SQLite**
- **discord.js**
- **Passport Discord OAuth**
- **Tailwind CSS**
- **Bricolage Grotesque** and **IBM Plex Mono** (bundled, SIL Open Font License) · **Lucide** icons (ISC License)
- **Docker** (multi-stage Debian Bookworm image)

---

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for the full **1.x** release history.

| Version | Highlights |
|---------|------------|
| **1.10.4** | Package updates (`discord.js` 14.28.1, `better-sqlite3` 13.2.0, Tailwind 4.3.5) |
| **1.10.3** | Security update: `ws` 8.23.1 |
| **1.10.2** | WoW edition: the ruleset beside the crest, with short names (PvE, PvP, RP-PvE, RP-PvP) |
| **1.10.1** | WoW edition: a Horde or Alliance crest on each run's picture |
| **1.10.0** | WoW edition as a run calendar any Discord community can host |
| **1.9.2** | Security updates for two packages Prisma uses (`cross-spawn`, `effect`) |
| **1.9.1** | WoW edition: a picture for each listed dungeon and raid, in Discord and on the website |
| **1.9.0** | WoW Forever edition (`EDITION=wow`): activity list, faction and ruleset, role limits, members-only website |
| **1.8.4** | Forged-request protection now also covers plain `http` installs |
| **1.8.3** | Fixes from a full code review: crash, security, player limit and calendar day fixes |
| **1.8.2** | Docker image moved to Node 26 |
| **1.8.1** | Secure login secret by default, and logins now survive restarts |
| **1.8.0** | Lobby redesign around the next session, seat markers, box art for games without covers, bundled fonts |
| **1.7.0** | Gaming lobby redesign, new branding, agenda/search/filters, calendar downloads, and timezone-aware scheduling |
| **1.6.0** | Migrated game search and artwork integration to IGDB |
| **1.5.1** | Docker build fix + migration recovery guidance |
| **1.5.0** | Branding, MIT license, docs polish |
| **1.4.0** | Discord web links, reverse proxy / HTTPS support |
| **1.3.0** | Host cancel + Discord cancellation sync |
| **1.2.0** | Calendar UI, RSVP statuses, interactive Discord buttons |
| **1.1.0** | Game search + cover art |
| **1.0.0** | Initial web app, Discord bot, Docker |

> **Note:** Pull `ghcr.io/mckenna654/freetoplay:latest` or pin `:v1.9.2`.
> Do not pin old tags like `v1.0.0`–`v1.4.0` for production — those point at early snapshots.

---

## License

[MIT](LICENSE) © mckenna654
