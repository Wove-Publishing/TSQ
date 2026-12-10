# TSQ mobile 2.0

Three tabs: Random, Issues, Library. Random selects only published poetry and fiction, avoiding immediate repeats where possible. Library retains the existing local bookmark key (including previously saved items). No account.

## Publishing issues
An issue is shown as forthcoming until its existing `published` flag is true and its optional publication date has passed at site build time. Add an editor-approved EPUB to the website and set the issue front matter's optional `epub` path to it (same-origin HTTPS when served). The reader prefers that file. If no approved EPUB is supplied, the app generates an EPUB 3 archive from the public feed, using only works explicitly marked compilation eligible and assigned to that issue; previously published work is excluded. It will not compile a forthcoming issue or guess eligibility from old feed data. Confirm editorial sequence, lineation, translations and image placement before release; an uploaded final edition is preferable for complex layouts.

The reader bundles EPUB.js and JSZip locally, renders one page at a time, supports swipe and Previous/Next, and remembers an EPUB location per edition. EPUBs are cached on device, along with the latest public feed. The app does not fetch external publication files or run scripts from issue EPUBs.

## Build and validate
The existing GitHub Actions Android workflow installs dependencies, prepares the TSQ assets and bundled reader, runs the test suite, creates a standalone APK and uploads it. Use the artifact from the latest successful run. No terminal is required for installation. The existing website feed needs to be redeployed before the new issue eligibility fields become available.

Automated tests cover random selection, contributor resolution, issue eligibility, and EPUB archive structure. Test actual page turns, cover layout, offline reopening and bookmark migration on Android/iOS before store release.
