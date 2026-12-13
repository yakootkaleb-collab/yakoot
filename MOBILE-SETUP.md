# YAKOOT STORE — Android & iOS setup

This project is prepared to package the existing React + Vite storefront with Capacitor.

## Requirements
- Node.js 20+
- Android Studio + Android SDK for Android builds
- macOS + Xcode for iOS builds (Apple requirement)
- The same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` values already configured in Vercel

## Local setup
1. Copy `.env.example` to `.env` and fill in the Supabase URL and anon/publishable key. Never put a Supabase `service_role` key in a mobile app.
2. Run `npm install`.
3. Run `npm run build`.
4. Add native projects once: `npm run android:add` and, on macOS, `npm run ios:add`.
5. After web changes run `npm run cap:sync`.
6. Open Android Studio with `npm run android:open`; open iOS with `npm run ios:open` on macOS.

## Important
- The native Android/iOS project folders are generated on the developer machine by Capacitor; they are not included in this source ZIP yet.
- iOS builds/signing and App Store submission require macOS/Xcode and an Apple Developer account.
- This ZIP did not include the live Vercel environment variables. Supabase connection in the mobile build must be supplied locally before building.
- The current app source README notes that checkout currently accepts cash on delivery only and product media uses URLs; this mobile packaging does not add new payment or upload features.
