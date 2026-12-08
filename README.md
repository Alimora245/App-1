# رفيق — Rafiq

تطبيق جوال لكل من يريد أن يتذكّر: الأدوية، المواعيد، الاختبارات، والأشياء التي يحتاجها — مع تنبيهات على الهاتف. يمكن استخدامه لنفسك، أو مع العائلة لرعاية شخص (مثل الإخوة الذين يرعون الأب أو الأم).

A mobile reminder app (Expo / React Native) in **Arabic and English**, with **light and dark** themes and **phone notifications**. Use it for yourself, or together with family to care for someone.

## Features

- **Two modes** — *Just me* (personal reminders) or *Caring together* (who gave each dose, who goes to each appointment, weekly visit rotation).
- **Today** — remaining doses, what's coming up this week, open tasks.
- **Medicines** — daily schedule; one tap confirms a dose (and who gave it); alert at every dose time.
- **Schedule** — appointments, exams, reminders and more, with alerts at the time and/or 15 min – 1 week before.
- **Docs** — lab or exam results, prescriptions, papers, with a photo and notes.
- **To-do** — tasks and "things I need", with an alert on the morning they're due.
- **Settings** — language (phone / العربية / English), theme (auto / light / dark), notifications on/off + test, people and visit order.

## Run it

```bash
npm install
npx expo start        # scan the QR code with the Expo Go app
npx expo start --web  # browser preview (no notifications on web)
npm run typecheck
```

Installable Android APK: GitHub → **Actions** → **Build Android APK** → **Run workflow**, then download the artifact.

## Structure

```
App.tsx                 tabs, onboarding/settings routing, notification sync
src/types.ts            data model
src/store.tsx           state (reducer) and selectors
src/storage.ts          on-device persistence + migration from v1
src/prefs.tsx           language, direction and theme (useUI)
src/notifications.ts    schedules local notifications from the data
src/dates.ts            local-date helpers, Arabic/English formatting
src/ui.tsx              themed shared components
src/screens/*           one file per screen
```

## Roadmap

- Sync between family members' phones (replace `src/storage.ts` with Supabase/Firebase + invite codes).
- Copy document photos into app storage; native date/time pickers; iOS build.
