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

## Performance on Android and iOS

On a physical Galaxy S21 FE at 60 Hz, the optimized Nitro build cut Home memory by 45% and the p95 interval between presented frames by 49% compared with the earlier Nitro build. Flutter and optimized Nitro both reached 16.99 ms p95 during the tested swipe. Nitro still used 29% more Android-reported memory at Home and 96% more after four swipes. An earlier Android initial display also did not translate into an earlier observation of the illustrated Home screen.

| Android 16, arm64 release · lower is better | Flutter original | Nitro before | Nitro optimized |
| --- | ---: | ---: | ---: |
| Process-cold initial display | 229 ms | 157 ms | 162 ms |
| First captured Great Wall sky | 1,078 ms | — | 1,172 ms |
| Home memory, total PSS | 110.85 MiB | 259.01 MiB | 142.85 MiB |
| Home swipe, p95 presented frame interval | 16.99 ms | 33.35 ms | 16.99 ms |
| Swipe including 500 ms of settling, p95 | 16.92 ms | — | 16.96 ms |
| Memory after four swipes, total PSS | 119.69 MiB | 386.53 MiB | 234.11 MiB |
| GPU driver allocation at Home | 156.07 MiB | — | 94.45 MiB |
| GPU driver allocation after four swipes | 223.57 MiB | — | 168.71 MiB |
| Signed APK | 63.83 MiB | 67.51 MiB | 61.13 MiB |

Each runtime figure is the median of seven trials per app, with alternating launch order. The Flutter column is the paired control for the optimized build. The baseline CSV includes its own Flutter control. Android reports only 21.46 MiB under Graphics for Flutter at Home and 68.00 MiB for Nitro. The GPU driver covers different allocations. These counters overlap and should be read separately.

The target set before measuring was at least 20% lower on two of three Android metrics (initial display, Home PSS and swipe p95), with at most a 10% regression on the third. Only initial display met the 20% target. Home PSS exceeded the allowed regression in all seven pairs. A diagnostic build that removed the entire Home illustration still used 98.40 MiB against the 88.68 MiB target. [See the memory controls](docs/benchmarks/README.md#what-contributes-to-home-pss).

On the iPhone 17 simulator (iOS 27.2, M1 Pro), standalone Debug builds showed a different trade-off. Nitro's Home footprint was 42% smaller, but the first screenshot matching Home appeared about 4.3× later. Screenshot polling includes simulator launch and capture overhead. These timings do not establish production iPhone startup performance.

| iOS Simulator, standalone Debug | Flutter original | Nitro optimized |
| --- | ---: | ---: |
| First captured Great Wall sky | 723 ms | 3,126 ms |
| Home physical footprint | 172.0 MiB | 98.9 MiB |
| Physical footprint after four swipes | 174.8 MiB | 153.0 MiB |

**Nitro Release on the same simulator.** Across seven additional process-cold launches, the median time to the first captured Great Wall sky was **2,894 ms**. Median physical footprint was **67.3 MiB at Home** and **114.4 MiB after four swipes**. Flutter 3.47.1 rejects Release builds targeting the iOS Simulator, so the Flutter timings above are Debug only. [Release trials and build instructions](docs/benchmarks/README.md#standalone-nitro-release).

Across four Android swipes, Nitro used 3.27 CPU-seconds versus 3.68 for Flutter (11% less). The later target of halving every Flutter metric is unmet. In the fixed 60 Hz Android test, half the original swipe p95 would be 8.50 ms, below the 16.67 ms refresh period. [Optimization research and experiments](docs/benchmarks/README.md#testing-a-twofold-improvement).

The Android renderer now shares large bundled images with the GPU, reuses decodes across small layout differences, and avoids unnecessary offscreen layers. Nitro also loads museum search data on demand and bundles a subset of the editorial typeface. Regenerate the font after editing localized articles with [the subsetting script](tools/subset-editorial-font.py). Build details, sampling limits, APK hashes, raw trials and reproduction commands are in the [benchmark notes](docs/benchmarks/README.md).

## Credits and licenses

- **Original app.** gskinner created Wonderous in collaboration with the Flutter team. This port adapts its layouts, illustrations, editorial content, translations, and catalogs from revision `30ccc36`. Copyright © 2022 gskinner.com. [Original app](https://wonderous.app) · [Upstream source](https://github.com/gskinnerTeam/flutter-wonderous-app/tree/30ccc36a276223ebbb85dbb290d6ff2facf001ed) · [MIT license](LICENSE)
- **Native UI framework.** The port uses Margelo’s Nitro UI 0.3.0. [Nitro UI](https://github.com/margelo/nitro-ui) · [MIT license](licenses/nitro-ui.txt)
- **Museum objects and photography.** Artifact records come from The Metropolitan Museum of Art. Travel photographs come from the Unsplash collections curated for Wonderous. [The Met Collection](https://www.metmuseum.org/art/collection) · [gskinner’s Unsplash collections](https://unsplash.com/@gskinner/collections)
- **Offline maps.** Regional map previews use public-domain Natural Earth data. [Natural Earth terms of use](https://www.naturalearthdata.com/about/terms-of-use/)
- **Typefaces.** The app bundles Yeseva One, Tenor Sans, Raleway, Cinzel Decorative, B612 Mono, and Ma Shan Zheng. [Font licenses](src/assets/fonts/licenses)
