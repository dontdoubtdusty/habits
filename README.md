# Big Healthy Habits

Stretch routines, an interval timer, breathing exercises, water, medication check-offs and daily habits. It's part of the Big apps, alongside [Big Minty Finances](https://github.com/dontdoubtdusty/budget), [Big Saucy Recipes](https://github.com/dontdoubtdusty/cooking), [Big Skinny Health](https://github.com/dontdoubtdusty/diet), [Big Nudgy Reminders](https://github.com/dontdoubtdusty/reminders), [Big Shiny Rounds](https://github.com/dontdoubtdusty/cleaning) and [Big Tidy Home](https://github.com/dontdoubtdusty/backroom-cleanup). You can also open it inside [Big Juicy Suite](https://github.com/dontdoubtdusty/suite), which holds all of them except Big Shiny Rounds in one place. It's one file (`index.html`) with no build step and no server.

## Features

- Four tabs: **Today** for what's due today, **Move** for stretch, interval and breathing routines, **Meds** for your medications, and **Habits** for your daily habits
- Routines on **Move**, grouped into Stretch, Intervals and Breathing, with starter routines to begin with (Morning stretch, Desk break, Intervals 30/15, Box breathing and 4-7-8 breathing)
- Edit any routine: its name, kind, number of rounds, and steps with their seconds. Drag steps to reorder, and delete with Undo. Make your own with **New routine**.
- A full-screen player for every routine: a 5-second get-ready, a countdown ring, the next step, round count, pause, skip and back (back restarts the step; tap again for the one before). Beeps mark each new step and the last 3 seconds. The screen stays awake while it plays, but if you lock the phone the browser may pause it.
- Breathing routines show a soft circle that grows as you breathe in, holds still, and shrinks as you breathe out, with a gentle tone at each change instead of countdown beeps
- Finished routines show under **Recently** on the Move tab
- A stretch rotation at the top of **Move**: a body map, front and back side by side, that colors each of 14 body parts (neck, shoulders, chest, upper and lower back, arms and wrists, hands and fingers, core, hips and hip flexors, glutes, quads, hamstrings, calves and ankles, feet) by whether it's due for a stretch. Instead of stretching everything every day, each part comes due again after its own number of days (every 2 days for the hips, every 4 for the arms, and so on). Tap a part, or its chip under the map, to see when you last stretched it, change how often, and **Mark done**. Choose a male or female body under **Settings > Body map**.
- Three starter stretches for every body part, each with a hold time, reps and a short how-to. The part's panel shows **Up next**, the stretch you've gone longest without, so you rotate through them. **Start** plays it with a timer that calls out each side (left, right, left, right) and each rep. Add your own stretches, or change or remove any of them; every part keeps at least one.
- A **thoracic outlet syndrome** setting (nerve type, checked by a doctor or physio) under **Settings**: it hides overhead stretches, adds the neck and shoulder stretches TOS programs use, keeps upper-body holds to 20 seconds, and reminds you when to ease off.
- Medications on **Meds**: name, dose and one or more times a day, edited in place, with drag to reorder and Undo on delete
- As-needed meds: tick **As needed, no set times** on a med and set the hours to wait between doses. It shows under **As needed** on Today with a **Took one** button and when it's OK to take again, and never sends a reminder
- Pills left per medication: enter how many you have and how many per dose, and each dose you tick counts them down. When about 5 days are left, the dose and the medication say **Refill soon**. Leave the box empty to not count.
- Today's doses on **Today** in time order: tick each one off as you take it, see when you took it, and spot missed ones by their **Due** tag
- Dose notifications: turn them on under **Settings > Notifications** and your phone alerts you when a dose comes due, even when the app is closed. A dose you've already ticked off doesn't alert. Tap **Taken** on the alert to tick off that time's doses. They need you to be signed in to sync, and on iPhone they only work from the Home Screen app. Keep a phone alarm for anything you can't miss, since phones can delay notifications. On Android, if you also install other Big apps on your home screen, allow notifications for each of them (phone **Settings > Apps >** the app **> Notifications**): opening one that isn’t allowed makes Chrome switch notifications off for every Big app. While the app is open, a pop-up also tells you when a dose is due.
- Daily habits on **Today**: each one is a small thing you do right after something you already do (read for 5 minutes after your morning coffee, a 15-minute screen break after dinner). Tick it off any time that day. Dots show the last 7 days instead of a streak, so one missed day doesn't wipe out your progress. Add, change, reorder and remove habits on the **Habits** tab, which also shows each one's last 4 weeks.
- Each habit can be every day, only on chosen days (like Mon, Wed, Fri) or a number of times a week. Days off show as small rest dots and never count against you
- Water tracking on **Today**: tap a glass for each one you drink, with a progress bar toward your daily goal (8 glasses unless you change it under **Settings > Daily water goal**)
- A Life Savers card on **Today**: tap a candy for each one you eat, counted against a daily limit (4 unless you change it under **Settings > Daily Life Savers limit**); it turns orange if you go over
- A Coffee card on **Today**: tap a mug for each 8 oz cup, counted against a daily limit (3 unless you change it), with a note on spacing cups and when to stop for the day
- Choose which of Water, Coffee and Life Savers show on **Today** under **Settings > Cards on Today**, each shown with a preview of its icons. A new install starts with only Water on.
- Light, dark and automatic themes, plus a Day/Night option that switches to dark at 6pm and back to light at 6am
- Light haptic ticks when you save, delete, finish or toggle something, and buttons that visibly press in on every tap. Turn haptics off under **Settings > Haptics**.
- Backups you can share, download and import, with a weekly reminder
- **Download doses (CSV)** under **Settings > Backup**: every dose you took, as a spreadsheet file
- After a week or more away, a **Welcome back** card offers **Start from today**, so nothing shows as overdue from the time away
- Optional sync across devices with an email sign-in

## Using it

Turn on GitHub Pages for this repo (**Settings > Pages > Deploy from a branch > `main` / root**) and open the link it gives you. You can also open `index.html` straight from your computer, but installing and offline use only work from the GitHub Pages link.

### Install it as an app

- **iPhone or iPad (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome):** tap the menu, then **Install app** (or **Add to Home screen**).
- **Computer (Chrome or Edge):** click the install icon at the right end of the address bar.

Once it's installed, it opens full screen with its own icon and works without an internet connection.

### Files

| File | What it does |
| --- | --- |
| `index.html` | The whole app |
| `sync.js` | Optional sync across devices (shared by all the Big apps) |
| `push.js` | Notifications when the app is closed (shared with Big Nudgy and Big Juicy Suite). Needs the Cloud Function in `notify-functions`. |
| `guard.js` | Asks the browser to keep the saved data, and keeps a short log of problems shown in Settings (shared by the Big apps) |
| `feedback.js` | Haptic ticks and button press feedback (shared by all the Big apps) |
| `manifest.webmanifest` | The app's name, colors and icons, used when it's installed |
| `sw.js` | Saves a copy of the app so it opens offline |
| `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | The app icon at each size browsers and phones ask for |

**When you update the app:** nothing extra to do. The app always checks for a newer copy first and only falls back to the saved one when you're offline.

## Your data

Everything you enter is saved in your browser's `localStorage` on your device, and none of it is stored in this repository.

Each website address keeps its own separate storage, so your data doesn't follow you to a new address or device by itself. On iPhone, the home-screen app also keeps separate storage from the same page opened in Safari. Two ways to move it:

- **Backup:** go to **Settings > Share backup** (or **Download backup**) in the old place, then **Import backup file** in the new one.
- **Sync:** sign in under **Settings > Sync across devices** on each device. Your data is then also kept in the Big apps' Firebase database under your account. Sync is off until you sign in.

Your stretch rotation (how often each body part is due and when you last stretched it) is saved with the rest of your data. Saves from before version 0.11.0 are updated to include it automatically, and nothing else in them changes. From version 0.15.0 each part holds a list of stretches; a stretch you had changed in an older version stays at the top of its part's list.

Your pill counts (pills left and pills per dose) are saved with each medication. Saves from before version 0.20.0 start with no count, so nothing counts down until you enter one.

Your habits (what each one is, what it comes after, and the days you did it) are saved with the rest of your data. Saves from before version 0.13.0 get the two starting habits added automatically, and nothing else in them changes.

## Credits

The fonts are [Fredoka](https://fonts.google.com/specimen/Fredoka) and [Nunito](https://fonts.google.com/specimen/Nunito), which ship with the app (`fonts/`, SIL Open Font License).
