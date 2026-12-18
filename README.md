# wordnerd

An app that collects the English expressions you learn, fills in meanings and example sentences automatically, and helps you review with spaced repetition. It runs as both an iOS app and a website.

- **Home**: review cards (expressions due today and starred ones first), recommendations ("이런 표현은 어때요?"), add new words/expressions, real sentences where your expressions are used
- **단어장 (word list)**: search, sort (newest first / confusing first), add several lines at once, edit, delete (with undo)
- **Word Card**: flashcards and a 4-choice quiz → next review date is set with SM-2 spaced repetition
- **예문 Library**: a collection of saved real sentences (add your own or save from the corpus)
- **Timer**: pomodoro
- **Settings**: name, daily goal, accent color & highlighter color, sign out, account deletion, data-source credits
- **내 기록 (my stats)**: progress, this week, daily goal, review stats, today's tasks

**No end user's Claude/LLM tokens are used.** Meanings, examples and real sentences come from a self-built dictionary/corpus database. The LLM is called **only when the dictionary doesn't have an expression**, from the server, with the operator's own API key; the result is cached and shared with every user.

```
 iOS app ─┐                         ┌─ Postgres (catalog · user data · pgvector)
          ├─ Expo (React Native) ──▶│  Supabase  ─ Auth (email code login)
 Website ─┘   one codebase          └─ Edge Functions: enrich (auto-fill), recommend
                                              │
                         Python pipeline ─────┘  Wiktionary + Tatoeba → embeddings (gte-small) → loaded into DB
```

How it works and design rationale: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

```
wordnerd/
├─ app/          Expo app (iOS + web)
├─ supabase/     DB migrations, Edge Functions
├─ pipeline/     catalog-building scripts (Python)
└─ docs/
```

---

## Step-by-step guide

You can follow this in order. Each step ends with a **check** — if the check passes, go to the next step.

### 0. Prerequisites

| Item | Purpose | Required? |
|---|---|---|
| Node.js 20+ and Git | building/running the app | required |
| Python 3.11+ | building the dictionary DB | required |
| [Supabase](https://supabase.com) account | DB, login, server functions | required (free plan is enough to start) |
| [Expo](https://expo.dev) account | iOS builds (EAS) | needed for iOS |
| Apple Developer Program (US$99/year) | TestFlight / App Store | needed for iOS distribution |
| Anthropic API key | auto-fill for expressions not in the dictionary | optional (without it, those expressions are saved with only your own meaning) |

### 1. Get the code

```bash
git clone https://github.com/fromohio77/wordnerd.git
cd wordnerd/app && npm install
```
✅ Check: `npm run typecheck` finishes with no errors.

### 2. Create a Supabase project

1. Supabase dashboard → **New project** (region: Northeast Asia (Seoul) recommended). Save the DB password somewhere.
2. From **Project Settings → API** (or **Connect**), copy these three:
   - Project URL
   - `anon` (publishable) key → goes into the app (safe to expose)
   - `service_role` (secret) key → **server only. Never put it in the app or on GitHub.**
3. **Connect → Connection string (URI)** — save it; the Python pipeline uses it.

### 3. Create the DB schema

```bash
npx supabase login
npx supabase link --project-ref <project-ref>     # the xxxx part of the project URL
npx supabase db push --remote                      # applies supabase/migrations/*.sql to the online project
```
✅ Check: in the dashboard's **Table Editor** you see `expressions`, `examples`, `user_words`, `reviews`, `saved_sentences`, etc.

### 4. Set up login

**For testing (no SMTP yet): email link login**
1. **Authentication → Sign In / Providers → Email**: confirm "Enable magic links and email OTP" is on. Setting **Email OTP length** to 6 is recommended (the app accepts 6–8).
2. **Authentication → URL Configuration**
   - Site URL: `http://localhost:8081`
   - Add `http://localhost:8081` to Redirect URLs as well
3. Logging in on the website sends an email with a link → clicking it in the same browser logs you in.

**Before launch: custom SMTP → switch to email code**
Supabase only lets you edit email templates once custom SMTP is connected.
1. Get SMTP details from a mail service (e.g. Resend) → enter them in **Authentication → Emails → Set up SMTP**.
2. **Emails → Magic link or OTP** template body: put the code in with `{{ .Token }}`.
   e.g. `<p>wordnerd 로그인 코드: <b>{{ .Token }}</b></p>`
3. The iOS app uses the code login (it can't receive the link), so **this step is required for the iOS release**.
4. After deploying the website, add the real address to Site URL / Redirect URLs too.

✅ Check: after step 7 you can log in via the email link (testing) or the code (after SMTP).

### 5. Deploy the server functions

```bash
# optional: only if you want LLM fallback for expressions not in the dictionary
npx supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
npx supabase secrets set LLM_MODEL=claude-haiku-5-5 LLM_DAILY_CALLS_PER_USER=20

npx supabase functions deploy enrich
npx supabase functions deploy recommend
npx supabase functions deploy delete-account   # in-app account deletion (required for App Store review)
```
`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically by Supabase, so you don't set them.

✅ Check: both functions appear in the dashboard under **Edge Functions**.

### 6. Build the dictionary (catalog) DB

The quality of this step is the app's quality. **Make sure it works with the quick version first, then do the full version.**

```bash
cd pipeline
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
export DATABASE_URL="postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres"
```

**6-A. Quick version (5 minutes)** — loads only the 15 expressions in `seeds/manual.jsonl` (your current ones).
```bash
python load.py
```
✅ Check: `expressions` has 15 rows and the `embedding` column is filled.

**6-B. Full version** — idioms from Wiktionary + real sentences from Tatoeba.
```bash
python build_catalog.py --download      # Wiktionary dump (several GB; download takes a while)
python build_examples.py --download     # Tatoeba sentences + matching (first try with --max-sentences 300000)
python backfill_korean.py --top 3000    # optional, one-time: Korean meanings for frequent expressions missing one (operator API key)
python load.py
```
- Before downloading, check that the data URLs in the scripts (the `DUMP_URL` and `URLS` variables) are current on kaikki.org and tatoeba.org/downloads.
- Licenses: Wiktionary is CC BY-SA, Tatoeba is CC BY 2.0 FR. The app shows a source link next to every example. See the license section in [ARCHITECTURE.md](docs/ARCHITECTURE.md) before a commercial launch.

✅ Check: `expressions` has thousands of rows, and `examples` has rows with `source='tatoeba'`.

### 7. Run the app locally

```bash
cd app
cp .env.example .env     # fill in the URL and anon key from step 2
npx expo start           # press w → web, i → iOS simulator (Mac), or scan the QR code with Expo Go on your phone
```
✅ Check: email code login → add `That explains a lot` → the meaning and examples fill in automatically. Recommendations show on the home screen.

### 8. Deploy the website

```bash
cd app
npx expo export --platform web      # creates the dist/ folder
```
Upload `dist/` to Vercel, Netlify or Cloudflare Pages. It's a single-page app, so you need a rule that sends every path to `index.html`:
- Vercel: `vercel.json` → `{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}`
- Netlify: `dist/_redirects` → `/*  /index.html  200`

Add the deployed address to Supabase **Authentication → URL Configuration → Site URL**.

### 9. iOS build → TestFlight → App Store

```bash
npm install -g eas-cli
cd app
eas login
eas init                                 # links the Expo project
```
1. Change `ios.bundleIdentifier` in `app.json` to your own (e.g. `com.yourname.wordnerd`).
2. Fill in the Supabase URL and anon key in the `env` block of `eas.json` (or register them with `eas env:create`).
3. Build and submit:
```bash
eas build --platform ios --profile production
eas submit --platform ios
```
4. Install it on your iPhone through TestFlight in App Store Connect → test → submit for review.
- Before review: you need a privacy policy URL, and an **account deletion** feature for apps that create accounts (planned for next development). Also check App Store Connect's privacy questionnaire (email and learning records are collected).

### 10. Bringing over your existing expressions

Your 15 current expressions are already in `pipeline/seeds/manual.jsonl`. After logging in, paste the expressions below into "새로운 단어/표현 추가" all at once — they match the catalog, so meanings and examples come in as they are.

```
Half-assed
Phone it in / mail it in
Go through the motions
Don't knock it till you've tried it
With that said
Then again
Get something out of the way
That's news to me
I wouldn't put it past him
I wouldn't count on it
I'm having second thoughts
I'll take your word for it
That explains a lot
Let's not go there
binge-watching
```

---

## Costs (what uses tokens)

| Feature | What runs it | Cost |
|---|---|---|
| Meaning/example auto-fill | catalog lookup → if missing, LLM (operator key) → stored in shared cache | Only the first time each expression is missing. Per-user daily cap (`LLM_DAILY_CALLS_PER_USER`) |
| Recommendations | gte-small embeddings + pgvector + MMR | No LLM. Embeddings use Supabase's built-in model |
| Real sentences | Tatoeba corpus in the catalog | No LLM, no web search |
| Korean backfill (optional) | `backfill_korean.py` once | One-time cost at catalog-build time |

## Verification status

- ✅ Checked: app TypeScript type check, web build (`expo export`), screen rendering with fake data (desktop and mobile widths), spaCy idiom-matching rules
- ⚠️ Not yet run: SQL migrations against a real Supabase, deployed Edge Function behavior, full pipeline run on the full dumps, iOS device build. Steps 3–6 above double as these checks; if an error appears, keep the message as is and bring it back.

## Next development (phase 2)
- Account deletion, Sign in with Apple
- Real sentences from more sources (news/subtitle corpora with confirmed licenses)
- Collaborative filtering once there are users: item2vec / implicit ALS from `rec_events` and save logs → blended with content-based recommendations
- SM-2 → FSRS, push notifications for review reminders
