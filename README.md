# TrueBite

The honest calorie and protein tracker, designed for women and girls.

![Logging a typed meal, the daily dashboard, and the body and activity screen](docs/screenshots/screens.png)

Shown with sample data in the web preview.

## Run it

```powershell
npm install
npx expo start
```

Then press `w` for the web preview, or scan the QR code with the Expo Go app on your phone.

Step counting on Android and full reminders need a development build:

```powershell
npx expo run:android
```

## Accounts (Supabase)

Sign-in and cloud backup use [Supabase](https://supabase.com). One-time setup:

1. Create a free project at https://supabase.com/dashboard.
2. Open **SQL Editor**, paste the contents of `supabase/schema.sql`, and click **Run**. This creates the
   `user_data` table, security rules so each user only sees their own data, and the delete-account function.
3. Open **Project Settings > API Keys** and copy the **Project URL** and the **publishable key** (`sb_publishable_...`).
   Never use the secret key in the app.
4. Copy `.env.example` to `.env`, fill in both values, and restart `npx expo start`.

By default Supabase asks new users to confirm their email. The confirmation link works even if the page it
opens afterwards doesn't load. To skip confirmation while testing, turn off **Authentication > Sign In / Providers >
Email > Confirm email**.

How sync works: data is saved on the phone first, then uploaded to the user's account about 2 seconds after each
change. Signing in on a new phone downloads it. If the phone was offline, the newer copy wins.

## USDA food search

Online search uses USDA FoodData Central. The shared `DEMO_KEY` is rate limited, so get a free key at
https://fdc.nal.usda.gov/api-key-signup and put it in a `.env` file:

```
EXPO_PUBLIC_USDA_API_KEY=your-key-here
```

## What's inside

| Screen | File |
| --- | --- |
| Sign-up and body details | `src/app/onboarding.tsx` |
| Today dashboard | `src/app/(tabs)/index.tsx` |
| Log a meal | `src/app/(tabs)/log.tsx` |
| Body: weight, cycle, steps, workouts, reminders | `src/app/(tabs)/activity.tsx` |
| Supplements | `src/app/(tabs)/supplements.tsx` |
| Profile and analysis | `src/app/(tabs)/profile.tsx` |

| Logic | File |
| --- | --- |
| Food database (USDA values per 100 g) | `src/lib/foods.ts` |
| Meal sentence parser and hidden-calorie questions | `src/lib/parser.ts` |
| Calorie and protein targets, cycle phase, weight trend | `src/lib/health.ts` |
| Saved data (on device) | `src/lib/store.ts` |
| Weekly score and insights | `src/lib/insights.ts` |
| Reminders | `src/lib/notify.ts` |
