# TankerRate

Many homes in Bengaluru buy water from private tankers. Prices are opaque and jump during shortages. TankerRate lets residents log what they paid, so everyone can see the going rate in their area.

## What it does

- **Prices:** a map with one circle per locality, coloured by the median price per 1,000 litres over the last 30 days. Tap a circle for the median, number of entries, lowest and highest. A strip shows the cheapest area, the most expensive area, the gap and the total entries.
- **Check:** enter a locality, tanker size and price to see how it compares, for example "You paid 1.6× the Kengeri median".
- **Log:** record a delivery. This needs an account with a confirmed email, and is limited to 5 entries per person per day (India time).
- **My entries:** edit or delete what you logged.

The app ships with 150 **invented** sample entries. A badge shows when they are included, and a switch hides them.

### How the numbers work

- Every entry is stored with its rate: `price × 1000 / litres`.
- Colours compare an area with the typical area, which is the median of all area medians. Green is at least 10% below it, red is more than 15% above it, amber is in between. If prices rise across the whole city, the colours stay relative; the legend shows the rupee values.
- An area needs 3 entries in the last 30 days to be named cheapest or most expensive.

## Architecture

```
Browser (React + Vite + TypeScript, Leaflet + OpenStreetMap tiles)
   |  static site: AWS Amplify Hosting
   |  @aws-amplifygen3/backend-client-js
   v
AWS Amplify backend: sign-in (/auth) and Data API (/rest)
   v
Managed Postgres with row level security
```

There is no custom server. The rules live in the database, so they hold for anyone calling the API directly:

| Rule | Where |
|---|---|
| Anyone can read prices | `select` policy for `anon` and `authenticated` |
| Only the owner can edit or delete an entry | `update` and `delete` policies on `owner_id` |
| Who submitted an entry is never exposed | `owner_id` is left out of the `select` grant |
| Clients cannot set the owner, the sample flag or the created time | column-level `insert` and `update` grants |
| 5 entries per day, no future dates | trigger `private.check_delivery()` |
| Valid sizes, plausible prices | `check` constraints |
| 30-day medians | function `locality_stats(include_samples)` |

Deleting an entry frees its place in the daily limit, so people can correct mistakes.

| Path | Contents |
|---|---|
| `src/screens/`, `src/components/` | The four screens and shared UI |
| `src/lib/pricing.ts` | Normalising, medians, colour tiers, comparison |
| `src/lib/localities.ts` | The 40 localities and their approximate coordinates |
| `migrations/` | The schema, grants, policies and functions |
| `seed.sql` | The sample entries |
| `amplify.jsonc` | Build, routing and sign-in settings |
| `scripts/check-rules.mjs` | Tests the access rules through the API |

To add a locality, add it to `src/lib/localities.ts` and insert its id into `public.localities` in a **new** migration. Never edit a migration that has been applied.

## Run it locally

You need Node.js 22.12 or later, Docker running, and the latest AWS CLI v2. No AWS account is needed for local work.

```bash
npm install
aws amplifygen3 local run            # database, sign-in and the app, on http://localhost:5173
aws amplifygen3 local backend seed   # in a second terminal: load the sample entries
```

Emails sent locally, such as the confirmation link, appear at http://localhost:8025. `aws amplifygen3 local stop` stops the stack and keeps its data.

```bash
npm test        # unit tests
npm run build   # type-check and production build
```

To test the access rules, create two throwaway users, run the script, then delete them:

```bash
export CHECK_A=check-a@example.com CHECK_B=check-b@example.com CHECK_PASSWORD="$(openssl rand -base64 18)"
export AMPLIFY_BACKEND_URL=http://localhost:3001 AMPLIFY_BACKEND_PUBLISHABLE_KEY=hpk_v1.local
for u in "$CHECK_A" "$CHECK_B"; do printf %s "$CHECK_PASSWORD" | aws amplifygen3 local backend user create --email "$u" --email-verified; done
node scripts/check-rules.mjs
for u in "$CHECK_A" "$CHECK_B"; do aws amplifygen3 local backend user delete --email "$u" --yes; done
```

## Deploy

Sign in with `aws login` and set your region to `ap-south-1` (Mumbai).

```bash
aws amplifygen3 deploy                        # preview: builds the site and applies migrations
aws amplifygen3 backend seed --env preview    # optional: load or refresh the sample entries
aws amplifygen3 deploy -e production          # production, once preview looks right
```

Preview and production have separate databases and users. The build receives the backend URL and publishable key automatically; both are safe in browser code.

The sample entries are dated within 28 days of seeding, so they drop out of the 30-day figures after about a month. Run the seed command again to refresh them. It replaces only sample rows.

### Keeping the backend awake

On the Basic plan, a backend unused for 7 days is paused. The site still opens, but prices and sign-in fail until someone runs `aws amplifygen3 backend resume`; a visit does not wake it. The data is kept.

`.github/workflows/keep-backend-awake.yml` prevents this by reading one row from production and one from preview every 3 days. It runs once the file is on the GitHub repository's default branch and these variables are set:

```bash
for env in production preview; do
  d=$(aws amplifygen3 deployment get -e "$env" --output json)
  value() { jq -r --arg k "$1" '[.. | .EnvironmentVariables? // empty | .[] | select(.Key == $k) | .Value][0]' <<<"$d"; }
  gh variable set "${env^^}_BACKEND_URL" --body "$(value AMPLIFY_BACKEND_URL)"
  gh variable set "${env^^}_PUBLISHABLE_KEY" --body "$(value AMPLIFY_BACKEND_PUBLISHABLE_KEY)"
done
gh workflow run keep-backend-awake.yml   # try it now
```

Set them again if you replace a publishable key. GitHub turns off scheduled workflows in a public repository after 60 days without activity; re-enable it from the Actions tab. The workflow cannot prevent the separate pause that follows when the monthly database allowance runs out.

## Estimated monthly cost

**₹0 on the Amplify Basic plan.** AWS states that Basic is never billed. When an allowance runs out, the service pauses until the next month instead.

| Basic plan allowance | Amount per month |
|---|---|
| Data transfer | 100 GB |
| CDN requests | 1 million |
| Build and server compute | 5 vCPU-hours, 400 GB-hours |
| Database compute | 100 BCU-hours per backend |
| Database storage | 1 GB per backend |

Database compute is the limit to watch. The database sleeps after 5 minutes without traffic and uses at least 0.5 BCU while awake, so 100 BCU-hours is at most about 200 hours awake, or 6 to 7 hours a day. Steady traffic all day would use it up before the month ends. Basic also pauses a backend that nobody has used for 7 days (see [Keeping the backend awake](#keeping-the-backend-awake)). Basic has no point-in-time database recovery.

The next step up is Pro at $20 a month per AWS account, with 300 BCU-hours, 10 GB of database storage and 1 TB of transfer. Usage beyond that is billed only if you turn overages on.

Figures are from the [Amplify pricing page](https://aws.amazon.com/amplify/pricing/), read on 11 December 2026. Check it before relying on them.

## Before a public launch

- **Email:** the built-in sender is limited to 100 sign-in emails a day per AWS account and region. For more, set your own SMTP server under `backend.auth.platform.customEmail.smtp` in `amplify.jsonc`.
- **Map tiles:** the public OpenStreetMap tile server is for light use. Switch to a tile provider if traffic grows.
- **Supplier names** are public free text. Plan how to handle complaints or abuse.

## License

[MIT](LICENSE), © 2026 Rohit P R. Map data © OpenStreetMap contributors.
