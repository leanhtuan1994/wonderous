// The five masks follow ArchClipper in the Flutter original.
// Map rasters are zoom-3 Web Mercator views of public-domain Natural Earth 1:50m data.
// https://www.naturalearthdata.com/about/terms-of-use/
import arch from './arch.svg'
import wideArch from './wide-arch.svg'
import pyramid from './pyramid.svg'
import flatPyramid from './flat-pyramid.svg'
import spade from './spade.svg'
import christRedeemerEn from './christRedeemer-en.png'
import christRedeemerZh from './christRedeemer-zh.png'
import chichenItzaEn from './chichenItza-en.png'
import chichenItzaZh from './chichenItza-zh.png'
import greatWallEn from './greatWall-en.png'
import greatWallZh from './greatWall-zh.png'
import petraEn from './petra-en.png'
import petraZh from './petra-zh.png'
import tajMahalEn from './tajMahal-en.png'
import tajMahalZh from './tajMahal-zh.png'
import pyramidsGizaEn from './pyramidsGiza-en.png'
import pyramidsGizaZh from './pyramidsGiza-zh.png'
import machuPicchuEn from './machuPicchu-en.png'
import machuPicchuZh from './machuPicchu-zh.png'
import colosseumEn from './colosseum-en.png'
import colosseumZh from './colosseum-zh.png'

import badgeHistoryEn from './badge-history-en.png'
import badgeConstructionEn from './badge-construction-en.png'
import badgeGeographyEn from './badge-geography-en.png'
import badgeHistoryZh from './badge-history-zh.png'
import badgeConstructionZh from './badge-construction-zh.png'
import badgeGeographyZh from './badge-geography-zh.png'

export const badgeTitles = { en: [badgeHistoryEn, badgeConstructionEn, badgeGeographyEn], zh: [badgeHistoryZh, badgeConstructionZh, badgeGeographyZh] }
export const masks = { arch, wideArch, pyramid, flatPyramid, spade }
export const maps = {
  christRedeemer: { en: christRedeemerEn, zh: christRedeemerZh },
  chichenItza: { en: chichenItzaEn, zh: chichenItzaZh },
  greatWall: { en: greatWallEn, zh: greatWallZh },
  petra: { en: petraEn, zh: petraZh },
  tajMahal: { en: tajMahalEn, zh: tajMahalZh },
  pyramidsGiza: { en: pyramidsGizaEn, zh: pyramidsGizaZh },
  machuPicchu: { en: machuPicchuEn, zh: machuPicchuZh },
  colosseum: { en: colosseumEn, zh: colosseumZh },
}
