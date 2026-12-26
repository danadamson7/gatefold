# Gatefold 1.3.0 · Google sign-in and listening sync

Use one dedicated Firebase project for your personal library. You can keep using Gatefold offline without completing any of these steps. This version syncs listening statistics between desktop installations. Drive streaming and the Android player are separate milestones.

## Before installing

Choose **Settings → Statistics → Export metadata** in Gatefold. Keep the JSON as a recovery copy. For a full local backup, close Gatefold and copy the entire `%APPDATA%\\Gatefold` folder somewhere private. Install over the previous version using the same Windows account. Keep your music in place.

## Set up Google once

1. Open the [Firebase console](https://console.firebase.google.com/). Create a **new** project called Gatefold. Keep the generated project ID handy. The Spark plan is sufficient to start. You can leave Analytics off.
2. Open **Authentication → Get started → Sign-in method**. Enable **Google**, choose your support email and save. In **Authentication → Settings → Authorized domains**, add `127.0.0.1` for the desktop browser callback if absent. Use the address alone without a port.
3. Open **Firestore Database → Create database**. Select **Standard edition**, database ID **(default)**, a suitable nearby region and **Production mode**. Leave access locked until the rules step below.
4. From Project overview, choose **Add app → Web** (the angle brackets icon). Register “Gatefold Desktop” without Hosting. Copy the value of `apiKey` from the configuration without the quotes. Find it again under **Project settings → General → Your apps**. Skip the SDK installation steps.
5. Open [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients). Select the **same project ID**. If prompted to configure branding, use Gatefold and your email. For a personal Gmail account choose External, and add yourself under **Audience → Test users** if in testing.
6. Choose **Create client → Desktop app**, name it Gatefold and download its JSON immediately. Keep this file private. Gatefold reads the Desktop client JSON locally. Never supply a service account key, a web OAuth client file or your Google password.

## Connect the PC

1. In **Settings → Google account & sync**, paste the Web API key. Select **Sign in with Google**, choose the Desktop client JSON and finish in your default browser. Check the account and project shown by Gatefold. Signing in alone leaves sync off.
2. Choose **Copy Firestore rules**. In your new dedicated Firebase project open **Firestore Database → Rules**. Replace the default rules with the copied text and select **Publish**. The app fills in your Firebase user ID. These rules restrict access to that Google user and Gatefold's statistics collection. Do not replace rules in a shared project.
3. Choose **Enable sync** and confirm. Wait for **Last sync**. If permission was denied, allow time for the rules to take effect and use **Sync now**. To check the first upload, open Firestore's Data tab and look under `users → your UID → gatefoldStats`. There will only be documents once there is listening activity.
4. Play a track for half its length or four minutes, whichever comes first. Verify the count increases once. Click **Sync now** twice and check the count stays the same. Restart Gatefold to check session persistence. For a second PC, sign in to the same project and account with the same original music tags. Enable sync there too. Use metadata export/import for transfers to another PC so each installation keeps its own device ID.

## What gets synchronized

- Gatefold sends hashed recording and playlist identifiers, device counters and last-played times. Audio, titles, paths, lyrics, artwork, metadata edits and playlist contents stay local. The Google sign-in requests basic identity only. The Firebase refresh token is encrypted locally using Electron safeStorage.
- Existing counts use the higher total for matching songs. Gatefold cannot distinguish two independent historical libraries from two backups of the same one. After enabling sync, new counted plays accumulate separately by device and merge on reconnect. Album and artist statistics are derived locally. There is no historical list of individual plays.
- Recording IDs use original artist, album artist tag, album, title, disc, track number and rounded duration. Duplicate matches are skipped. Retagged files can count as different recordings. Playlist totals match only when playlist IDs agree. A manually recreated or imported playlist can have a different ID.
- Sync runs on startup, after counted plays, on reconnection and about every 15 minutes while running. Offline changes persist in the local library. Errors retry after five minutes. Gatefold batches statistics into up to 16 documents and skips unchanged writes.
- **Pause** stops automatic sync. **Sign out** removes the saved Google session from this installation. Merged statistics stay on the computer. The local library remains linked to that account and project to prevent accidental transfer to a different account.
- Importing metadata or resetting counts pauses sync. Local resets do not delete cloud data. Enabling sync again can restore higher cloud counts. To clear the remote copy, pause all devices before deleting the gatefoldStats documents in the console. Resuming with old local totals can repopulate them.

## Troubleshooting

- If sign-in fails, confirm the Web API key and Desktop JSON are from the same Firebase project. Check the Google sign-in provider and the test-user list. Google may need a few minutes to activate a new client. Keep the browser on the same PC.
- For denied writes, check the database ID, Google account and rules. Pause sync to copy rules again. Keep Firestore locked to the intended UID. Never use open test rules.
- If the session expires, sign out and reconnect using your saved client JSON and the same account. Keep tokens, project credentials and library backups out of support messages and GitHub.

[Google desktop OAuth](https://developers.google.com/identity/protocols/oauth2/native-app) · [Firebase API keys](https://firebase.google.com/docs/projects/api-keys) · [Firestore security rules](https://firebase.google.com/docs/firestore/security/rules-conditions)
