# Wonderous

Wonderous is a native iOS and Android port of gskinner’s Flutter app, built with React, TypeScript, and Nitro UI. Swipe between eight illustrated world wonders to explore their history and architecture, browse photographs, and discover museum artifacts. The app includes the original English and Simplified Chinese content.

![Three iOS recordings showing a swipe from the Great Wall to Petra and the Colosseum, the Great Wall photo gallery, and the reveal of Jar with Dragon](docs/wonderous-motion-demo.gif)

In the iOS demo, the monument follows your swipe as the sky and foreground blend into the next wonder. The center panel follows a path through the Great Wall photo gallery. In the right panel, tapping a hidden jar reveals *Jar with Dragon* and adds it to your collection. [View still screenshots](docs/wonderous-preview.jpg).

## Getting started

Install Bun and the tools for your target platform. See the [Nitro UI installation guide](https://nitro-ui.com/docs/installation).

| Platform | Requirements |
| --- | --- |
| iOS | Apple Silicon Mac, Xcode 27, and an iOS Simulator |
| Android | JDK 17, Android SDK 36, NDK 29.0.14206865, CMake 3.22.1, Python 3, and an emulator or device |

Run the following commands from the repository root.

```sh
bun install --frozen-lockfile
bun run start
```

In the Nitro UI terminal, press `i` to launch on iOS or `a` to launch on Android.

## Builds and tests

Build a release for your target platform.

```sh
# iOS Simulator
bun run ios --build-only --release

# Android arm64
bun run android --build-only --release --abi arm64-v8a
```

Run the TypeScript checks and catalog tests.

```sh
bun run typecheck
bun run test
```

When signing for a physical iOS device, enable the `group.com.leanhtuan.wonderous.widget` App Group for both the app and its collection widget so they can share discovery progress.

## Content and offline use

Articles, illustrations, and the artifact search index ship with the app. Gallery photographs, museum object details and images, satellite maps, and videos load over the network. Each article includes a bundled regional map for offline use. The app saves your language, selected wonder, and collection progress on the device.

## Comparison with the Flutter app

The port was tested on iOS Simulator and Android Emulator, including discovering an artifact, opening its collection entry, and checking that progress survived a restart. The catalog tests compare both locales against the original Dart data, including 192 photographs, 2,686 search entries, and 24 hidden artifacts. See the [catalog tests](tests/data-parity.test.ts).

On Home, dragging horizontally moves the monument while the sky and foreground blend between wonders. Pull up to open the article, or release a short pull to return to the illustration. Onboarding captions and museum carousel cards also follow the drag. The page settling and staged entrances respect the system’s reduced-motion setting.

The comparison image shows the Flutter app in the top row and this port in the bottom row. Native text rendering, transitions, and embedded media controls can differ. [Compare the home screen, article, and gallery](docs/flutter-nitro-comparison.jpg).

## Credits and licenses

- **Original app.** gskinner created Wonderous in collaboration with the Flutter team. This port adapts its layouts, illustrations, editorial content, translations, and catalogs from revision `30ccc36`. Copyright © 2022 gskinner.com. [Original app](https://wonderous.app) · [Upstream source](https://github.com/gskinnerTeam/flutter-wonderous-app/tree/30ccc36a276223ebbb85dbb290d6ff2facf001ed) · [MIT license](LICENSE)
- **Native UI framework.** The port uses Margelo’s Nitro UI 0.3.0. [Nitro UI](https://github.com/margelo/nitro-ui) · [MIT license](licenses/nitro-ui.txt)
- **Museum objects and photography.** Artifact records come from The Metropolitan Museum of Art. Travel photographs come from the Unsplash collections curated for Wonderous. [The Met Collection](https://www.metmuseum.org/art/collection) · [gskinner’s Unsplash collections](https://unsplash.com/@gskinner/collections)
- **Offline maps.** Regional map previews use public-domain Natural Earth data. [Natural Earth terms of use](https://www.naturalearthdata.com/about/terms-of-use/)
- **Typefaces.** The app bundles Yeseva One, Tenor Sans, Raleway, Cinzel Decorative, B612 Mono, and Ma Shan Zheng. [Font licenses](src/assets/fonts/licenses)
