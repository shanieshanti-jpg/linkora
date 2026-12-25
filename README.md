# Linkora — Android social network starter

**Tagline:** Connect. Share. Belong.

This is an Expo / React Native Android project. It includes a working local-first app experience and an optional Supabase backend connection point.

## Included in this first build

- Welcome, sign-up and sign-in screens
- Home feed with sample posts and stories
- Create text posts and attach a photo/video from the device
- Like posts and add comments
- Explore/search people and posts
- Follow/unfollow demo accounts
- Inbox with local demo conversations
- Profile screen and sign-out
- Local persistence using AsyncStorage
- Supabase client configuration and starter database schema

## Important current limitations

This is a functional **first project build**, not yet a production-ready social network. In local demo mode, accounts, likes, comments, posts and messages are stored on this device only. The seeded people and conversations are demonstration data. Stories currently show a preview notice rather than a live story viewer. Live multi-user messaging, push notifications, cloud media storage, reporting/blocking, moderation tools, password recovery and production profile editing still need to be connected and tested before public launch.

Do not publish the app as a live social network until authentication, database access, storage policies, moderation/reporting, privacy policy, terms, account deletion and safety workflows are configured.

## Requirements

- Node.js LTS
- npm
- Expo Go on an Android phone for the first preview
- A computer for the development commands

## Run the app

1. Extract this project.
2. Open a terminal in the `Linkora` folder.
3. Run:

   ```bash
   npm install
   npx expo start
   ```

4. Install **Expo Go** on your Android phone.
5. Scan the QR code shown in the terminal/browser.

If the phone and computer are on different networks, use:

```bash
npx expo start --tunnel
```

## Connect a real backend (Supabase)

1. Create a project at https://supabase.com.
2. In the project dashboard, open **Project Settings → API**.
3. Copy the Project URL and anon/public key.
4. Copy `.env.example` to `.env` and fill in:

   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```

5. Open the Supabase SQL Editor and run `supabase/schema.sql`.
6. Restart Expo after changing environment variables:

   ```bash
   npx expo start -c
   ```

The sign-up/sign-in screens will use Supabase Auth when these values are configured. The current feed and demo interactions remain local until the data services are wired to the Supabase tables. Never put a Supabase service-role key in the mobile app.

## Build an Android install file

For an installable APK / Play Store AAB, configure EAS Build:

```bash
npm install -g eas-cli
eas login
eas build:configure
```

For a test APK, add an EAS profile with `android.buildType` set to `apk`, then run:

```bash
eas build --platform android --profile preview
```

For Google Play:

```bash
eas build --platform android --profile production
```

Review package name, app icon, privacy disclosures, permissions, age rating and store listing before publishing. The current Android package id is `com.linkora.social`; choose the final id before the first Play Store release.

## Suggested next milestones

1. Create the Supabase project and configure authentication.
2. Wire profiles, posts, likes, comments and follows to Supabase.
3. Add secure media uploads and a real story viewer.
4. Implement real-time messaging and push notifications.
5. Add user reporting, blocking, moderation, account deletion and legal pages.
6. Test on multiple Android devices and prepare the Play Store listing.
