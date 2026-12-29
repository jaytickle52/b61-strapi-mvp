# Banner 61 school app

One app for every school (iPhone and Android). A parent picks their school, and the app shows its news, events, staff and announcements, with its color on everything you can tap. Staff edit nothing here: everything comes from Payload.

- Built with Expo (React Native), SDK 58.
- Reads the public connection at `https://websites.banner61.com/api/app/v1` (`payload/src/app-api`). Read-only, no sign-in, nothing about the parent is collected.
- A school shows up once **Show in the school app** is ticked on its record in Payload (Banner 61 > Schools).
- The last load is kept on the phone, so the app opens with no signal.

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

## Where things are

| Folder | What |
| --- | --- |
| `src/app/` | Screens. The file names are the routes. |
| `src/ui/` | The design system's components: buttons, rows, panels, filters (`kit.tsx`), screen bars (`Screen.tsx`), the news body (`Html.tsx`) |
| `src/lib/` | Loading and saving (`api.ts`), the chosen school (`school.tsx`), design values (`tokens.ts`), school colors, days, event wording (`when.ts`), links |

`banner61://school/<slug>` opens the app with that school picked, in store and test builds (not Expo Go).

## Design

The look comes from the [School App Design System](https://claude.ai/artifact/1stkAcuzY2AR972ZiL5wxX). Its colors, type and spacing are in `src/lib/tokens.ts` under the same names, so a change there is a change here. Each component follows that component's notes. The type is Figtree for every school. A school's color is darkened only if it's too light to read (`src/lib/color.ts`).

## Checks

`npm run typecheck && npm test && npm run bundle`

## Not done yet

- Push alerts (I3), test builds through TestFlight and Google Play (I4).
- Final app name and icon. "Banner 61 Schools" and the current icon are placeholders, and so is `com.banner61.schools`. That ID can't change after the first store release.
- Website links that open the app (needs the store IDs).
