# Verification and publication

## Reference and data

The reference is the upstream Flutter revision linked in the [README](../../README.md). Native iPhone 16 reference captures cover all eight illustrated home scenes, all eight opening editorials, onboarding, menu, gallery, artifact browsing and details, events, timeline, collection and search. The checked-in [catalog tests](../../tests/data-parity.test.ts) compare the port with digests calculated by evaluating the original Dart data in both languages.

## Verified mobile behavior

| Surface | Verification |
| --- | --- |
| Build and launch | Xcode Release on iOS Simulator. Android arm64 Release with R8 and resource shrinking, installed with a temporary test signature and launched without a development server. |
| Onboarding and home | Advanced through all three pages, entered the app, opened a wonder, switched languages and checked persisted preferences. |
| Wonder tabs | Checked editorial pinning, switching tabs and returning to the original scroll position. Great Wall search returns 488 entries, including 222 in its date range. |
| Photos and media | Moved between gallery photos, closed fullscreen and checked that the last viewed position was selected. Confirmed native pinch and double-tap zoom reset. Played the embedded National Geographic video and opened interactive satellite mapping on Android and iOS. |
| Timeline and rotation | Verified pinch on the Android timeline. Android phone video rotated to landscape and returned to portrait on close. Checked tablet resizing on the same process. |
| Collection | Discovered a Great Wall artifact, opened it in the collection and checked its museum details. Both platforms retained 1 of 24 after a process restart. |
| Online and offline maps | Confirmed the regional Google map with its marker on both platforms and the satellite map on tap. On Android, opening Petra in airplane mode still displayed its regional map and marker. |
| About | Confirmed that source credits, the privacy link and license links are visible and accessible on iOS. |
| Accessibility and widget | Read named actions and selected state in both platforms’ accessibility trees. Built and embedded the iOS WidgetKit extension. Its collection URL opened the correct screen from both a running and a terminated app. |

## Visual comparison

Illustration framing, titles, editorial layout and gallery focus were compared with the native Flutter reference. The article shows a normal Google map at zoom 3 when online. The bundled offline fallback uses Natural Earth cartography. Native font metrics, transition timing, embedded media chrome and some screen layouts also differ. No pixel-identical result across every screen, language and device is claimed. Physical-device signing and store distribution were outside the requested GitHub publication.

The first row shows the upstream Flutter app on an iPhone 16 simulator. The second row shows this Nitro UI port on an iPhone 17 simulator. Captures are scaled to the same height.

![Home, editorial and gallery in Flutter and Nitro UI](../../docs/flutter-nitro-comparison.jpg)

## Publication

The [GitHub repository](https://github.com/leanhtuan1994/wonderous) is public on `main`. GitHub returned the README without authentication. A fresh clone passed frozen-lockfile installation, native module generation, TypeScript checking and all three catalog tests.
