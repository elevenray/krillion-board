# Krillion Board

A small Discord bot for your group's daily [Krillion](https://krillion.io/) dives. Everyone logs their result after playing, and the bot keeps the standings, streaks and rarest answers.

Krillion has no public API, so results are entered by hand with `/log`.

## Commands

| Command | What it does |
| --- | --- |
| `/log depth:<number> [rarest:<text>] [date:YYYY-MM-DD]` | Log your result for today (or backfill a past day). Logging again the same day replaces your entry. |
| `/leaderboard [period]` | Standings for **today**, **this week** (default, Monday to Sunday) or **all time**. |
| `/streak [user]` | Current streak, best streak and total days played. |
| `/undo [date]` | Remove your entry for today (or a given day). Only you see the reply. |

Notes:

- **Depth** is whatever number Krillion shows for your dive. The board treats higher as better and ranks by the sum of daily depths, so playing every day matters.
- **Rarest answers are posted as spoilers** (`||like this||`) so nobody gets today's answers handed to them before they play.
- If everyone in the group should agree on what "a day" is, set `TIMEZONE` in `.env`. It defaults to `America/Los_Angeles`.

## Setup (about 10 minutes)

You need [Node.js](https://nodejs.org/) 18.17 or newer.

### 1. Create the bot

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**. Name it "Krillion Board" or whatever you like.
2. On **General Information**, copy the **Application ID**. This is your `CLIENT_ID`.
3. Open the **Bot** tab and click **Reset Token**. Copy the token. This is your `DISCORD_TOKEN`. Keep it private; anyone with it can control the bot.
4. You don't need any Privileged Gateway Intents. Leave them off.

### 2. Invite it to your server

You need the **Manage Server** permission on your server. Open this link in a browser after replacing `YOUR_CLIENT_ID`:

```
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&scope=bot%20applications.commands&permissions=18432
```

Pick your server and click **Authorize**. The permissions requested are only Send Messages and Embed Links.

### 3. Configure and run

```bash
cd krillion-board
npm install
cp .env.example .env      # then fill in the three IDs in .env
npm start                 # registers the slash commands in your server, then starts the bot
```

To get `GUILD_ID`: in Discord, turn on **Settings > Advanced > Developer Mode**, then right-click your server icon and choose **Copy Server ID**.

Try `/log depth:42` in your server. The bot only responds while `npm start` is running, so for daily use you'll want it on an always-on machine (a Raspberry Pi, a small VPS, or a free-tier host). With [pm2](https://pm2.keymetrics.io/): `npm i -g pm2 && pm2 start src/index.js --name krillion-board`.

## Run it 24/7 from GitHub (recommended)

Slash commands only work while the bot is running, so instead of leaving your PC on, keep the code in a GitHub repo and let a host run it. Every time you push a change to GitHub, the host redeploys automatically. These steps use [Railway](https://railway.com), but Render or Fly.io work the same way.

### A. Put the code on GitHub (no Git install needed)

1. Sign in at github.com, click **+ > New repository**, name it `krillion-board`, choose **Private**, and click **Create repository**.
2. On the new empty repo page, click **uploading an existing file**.
3. Open the unzipped `krillion-board` folder and drag **everything inside it** into the browser: the `src` folder, `package.json`, `package-lock.json`, `README.md`, `.env.example` and `.gitignore`.
4. **Do not upload** your `.env` file or a `node_modules` folder. Your `.env` holds your bot token and must never go on GitHub. (If your token ever does get posted anywhere, go to the Developer Portal > Bot > Reset Token right away.)
5. Click **Commit changes**.

### B. Deploy it

1. Go to railway.com and sign in with GitHub.
2. Click **New Project > Deploy from GitHub repo** and pick `krillion-board`. Allow Railway to access that repo when GitHub asks.
3. Open the service's **Variables** tab and add:
   - `DISCORD_TOKEN` = your bot token
   - `CLIENT_ID` = your Application ID
   - `GUILD_ID` = your server ID
   - `TIMEZONE` = `America/Los_Angeles`
   - `DATA_FILE` = `/data/scores.json`
4. Add a **Volume** to the service and set its mount path to `/data`. This is important: without a volume, your scores are wiped every time the bot redeploys or restarts.
5. Let it deploy. In the **Deploy Logs** you should see `Registered 4 commands` and then `Logged in as Krillion Board`.

Starting the bot now registers the slash commands automatically, so you don't need to run a separate deploy step.

### C. Updating later

Edit a file on GitHub (or upload a new version), commit, and the host redeploys on its own. Your scores stay put on the volume.

## Data

Scores live in `data/scores.json` (override with `DATA_FILE`). Back that file up if you care about the history. It's plain JSON, so it's easy to inspect or edit.

## Tests

```bash
npm test
```

Covers the date, streak and leaderboard logic.
