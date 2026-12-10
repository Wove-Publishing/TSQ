# TSQ mobile 2.0

Three tabs: Random, Issues, Library. Random selects only published poetry and fiction, avoiding immediate repeats where possible. Library retains the existing local bookmark key (including previously saved items). No account.

## Publishing issues
An issue is shown as forthcoming until its existing `published` flag is true and its optional publication date has passed at site build time. Add an editor-approved EPUB to the website and set the issue front matter's optional `epub` path to it (same-origin HTTPS when served). The reader prefers that file. If no approved EPUB is supplied, the app generates an EPUB 3 archive from the public feed, using only works explicitly marked compilation eligible and assigned to that issue; previously published work is excluded. It will not compile a forthcoming issue or guess eligibility from old feed data. Confirm editorial sequence, lineation, translations and image placement before release; an uploaded final edition is preferable for complex layouts.

The reader bundles EPUB.js and JSZip locally, renders one page at a time, supports swipe and Previous/Next, and remembers an EPUB location per edition. EPUBs are cached on device, along with the latest public feed. The app does not fetch external publication files or run scripts from issue EPUBs.

## Build and validate
The existing GitHub Actions Android workflow installs dependencies, prepares the TSQ assets and bundled reader, runs the test suite, creates a standalone APK and uploads it. Use the artifact from the latest successful run. No terminal is required for installation. The existing website feed needs to be redeployed before the new issue eligibility fields become available.

Automated tests cover random selection, contributor resolution, issue eligibility, and EPUB archive structure. Test actual page turns, cover layout, offline reopening and bookmark migration on Android/iOS before store release.

## First iOS TestFlight build

Use the existing Wove Publishing Apple Developer membership and Expo account, but select or create a **dedicated TSQ Expo project**. Never reuse Lore Lorn's project ID, bundle ID, provisioning profile or App Store Connect app record. Existing valid distribution certificates may be reused by EAS for the same Apple team; do not revoke Lore Lorn's credentials.

From the `mobile` directory of the checked-out TSQ repository:

```sh
npm install
npx eas-cli@latest whoami
# If not signed in, run: npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build --platform ios --profile testflight --auto-submit-with-profile testflight
```

Choose the existing Expo account/organisation and the TSQ project. Confirm the Apple team used for Lore Lorn when prompted. The iOS bundle ID is `com.wovepublishing.tsq`. EAS can configure distribution signing and create the matching App Store Connect record during interactive setup; if the record already exists, use that record instead. Confirm the app name and identifier before proceeding. Commit the resulting TSQ project linkage in app.json after verifying it belongs to TSQ.

The TestFlight profile uses store distribution (not ad hoc), the SDK 54 Xcode 26 build image, remotely managed signing and automatic iOS build-number increments. The Android APK workflow is unchanged. Check the Expo submission result and Apple processing status independently. TestFlight upload does not submit the app for public App Review.

## Repeatable TestFlight workflow

After a successful interactive build and submission:

1. Verify app.json has the correct TSQ-specific `extra.eas.projectId` and commit the project linkage.
2. In GitHub repository Settings > Secrets and variables > Actions, configure an `EXPO_TOKEN` secret with access to the TSQ Expo project. Never commit or print tokens or Apple private keys.
3. Set the repository variable `TSQ_ASC_APP_ID` to the **numeric Apple ID for TSQ** shown under App Information in App Store Connect (not Lore Lorn's ID). Alternatively, commit that verified non-secret ID as `submit.testflight.ios.ascAppId` in eas.json.
4. Ensure the TSQ Expo project has its own App Store distribution provisioning profile and an authorized App Store Connect submission API key assigned in EAS Credentials.
5. On the main branch, run Actions > TSQ iOS TestFlight > Run workflow. It validates configuration, runs tests, exports the iOS JavaScript bundle, and requests a store-signed iOS build with automatic TestFlight submission. Follow the EAS build and submission results; a successful build alone does not establish that Apple accepted the upload.

In App Store Connect, open The Scandinavian Quarterly > TestFlight, answer export compliance questions if prompted, create an internal testing group and add authorized team testers after the build is processed. Test navigation, offline reading, EPUB rendering, dark mode and save/remove flows on both iPhone and iPad. External testing and public App Store review are separate steps.
