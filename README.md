# رعاية الوالدين — Parent Care

تطبيق جوال يجمع الإخوة في مكان واحد لرعاية الأب أو الأم: جدول الأدوية مع تأكيد كل جرعة ومن أعطاها، مواعيد المستشفى ومن يرافق، صور التحاليل، وتوزيع المهام والزيارات الأسبوعية.

A mobile app (Expo / React Native, Arabic RTL) that helps siblings share the care of a parent.

## Features

- **اليوم (Today)** — remaining doses, next appointment, whose turn it is to visit, my tasks.
- **الأدوية (Medications)** — daily schedule; one tap confirms a dose and records who gave it and when; browse previous days.
- **المواعيد (Appointments)** — hospital/clinic visits with place, doctor, notes and the sibling who goes along.
- **التحاليل (Reports)** — lab results with a photo (camera or gallery) and notes.
- **المهام (Tasks)** — assign tasks to siblings, mark done; weekly visit rotation (Saturday–Friday).
- **العائلة (Family)** — siblings, the parent(s), "who am I on this phone", rotation order.

## Run it

```bash
npm install
npx expo start        # scan the QR code with the Expo Go app on your phone
npx expo start --web  # or preview in a browser
npm run typecheck
```

## Structure

```
App.tsx              tab bar + onboarding / family routing
src/types.ts         data model
src/store.tsx        state (reducer), selectors
src/storage.ts       persistence (AsyncStorage on the device)
src/dates.ts         local-date helpers, Arabic formatting
src/ui.tsx           shared components
src/screens/*        one file per screen
```

## Roadmap

- **Sync between siblings' phones** — data is device-only for now. Replace `src/storage.ts` with a synced backend (Supabase or Firebase) plus family invite codes; screens don't need to change.
- Dose reminders (local notifications), copy report photos into app storage, native date/time pickers.
