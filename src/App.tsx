import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react'
import { MMKV } from 'nitro-mmkv'
import {
  createStackNavigator,
  NavigationContainer,
  useNavigation,
  useRoute,
  type StackNavigationProp,
} from 'nitro-ui-navigation'
import { Image, useSafeAreaInsets, View, type ViewRef } from 'nitro-ui-renderer'
import { AccessibilityLocale } from './accessibility'
import { art, scenes } from './assets'
import { collectibles, getWonders, strings, type Locale, type Wonder } from './data'
import { Editorial, media } from './editorial'
import { Gallery } from './gallery'
import { About, Home, Intro, Menu } from './home'
import { useMotionValue, VisibleTab } from './motion'
import { Museum } from './museum'
import { Events, Timeline } from './timeline'
import { Box, center, fill, palette, useSize } from './ui'

type Page =
  'home' | 'menu' | 'about' | 'details' | 'timeline' | 'collection' | 'search' | 'artifact' | 'found'
type Routes = Record<Page, { id?: string } | undefined>
const pages: Page[] = [
  'home',
  'menu',
  'about',
  'details',
  'timeline',
  'collection',
  'search',
  'artifact',
  'found',
]
const Stack = createStackNavigator<Routes>()
const prefs = new MMKV({ id: 'wonderous' })
type Progress = Record<string, number>

function readCollection(): Progress {
  try {
    const raw = JSON.parse(prefs.getString('collection') ?? '{}')
    return Object.fromEntries(
      collectibles
        .filter((c) => raw?.[c.artifactId] === 1 || raw?.[c.artifactId] === 2)
        .map((c) => [c.artifactId, raw[c.artifactId]]),
    )
  } catch {
    return {}
  }
}

function usePreferences() {
  const [introComplete, setIntroComplete] = useState(() => prefs.getBoolean('introComplete') ?? false)
  const finishIntro = () => {
    prefs.set('introComplete', true)
    setIntroComplete(true)
  }
  const [locale, setLocale] = useState<Locale>(() =>
    (prefs.getString('language') ?? media.preferredLanguage()).startsWith('zh') ? 'zh' : 'en',
  )
  const [index, setIndex] = useState(() => Math.min(7, Math.max(0, prefs.getNumber('wonder') ?? 0)))
  const [states, setStates] = useState(readCollection)
  function select(i: number) {
    prefs.set('wonder', i)
    setIndex(i)
  }
  function swap() {
    const next = locale === 'en' ? 'zh' : 'en'
    prefs.set('language', next)
    setLocale(next)
  }
  function mark(id: string, state: number) {
    const collectible = collectibles.find((c) => c.artifactId === id)
    if (!collectible) return
    const next = readCollection()
    if ((next[id] ?? 0) >= state) return
    next[id] = state
    prefs.set('collection', JSON.stringify(next))
    setStates(next)
    if (state === 1) media.updateCollection(Object.keys(next).length, id, collectible.title, '')
  }
  function reset() {
    prefs.remove('collection')
    setStates({})
    media.updateCollection(0, '', '', '')
  }
  return {
    introComplete,
    finishIntro,
    locale,
    index,
    states,
    select,
    swap,
    mark,
    reset,
    wonder: getWonders(locale)[index]!,
  }
}

const Context = createContext<ReturnType<typeof usePreferences> | null>(null)
const tabs = ['editorial', 'photos', 'artifacts', 'timeline'] as const

function TabBar({
  wonder,
  tab,
  select,
  home,
}: {
  wonder: Wonder
  tab: number
  select: (i: number) => void
  home: () => void
}) {
  const safe = useSafeAreaInsets(),
    { width, height } = useSize(),
    vertical = width > height
  const locale = useContext(AccessibilityLocale),
    s = strings[locale]
  const labels = [
    s.wonderDetailsTabLabelInformation,
    s.wonderDetailsTabLabelImages,
    s.wonderDetailsTabLabelArtifacts,
    s.wonderDetailsTabLabelEvents,
  ]
  const bg = tab !== 1
  const bar = useMotionValue(bg ? 1 : 0)
  useLayoutEffect(() => {
    bar.settle(bg ? 1 : 0, 300)
  }, [bg])
  return (
    <View
      layout={
        vertical
          ? { position: 'absolute', top: 0, left: 0, bottom: 0, width: 80, justifyContent: 'center' }
          : {
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              paddingBottom: safe.bottom,
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 8,
              height: 74 + safe.bottom,
            }
      }
    >
      <View
        isUserInteractionEnabled={false}
        layout={{ ...fill, top: vertical ? 0 : 12 }}
        style={{ background: 'white', opacity: bar.value }}
      />
      <Box
        accessibilityLabel={s.wonderDetailsTabSemanticBack}
        onPress={home}
        layout={{ width: 74, height: 74, padding: 2 + 4 * bar.value }}
        style={{ background: 'white', cornerRadius: 37 }}
      >
        <View
          layout={{ width: '100%', height: '100%', overflow: 'hidden' }}
          style={{ cornerRadius: 36, background: wonder.fgColor }}
        >
          <Image image={scenes[wonder.id]['wonder-button']} layout={fill} />
        </View>
      </Box>
      {tabs.map((name, i) => (
        <Box
          key={name}
          accessibilityLabel={labels[i]}
          accessibilitySelected={i === tab}
          onPress={() => select(i)}
          layout={{
            flex: vertical ? undefined : 1,
            height: 60,
            marginTop: vertical ? 0 : 12,
            ...center,
          }}
        >
          <Image
            image={art[`tab-${name}${i === tab ? '-active' : ''}`]}
            resizeMode="contain"
            layout={{ width: 32, height: 32 }}
            style={i === tab ? undefined : { tintColor: bg ? palette.black : 'white' }}
          />
        </Box>
      ))}
    </View>
  )
}

const revealTab = (view: ViewRef | null) => view?.setHidden(false)
const hideTab = (view: ViewRef | null) => view?.setHidden(true)

function Screen() {
  const p = useContext(Context)!
  const nav = useNavigation<StackNavigationProp<Routes>>()
  const route = useRoute()
  const [replacement, setReplacement] = useState<Page | null>(null)
  const page = replacement ?? (route.name as Page),
    id = (route.params as { id?: string } | undefined)?.id
  useEffect(() => {
    if (page !== 'home' || !p.introComplete) return
    const handle = (raw: string) => {
      try {
        const url = new URL(raw)
        if (url.protocol === 'wonderous:' && url.pathname === '/home/collection') nav.navigate('collection')
      } catch {
        /* Ignore malformed external links. */
      }
    }
    media.onLink = handle
    const pending = media.takePendingLink()
    if (pending) handle(pending)
    return () => {
      media.onLink = undefined
    }
  }, [page, nav, p.introComplete])
  const [tab, selectTab] = useState(0)
  const [visited, setVisited] = useState([0])
  const open = (name: Page, value?: string) => {
    const params = value ? { id: value } : undefined
    if (page === 'found' && name === 'collection') setReplacement(name)
    else nav.push(name, params)
  }
  const back = () => nav.goBack()
  const discover = (value: string) => {
    p.mark(value, 1)
    open('found', value)
  }
  const common = { ...p, open, back, discover }
  let content
  switch (page) {
    case 'home':
      content = p.introComplete ? <Home {...common} /> : <Intro locale={p.locale} finish={p.finishIntro} />
      break
    case 'menu':
      content = (
        <Menu
          {...common}
          select={(i) => {
            p.select(i)
            back()
          }}
        />
      )
      break
    case 'about':
      content = <About {...common} />
      break
    case 'timeline':
      content = <Timeline {...common} />
      break
    case 'details': {
      const screens = [
        <Editorial {...common} active={tab === 0} />,
        <Gallery {...common} />,
        <Museum {...common} page="artifacts" />,
        <Events {...common} openTimeline={() => open('timeline')} />,
      ]
      content = (
        <>
          {visited.map((i) => (
            <View
              key={i}
              ref={i === tab ? revealTab : hideTab}
              layout={fill}
              isUserInteractionEnabled={i === tab}
            >
              <VisibleTab.Provider value={i === tab}>{screens[i]}</VisibleTab.Provider>
            </View>
          ))}
          <TabBar
            wonder={p.wonder}
            tab={tab}
            select={(i) => {
              if (!visited.includes(i)) setVisited([...visited, i])
              selectTab(i)
            }}
            home={back}
          />
        </>
      )
      break
    }
    default:
      content = <Museum {...common} page={page} artifactId={id} />
  }
  return (
    <View layout={{ flex: 1, overflow: 'hidden' }} style={{ background: palette.black }}>
      {content}
    </View>
  )
}

export function App() {
  const preferences = usePreferences()
  return (
    <Context.Provider value={preferences}>
      <AccessibilityLocale.Provider value={preferences.locale}>
        <NavigationContainer>
          <Stack.Navigator initialRouteName="home" screenOptions={{ headerShown: false }}>
            {pages.map((page) => (
              <Stack.Screen
                name={page}
                key={page}
                component={Screen}
                options={page === 'details' ? { sharedElementId: preferences.wonder.id } : undefined}
              />
            ))}
          </Stack.Navigator>
        </NavigationContainer>
      </AccessibilityLocale.Provider>
    </Context.Provider>
  )
}
