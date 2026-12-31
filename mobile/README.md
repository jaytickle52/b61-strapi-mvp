# Banner 61 school app

One app for every school (iPhone and Android). A parent enters the code their school gave them, and the app shows its news, events, staff, announcements and Parent resources, with its color on everything you can tap. Staff edit nothing here: everything comes from Payload.

- Built with Expo (React Native), SDK 58.
- Reads `https://websites.banner61.com/api/app/v1` (`payload/src/app-api`), which answers only with a school's code. Nothing lists the schools.
- The code: Banner 61 ticks **Turn on the school app** (Banner 61 > Schools); the school finds its code in School settings > Parents and sends it to families. A School Admin can change it there, and every phone then asks for the new one. It is shared by the whole school, so it shows that someone was given it, not who they are.
- No sign-in. The only thing kept about a phone is what it needs for urgent alerts, if the parent turns them on: its push address, school and picked grades.
- It is for families already at the school, so the website's Inquire, Visit and Apply buttons and footer links aren't in it. Staff tick **Leave out of the school app** on an open house or an application deadline.
- Grades: a school ticks the ones it has in School settings > Parents, and tags news, events and announcements. Parents pick theirs in the app. Untagged items go to everyone.
- This Week, the school's weekly message, is written in Banner Connect. Payload asks for it with the parent's code (`payload/src/app-api/this-week.ts`) and passes on the parts for their grades. It shows until that Saturday is over. The school needs the same Shared school ID in both places, and its app code entered in Banner Connect under Settings > Current Families.
- Directory: everyone's phone and email, never bios. My Teachers shows whoever teaches the children's grades (**Grades they teach** on each staff member), from the signed-in parent's children or else the grades picked on the phone.
- Your Family's To Do (permission slips, sign-ups, what's due) also comes from Banner Connect (`payload/src/app-api/family.ts`). A parent signs in with a code emailed to the address the school has for them. Only the sign-in is kept, in the phone's keychain; the list has children's names, so it's read again each time. They answer in the app (`src/app/needed/[id].tsx`); the family's private web page is only for older copies. Codes are real email, so signing in needs email switched on in Banner Connect.
- Calendar: the school's events and days off (typed in or imported from the school's own calendar feed in Payload, and marked **No School**), with what teachers add to the children's classes woven in for a signed-in parent (`src/lib/class-events.ts`, `payload/src/app-api/calendar.ts`). Class events are read again each time, never saved on the phone. With no grades picked, a signed-in parent sees the events for their children's grades.
- Classes: photos and a few words from a teacher to one class's families, also from Banner Connect (`payload/src/app-api/classes.ts`). The tab shows only at a school that has classes, and posts only to a signed-in parent, for their own children's classes. They answer with one of five emojis or a comment; comments stay folded and have no threads. Teachers post on the web, from the page behind For Teachers. Nothing here is saved on the phone: photo addresses stop working after an hour or two, and photos are kept in memory only (`src/ui/ClassPost.tsx`). A parent can tap Save Photo to put one in their own phone's photos (`src/lib/save-photo.ts`); the app may add photos there, never look through them. A new post doesn't send an alert. Homework is a post with a due date, never in the feed: one line above it says how much is due next, and opens every day that's still ahead (`src/app/homework.tsx`).
- Messages: private ones between a parent and their children's teachers (`src/app/messages`), opened from Classes. Never saved on the phone, and read again every 15 seconds while they're open. Banner Connect emails the parent when one is waiting; there's no push alert yet, because a phone's alerts aren't tied to a parent. The screens say that school leaders can read messages, and have to keep saying it.
- The last load is kept on the phone, so the app opens with no signal. It is cleared when the code stops working.

## Run it on a phone

1. Install **Expo Go** from the App Store or Google Play.
2. On a computer with [Node](https://nodejs.org) 22:
   ```
   git clone https://github.com/jaytickle52/b61-strapi-mvp
   cd b61-strapi-mvp/mobile
   npm install
   npx expo start
   ```
3. With the phone on the same Wi-Fi, scan the code: Camera on iPhone, Expo Go on Android. If it can't connect, use `npx expo start --tunnel`.

`EXPO_PUBLIC_API_URL=http://<computer's address>:3000 npx expo start` reads from another copy of the site.

## Install it on an Android phone

GitHub > Actions > **School app for Android** > Run workflow makes an installable file (`school-app-android`, kept 30 days). It also runs on every pull request that changes the app, and tries the file on an emulated phone against the live site (`scripts/try-android.sh`).

Open the file on the phone and allow installs from that app when Android asks. It's a test copy, signed with Expo's shared test key: urgent alerts are off, and it has to be removed before installing a store version.

## Where things are

| Folder | What |
| --- | --- |
| `src/app/` | Screens. The file names are the routes. |
| `src/ui/` | The design system's components: buttons, rows, panels, filters (`kit.tsx`), screen bars (`Screen.tsx`), the news body (`Html.tsx`) |
| `src/lib/` | Loading and saving (`api.ts`), the combined calendar (`class-events.ts`, `together.ts`), the chosen school (`school.tsx`, `follow.ts`), urgent alerts (`push.ts`), design values (`tokens.ts`), school colors, days, event wording (`when.ts`), links |

`banner61://school/<code>` opens the app with the code filled in, in store and test builds (not Expo Go).

## Design

The look comes from the [School App Design System](https://claude.ai/artifact/1stkAcuzY2AR972ZiL5wxX). Its colors, type and spacing are in `src/lib/tokens.ts` under the same names, so a change there is a change here. Each component follows that component's notes. The type is Figtree for every school. A school's color is darkened only if it's too light to read (`src/lib/color.ts`).

## Checks

`npm run typecheck && npm test && npm run bundle`

## Urgent alerts

Publishing an Urgent announcement with **Also alert phones** ticked sends it once, through Expo's push service (`payload/src/app-api/push.ts`). The server side is live. In the app, alerts stay hidden until it is tied to an Expo project, which needs Banner 61's accounts:

1. Expo account: `npx eas-cli login`, then `npx eas-cli init` in this folder. It writes `extra.eas.projectId` into `app.json`; that switches alerts on.
2. iPhone: Apple Developer account. `eas build` offers to create the push key.
3. Android: a Firebase project for `com.banner61.schools`. Its `google-services.json` goes in this folder (`android.googleServicesFile` in `app.json`), and its service account key is uploaded with `eas credentials`.
4. Turn on "Enhanced security for push notifications" in the Expo project, and put its access token in Vercel as `EXPO_ACCESS_TOKEN` (Production).

Alerts never work in Expo Go or a browser. They are sent only from the live site: Vercel previews hold copies of real phones' addresses, so they send nothing.

## Not done yet

- Test builds through TestFlight and Google Play (I4), and trying alerts on real phones.
- Final app name and icon. "Banner 61 Schools" and the current icon are placeholders, and so is `com.banner61.schools`. That ID can't change after the first store release.
- Website links that open the app (needs the store IDs).
