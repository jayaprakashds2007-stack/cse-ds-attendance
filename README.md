# CSE-DS (Attendance)

An Android and iPhone attendance tracker for every student in **B.E. CSE (Data Science), Semester VI** (Annamalai University, Hall 2317), built with Expo (React Native).
Each student installs it and tracks their own attendance against the class timetable.

## First launch: sign-up

Before anything else, the app asks for the student's **full name** and **roll number**, under the university emblem.
- All other screens stay locked until both are filled in correctly. Names can be in any script but can't contain digits; roll numbers are 3–20 letters or digits.
- Each student's name and roll number appear on the Today screen, on the Report, and in the **Share report** text, which students can send to a tutor or class rep on WhatsApp.
- **Settings → Edit details** lets a student fix their name, roll number or class.
- **Settings → Switch student** erases the phone's data and returns to sign-up, for phones that are passed on to someone else.
- Data stays on each student's phone. Nothing is sent to a server.

## Academic calendar 2026-27 (FEAT, even semester)

The app follows the university calendar out of the box:
- **Holidays and the short vacation** (20 Dec – 3 Jan) show "No classes", so they never count as absences or unmarked days.
- **Saturday day orders** load the right timetable automatically: 19 Dec Monday order, 20 Feb Tuesday order, 6 Mar Wednesday order, 24 Apr Thursday order.
- **Working day N of 90** appears on every class day. The numbering matches the calendar's "Series of Working Day" column, from 8 Dec 2026 (day 1) to 30 Apr 2027 (day 90).
- **CAT-1, CAT-2, class committee meetings and special days** show on the day itself and in the **Calendar** tab, with countdowns to the next exam and holiday.
- If classes are held on a calendar holiday anyway, open the day, tap **Follow a day**, and pick the timetable that was followed.
- To turn this off, use **Settings → Follow academic calendar**.

The calendar data lives in `src/data/academicCalendar.ts`. Update it there for the next academic year.

## What it does

- **Today:** shows each class for the day. Tap **Present**, **Absent** or **No class**, or tap **All present** to mark the whole day at once.
- **Percentage:** shows your overall and per-subject attendance, plus how many hours you can still miss or how many in a row you must attend to reach 75%.
- **Missed days:** warns you about past days that still have unmarked classes, so you can catch up.
- **Holidays and day changes:** you can mark a day as a holiday, have a working Saturday follow another day's timetable, or add extra and makeup classes.
- **Report:** shows every subject with a progress bar against your target, and its full history.
- **Timetable editor:** change, add or remove periods and subjects, including labs that span several periods.
- **Settings:** target % (50–100), count per hour or per class, semester start date, a daily reminder notification, backup and restore, and reset.
- **Offline:** all data stays on the phone. Nothing is uploaded.

## Run it on your phone (fastest)

You need Node.js 20 or newer on a laptop.

```bash
npm install
npx expo start
```

Install **Expo Go** from the Play Store or App Store. Then scan the QR code shown in the terminal. Your phone and laptop must be on the same Wi-Fi.

## Give it to the whole class

Build the APK once (below). Then share the download link or the `.apk` file in the class WhatsApp group. Each student installs it and signs up with their own name and roll number.
Android may ask students to allow "Install unknown apps" for WhatsApp or Files the first time.

## Build the APK

### Option A: GitHub (automatic)

Every change pushed to `main` builds a new APK on GitHub Actions and publishes it on the repository's **Releases** page. A build takes about 15 minutes. You can also start one from **Actions → Build Android APK → Run workflow**.

The newest APK is always at:

```
https://github.com/jayaprakashds2007-stack/cse-ds-attendance/releases/latest/download/CSE-DS-Attendance.apk
```

Share that link in the class group. The APK is built for real Android phones only (64-bit and 32-bit ARM), which keeps it around 50 MB. It doesn't install on PC emulators. To release an update, raise `expo.version` in `app.json` (for example 1.2.0 → 1.3.0) and `android.versionCode` (3 → 4) before pushing, so phones accept it as an upgrade.

### Option B: Expo cloud build (from a laptop)

```bash
npm install
npx eas-cli@latest login          # free Expo account
npx eas-cli@latest build -p android --profile preview
```

Answer **Yes** when it offers to create a project and a signing key. The build ends with a download link for the `.apk`.

For the Play Store, use `--profile production`. It builds an `.aab` file.

## iPhone

Expo Go (above) runs it on an iPhone straight away. A standalone iPhone build (`eas build -p ios`) needs an Apple Developer account.

## Change the timetable in code

Everything can be edited inside the app. To change what a fresh install starts with, edit `src/data/defaults.ts`:

- `DEFAULT_SUBJECTS`: codes, names, faculty, rooms, colours. Set `tracked: false` for anything that shouldn't count (Library is off by default).
- `DEFAULT_SLOTS`: `s(day, subjectId, startPeriod, length)`, where day is 1 = Monday … 6 = Saturday and periods are numbered 0–6.
- `DEFAULT_PERIODS`: bell timings.
- `DEFAULT_SETTINGS`: class name, target %, semester start date. Leave `studentName` and `rollNo` empty, because each student enters their own.

## Logo and app name

- `assets/logo.png` is the emblem shown on the sign-up screen and the Today header.
- `assets/icon.png`, `android-icon-*.png` and `splash-icon.png` are the launcher icon and splash screen, made from the same emblem.
- The supplied logo is only 299×249 px, so the launcher icon is slightly soft. A higher-resolution logo will make it sharper: replace the files and rebuild.
- The app name is `expo.name` in `app.json`: **CSE-DS (Attendance)**. Android shortens long names under the icon, to roughly the first 12 characters.

## Project layout

```
src/app/            screens (Expo Router)
  (tabs)/index.tsx      Today
  (tabs)/report.tsx     Report
  (tabs)/timetable.tsx  Timetable editor
  (tabs)/settings.tsx   Settings
  subject/[id].tsx      Subject detail + history
  subject-edit.tsx      Add / edit subject
  welcome.tsx           First-launch sign-up (name + roll number)
  (tabs)/calendar.tsx   Academic calendar events and countdowns
src/data/academicCalendar.ts  holidays, day orders, events (2026-27)
src/components/     UI pieces (class card, calendar, sheets, dialogs, progress ring)
src/lib/            data types, storage, attendance maths, reminders
src/data/defaults.ts  your timetable
```

## Useful commands

```bash
npx tsc --noEmit     # typecheck
npx expo-doctor      # check dependencies
npx expo start --web # run in a browser
```
