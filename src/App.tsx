import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'

type LevelId = 'magic-memory' | 'diamond-words'

type AppScreen =
  | 'experience-gate'
  | 'campaign-start'
  | 'intro-arrival'
  | 'intro-angry'
  | 'intro-prison'
  | 'intro-call'
  | 'intro-tavern'
  | 'intro-cat'
  | 'level-menu'
  | 'memory-dialog'
  | 'memory-game'
  | 'hangman-dialog'
  | 'hangman-game'
  | 'reward'

type WordEntry = {
  hint: string
  lang: 'PT' | 'EN'
  msg: string
  w: string
}

type CampaignProgress = {
  completedLevels: LevelId[]
  rewardUnlocked: boolean
  unlockedLevels: LevelId[]
}

type ToastState = {
  text: string
  title: string
  visible: boolean
}

type ModalState = {
  callback: (() => void) | null
  icon: string
  open: boolean
  text: string
  title: string
  word: string
}

type MemoryCard = {
  emoji: string
  id: string
  matched: boolean
  pairId: string
  revealed: boolean
}

type IntroSpeaker = 'lara' | 'natan'

type IntroDialogueLine = {
  speaker: IntroSpeaker
  text: string
}

const STORAGE_KEY = 'loveyou-campaign-progress'
const DEV_MODE = true
const MAX_HANGMAN_LIVES = 5
const MAX_WORD_ERRORS = 6
const START_SCREEN_AUDIO = '/assets/sounds/start_screen_music.mp3'
const INTRO_AUDIO = '/assets/sounds/intro.mp3'
const GATA_MAGA_AUDIO = '/assets/sounds/gata_maga.mp3'
const NATAN_PRISON_LINES = [
  'Calma, Natan. Pensa. Você tem um celular, uma namorada furiosa e exatamente zero planos bons.',
  'É... vou ligar pra Lara.',
  'Não, não, não... isso não pode estar acontecendo!',
  'Eu só aceitei experimentar uma gotinha da poção de Tula! Como é que eu fui parar na masmorra do castelo de Gizelle?',
  'Lara vai me matar... quer dizer, se essa masmorra não me matar antes.',
  'Aaaaaaah... vou ligar! Já estou ligando!',
]

const INTRO_CALL_LINES: IntroDialogueLine[] = [
  { speaker: 'lara', text: 'Eu vou te dar exatamente cinco segundos para explicar por que eu estou sozinha em Santana do Riacho parecendo uma idiota.' },
  { speaker: 'natan', text: 'Amor, antes de qualquer coisa... eu preciso que você respire.' },
  { speaker: 'lara', text: 'Respirar? Você marcou comigo, não apareceu, não avisou, e agora quer que eu respire?' },
  { speaker: 'natan', text: 'Eu sei, eu sei! Mas aconteceu uma coisa tecnicamente impossível, misticamente absurda e totalmente fora do meu controle.' },
  { speaker: 'lara', text: 'Isso está com cara de desculpa ruim.' },
  { speaker: 'natan', text: 'Eu fui atingido por uma poção de Tula.' },
  { speaker: 'lara', text: 'Uma poção de quê?' },
  { speaker: 'natan', text: 'Tula. Da velha Patrícia.' },
  { speaker: 'lara', text: 'Patrícia?' },
  { speaker: 'natan', text: 'A bruxa antiga da Serra do Cipó.' },
  { speaker: 'lara', text: 'Natan... por que você estava perto de uma bruxa antiga da Serra do Cipó?' },
  { speaker: 'natan', text: 'Essa parte eu explico depois. O resumo é: ela jogou a poção em mim, abriu uma luz estranha no chão, e agora eu estou preso na masmorra do castelo de Gizelle.' },
  { speaker: 'lara', text: 'Você está me dizendo que não apareceu porque foi sequestrado por magia?' },
  { speaker: 'natan', text: 'Tecnicamente, teletransportado. Preso. Teletransportado e preso. Mas vivo. Isso é importante.' },
  { speaker: 'lara', text: 'Você tem noção do quanto eu estou com raiva agora?' },
  { speaker: 'natan', text: 'Tenho. E, sinceramente, essa é uma das coisas que mais me assusta nesse momento.' },
  { speaker: 'lara', text: 'Ótimo. Então fala logo o que eu preciso fazer.' },
  { speaker: 'natan', text: "Em Santana do Riacho existe uma taverna chamada Damboludo's. Vou ligar para ele. Pegue o mapa com Emy, a gata maga, e ela vai saber o que fazer!" },
  { speaker: 'lara', text: "Damboludo's?" },
  { speaker: 'natan', text: 'Sim. Não pergunta o nome agora. Vai até lá e procura por Emy, a Gata Maga.' },
  { speaker: 'lara', text: 'Uma gata... maga?' },
  { speaker: 'natan', text: 'Ela sabe sobre a poção de Tula, sobre a Patrícia e talvez saiba como abrir o caminho até o castelo de Gizelle.' },
  { speaker: 'lara', text: 'Se isso for brincadeira, amor, eu mesma vou te trancar de novo quando te encontrar.' },
  { speaker: 'natan', text: 'Justo. Totalmente justo.' },
  { speaker: 'lara', text: "Estou indo para esse tal Damboludo's. Mas, quando eu te encontrar, a primeira missão vai ser você me explicar tudo." },
  { speaker: 'natan', text: 'Combinado.' },
  { speaker: 'natan', text: 'E, mozão?' },
  { speaker: 'lara', text: 'O quê?' },
  { speaker: 'natan', text: 'Obrigado por vir me salvar.' },
  { speaker: 'lara', text: 'Não agradece ainda. Eu ainda estou com muita raiva.' },
]

const INTRO_LINES = [
  'Depois de uma longa viagem até Santana do Riacho, Lara finalmente chegou ao ponto marcado.',
  'Mas havia um problema.',
  'Natan não estava lá.',
]

const TAVERN_LINES = [
  "Lara chegou até Damboludo's e foi recebida com muita rapidez por Emy, a gata maga.",
  'Que logo foi lhe instruindo e entregando o grimório com tudo que ela precisaria.',
]

const CAT_LINES = [
  'Miaaaaaaaaaau, não tenho tempo pra perder, vá logo com o grimório, resolva os desafios.',
  'Resgate logo o garoto!',
]

const initialProgress: CampaignProgress = {
  completedLevels: [],
  rewardUnlocked: false,
  unlockedLevels: ['magic-memory'],
}

const levelCards = [
  {
    description: 'Encontre os pares escondidos e resista a magia que embaralha as cartas.',
    id: 'magic-memory' as const,
    title: 'Cartas Magicas do Diamante',
  },
  {
    description: 'Descubra palavras especiais e revele mensagens sobre essa historia.',
    id: 'diamond-words' as const,
    title: 'Palavras do Diamante',
  },
]

const memorySymbols = [
  '💎',
  '💖',
  '🎵',
  '📸',
  '🌹',
  '✨',
  '🌙',
  '☀️',
  '🫶',
  '🏡',
  '💌',
  '🔐',
  '🌊',
  '🤍',
  '🕊️',
  '⭐',
  '🎁',
  '🧭',
  '🪄',
  '∞',
]

const words: WordEntry[] = [
  { w: 'DIAMANTE', lang: 'PT', hint: 'Algo precioso, forte e raro.', msg: 'Diamante representa aquilo que tem valor verdadeiro. Uma historia bonita tambem e assim: rara, resistente e preciosa.' },
  { w: 'ABRACO', lang: 'PT', hint: 'Um gesto simples que pode mudar tudo.', msg: 'Abraco e quando o carinho encontra um jeito silencioso de dizer: estou aqui.' },
  { w: 'SAUDADE', lang: 'PT', hint: 'Uma palavra muito brasileira.', msg: 'Saudade e a prova de que algumas presencas continuam perto, mesmo quando estao longe.' },
  { w: 'SORRISO', lang: 'PT', hint: 'Ele ilumina sem precisar de esforco.', msg: 'Sorriso e uma pequena luz. Em algumas pessoas, ele muda o dia inteiro.' },
  { w: 'MEMORIA', lang: 'PT', hint: 'Aquilo que o coracao guarda.', msg: 'Memoria e o lugar onde os momentos especiais continuam vivos.' },
  { w: 'GALERIA', lang: 'PT', hint: 'Lugar onde imagens contam historias.', msg: 'Galeria e mais do que fotos juntas. E um jeito de ver que cada imagem guardou um pedaco do caminho.' },
  { w: 'CUIDADO', lang: 'PT', hint: 'Amor demonstrado em atitudes.', msg: 'Cuidado e amor quando ele deixa de ser so palavra e vira gesto.' },
  { w: 'PROMESSA', lang: 'PT', hint: 'Algo dito olhando para o futuro.', msg: 'Promessa e quando o coracao aponta para frente e diz: eu ainda quero estar aqui.' },
  { w: 'CAMINHO', lang: 'PT', hint: 'E feito passo por passo.', msg: 'Caminho lembra que historias bonitas nao aparecem prontas. Elas sao construidas aos poucos.' },
  { w: 'CUMPLICIDADE', lang: 'PT', hint: 'Quando duas pessoas se entendem de um jeito proprio.', msg: 'Cumplicidade e quando um olhar ja sabe muito antes das palavras explicarem.' },
  { w: 'FOREVER', lang: 'EN', hint: 'A word about time that does not want to end.', msg: 'Forever is not only about time. It is about the desire to keep choosing the same person again and again.' },
  { w: 'TOGETHER', lang: 'EN', hint: 'Not alone.', msg: 'Together means the world feels softer because someone special is walking beside you.' },
  { w: 'GALLERY', lang: 'EN', hint: 'A place for images and memories.', msg: 'Gallery is where pictures become a path, and every photo says: this mattered.' },
  { w: 'TREASURE', lang: 'EN', hint: 'Something valuable and protected.', msg: 'Treasure is not always gold. Sometimes it is a person, a memory, a smile, or a shared moment.' },
  { w: 'SPARKLE', lang: 'EN', hint: 'A little shine that catches the eye.', msg: 'Sparkle is that small shine that makes something ordinary feel magical.' },
  { w: 'JOURNEY', lang: 'EN', hint: 'A path with meaning.', msg: 'Journey is the story between where everything began and everything still waiting to happen.' },
  { w: 'HEART', lang: 'EN', hint: 'The symbol of feeling.', msg: 'Heart is where affection becomes home.' },
  { w: 'MEMORIES', lang: 'EN', hint: 'Moments kept inside.', msg: 'Memories are tiny treasures the heart refuses to lose.' },
  { w: 'SUNSET', lang: 'EN', hint: 'A beautiful end of day.', msg: 'Sunset reminds us that even endings can be beautiful when shared with someone special.' },
  { w: 'HOME', lang: 'EN', hint: 'Not always a place.', msg: 'Home can be a person. Someone whose presence makes the world feel safer.' },
]

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

function shuffleArray<T>(items: T[]) {
  const next = [...items]
  for (let index = next.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[next[index], next[randomIndex]] = [next[randomIndex], next[index]]
  }
  return next
}

function normalizeLetter(letter: string) {
  return letter.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
}

function createMemoryDeck() {
  return shuffleArray(
    memorySymbols.flatMap((emoji, index) => [
      {
        emoji,
        id: `${index}-a`,
        matched: false,
        pairId: `pair-${index}`,
        revealed: false,
      },
      {
        emoji,
        id: `${index}-b`,
        matched: false,
        pairId: `pair-${index}`,
        revealed: false,
      },
    ]),
  )
}

function readStoredProgress() {
  if (typeof window === 'undefined') {
    return initialProgress
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return initialProgress
    }

    const parsed = JSON.parse(raw) as CampaignProgress
    return {
      completedLevels: parsed.completedLevels ?? [],
      rewardUnlocked: parsed.rewardUnlocked ?? false,
      unlockedLevels: parsed.unlockedLevels ?? ['magic-memory'],
    }
  } catch {
    return initialProgress
  }
}

function findNextUnsolvedWordIndex(startIndex: number, solvedWordIndexes: number[]) {
  for (let offset = 1; offset <= words.length; offset += 1) {
    const nextIndex = (startIndex + offset) % words.length
    if (!solvedWordIndexes.includes(nextIndex)) {
      return nextIndex
    }
  }

  return startIndex
}

function App() {
  const [screen, setScreen] = useState<AppScreen>('experience-gate')
  const [progress, setProgress] = useState<CampaignProgress>(() => readStoredProgress())
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false,
  )
  const [allowMobileMemoryMode, setAllowMobileMemoryMode] = useState(false)
  const [soundEnabled, setSoundEnabled] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [activeAudioSrc, setActiveAudioSrc] = useState<string | null>(null)
  const [introText, setIntroText] = useState('')
  const [introSegmentIndex, setIntroSegmentIndex] = useState(0)
  const [introCanContinue, setIntroCanContinue] = useState(false)
  const [prisonLineIndex, setPrisonLineIndex] = useState(0)
  const [callLineIndex, setCallLineIndex] = useState(0)
  const [tavernText, setTavernText] = useState('')
  const [tavernSegmentIndex, setTavernSegmentIndex] = useState(0)
  const [tavernCanContinue, setTavernCanContinue] = useState(false)
  const [catLineIndex, setCatLineIndex] = useState(0)

  const [current, setCurrent] = useState(0)
  const [score, setScore] = useState(0)
  const [guessed, setGuessed] = useState<string[]>([])
  const [lives, setLives] = useState(MAX_HANGMAN_LIVES)
  const [solvedWordIndexes, setSolvedWordIndexes] = useState<number[]>([])
  const [wrong, setWrong] = useState(0)
  const [solved, setSolved] = useState(false)

  const [toastState, setToastState] = useState<ToastState>({ title: '', text: '', visible: false })
  const [modalState, setModalState] = useState<ModalState>({
    callback: null,
    icon: '💎',
    open: false,
    text: '',
    title: '',
    word: '',
  })
  const [sparkles, setSparkles] = useState<Array<{ id: number; x: number; y: number }>>([])

  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>(() => createMemoryDeck())
  const [memorySelections, setMemorySelections] = useState<string[]>([])
  const [memoryPairsFound, setMemoryPairsFound] = useState(0)
  const [memoryCurseCounter, setMemoryCurseCounter] = useState(0)
  const [memoryTurns, setMemoryTurns] = useState(0)
  const [memoryBusy, setMemoryBusy] = useState(false)
  const [curseActive, setCurseActive] = useState(false)

  const timeoutRef = useRef<number | null>(null)
  const sparkIdRef = useRef(0)
  const introAudioRef = useRef<HTMLAudioElement | null>(null)
  const startSceneRef = useRef<HTMLDivElement | null>(null)
  const introSceneRef = useRef<HTMLDivElement | null>(null)
  const introAngrySceneRef = useRef<HTMLDivElement | null>(null)
  const introPrisonSceneRef = useRef<HTMLDivElement | null>(null)
  const introCallSceneRef = useRef<HTMLDivElement | null>(null)
  const introTavernSceneRef = useRef<HTMLDivElement | null>(null)
  const introCatSceneRef = useRef<HTMLDivElement | null>(null)

  const startDecorations = useMemo(
    () => [
      { className: 'butterfly', left: '8%', top: '14%', size: 'lg' },
      { className: 'heart', left: '86%', top: '17%', size: 'sm' },
      { className: 'sparkle', left: '28%', top: '11%', size: 'sm' },
      { className: 'butterfly', left: '77%', top: '29%', size: 'sm' },
      { className: 'heart', left: '18%', top: '72%', size: 'sm' },
      { className: 'sparkle', left: '62%', top: '23%', size: 'lg' },
      { className: 'butterfly', left: '72%', top: '58%', size: 'lg' },
      { className: 'sparkle', left: '46%', top: '68%', size: 'sm' },
      { className: 'heart', left: '91%', top: '60%', size: 'sm' },
      { className: 'sparkle', left: '14%', top: '41%', size: 'sm' },
      { className: 'butterfly', left: '58%', top: '15%', size: 'sm' },
    ],
    [],
  )

  const currentWord = words[current]
  const currentPrisonLine = NATAN_PRISON_LINES[prisonLineIndex]
  const currentCallLine = INTRO_CALL_LINES[callLineIndex]
  const currentCatLine = CAT_LINES[catLineIndex]
  const maskedLetters = useMemo(
    () =>
      currentWord.w.split('').map((character) =>
        character === ' ' ? ' ' : guessed.includes(normalizeLetter(character)) ? character : '?',
      ),
    [currentWord, guessed],
  )

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  }, [progress])

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }

      if (introAudioRef.current) {
        introAudioRef.current.pause()
        introAudioRef.current.currentTime = 0
      }
    }
  }, [])

  useEffect(() => {
    const syncViewportMode = () => {
      setIsCompactViewport(window.innerWidth <= 900)
    }

    syncViewportMode()
    window.addEventListener('resize', syncViewportMode)
    return () => window.removeEventListener('resize', syncViewportMode)
  }, [])

  useEffect(() => {
    if (screen !== 'campaign-start' || !startSceneRef.current) {
      return
    }

    const scene = startSceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.start-screen__logo, .start-screen__subtitle, .start-screen__cta, .start-screen__hint',
        { autoAlpha: 0, y: 26 },
        {
          autoAlpha: 1,
          duration: 1.1,
          ease: 'power3.out',
          stagger: 0.12,
          y: 0,
        },
      )

      gsap.to('.start-screen__bg', {
        backgroundPosition: '50% 46%',
        duration: 10,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })

      gsap.utils.toArray<HTMLElement>('.floating-deco').forEach((item, index) => {
        gsap.to(item, {
          duration: 3 + (index % 4),
          ease: 'sine.inOut',
          repeat: -1,
          rotation: index % 2 === 0 ? 8 : -8,
          x: index % 2 === 0 ? 16 : -16,
          y: index % 3 === 0 ? -28 : 22,
          yoyo: true,
        })
      })

      gsap.to('.start-screen__cta', {
        boxShadow: '0 0 28px rgba(255, 219, 133, 0.72)',
        duration: 1.8,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      })
    }, scene)

    return () => ctx.revert()
  }, [screen])

  useEffect(() => {
    if (screen !== 'intro-arrival' || !introSceneRef.current) {
      return
    }

    setIntroText('')
    setIntroSegmentIndex(0)
    setIntroCanContinue(false)

    const scene = introSceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro-scene__car',
        { x: '112vw', rotate: 0, y: 0 },
        {
          duration: 26,
          ease: 'power1.inOut',
          repeat: 0,
          x: '-58vw',
        },
      )

      gsap.to('.intro-scene__road', {
        backgroundPosition: '-140px 0',
        duration: 2.2,
        ease: 'linear',
        repeat: -1,
      })

      gsap.to('.intro-scene__car', {
        duration: 0.44,
        ease: 'sine.inOut',
        repeat: -1,
        y: -6,
        yoyo: true,
      })
    }, scene)

    let cancelled = false
    const timers: number[] = []
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const timeout = window.setTimeout(() => resolve(), ms)
        timers.push(timeout)
      })

    const runTypewriter = async () => {
      for (let index = 0; index < INTRO_LINES.length; index += 1) {
        const line = INTRO_LINES[index]
        setIntroSegmentIndex(index)
        setIntroText('')

        for (let charIndex = 0; charIndex <= line.length; charIndex += 1) {
          if (cancelled) {
            return
          }
          setIntroText(line.slice(0, charIndex))
          await wait(64)
        }

        if (cancelled) {
          return
        }

        await wait(index === INTRO_LINES.length - 1 ? 5800 : 4200)

        if (index === INTRO_LINES.length - 1) {
          setIntroCanContinue(true)
          return
        }

        for (let charIndex = line.length; charIndex >= 0; charIndex -= 1) {
          if (cancelled) {
            return
          }
          setIntroText(line.slice(0, charIndex))
          await wait(28)
        }

        await wait(500)
      }
    }

    void runTypewriter()

    return () => {
      cancelled = true
      timers.forEach((timeout) => window.clearTimeout(timeout))
      ctx.revert()
    }
  }, [screen])

  useEffect(() => {
    if (screen !== 'intro-angry' || !introAngrySceneRef.current) {
      return
    }

    const scene = introAngrySceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro-angry__backdrop',
        { scale: 1.06 },
        { duration: 1.8, ease: 'power2.out', scale: 1 },
      )

      gsap.fromTo(
        '.intro-angry__lara',
        { opacity: 0, x: -90, y: 24 },
        { duration: 1.1, ease: 'power3.out', opacity: 1, x: 0, y: 0 },
      )

      gsap.fromTo(
        '.intro-angry__dialog',
        { opacity: 0, x: 90, y: 18 },
        { delay: 0.22, duration: 1.02, ease: 'power3.out', opacity: 1, x: 0, y: 0 },
      )

      gsap.to('.intro-angry__lara', {
        duration: 1.8,
        ease: 'sine.inOut',
        repeat: -1,
        y: -8,
        yoyo: true,
      })
    }, scene)

    return () => ctx.revert()
  }, [screen])

  useEffect(() => {
    if (screen !== 'intro-prison' || !introPrisonSceneRef.current) {
      return
    }

    const scene = introPrisonSceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro-prison__image',
        { scale: 1.08 },
        { duration: 1.6, ease: 'power2.out', scale: 1 },
      )

      gsap.fromTo(
        '.intro-prison__dialog',
        { opacity: 0, y: 22 },
        { duration: 0.9, ease: 'power3.out', opacity: 1, y: 0 },
      )

      gsap.to('.intro-prison__image', {
        duration: 2.6,
        ease: 'sine.inOut',
        repeat: -1,
        scale: 1.02,
        yoyo: true,
      })
    }, scene)

    return () => ctx.revert()
  }, [screen, prisonLineIndex])

  useEffect(() => {
    if (screen !== 'intro-call' || !introCallSceneRef.current) {
      return
    }

    const scene = introCallSceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro-call__backdrop',
        { scale: 1.08 },
        { duration: 1.4, ease: 'power2.out', scale: 1 },
      )

      gsap.fromTo(
        '.intro-call__dialog',
        { opacity: 0, y: 20 },
        { duration: 0.7, ease: 'power3.out', opacity: 1, y: 0 },
      )

      gsap.to('.intro-call__character--lara', {
        duration: 1.9,
        ease: 'sine.inOut',
        repeat: -1,
        y: -8,
        yoyo: true,
      })

      gsap.to('.intro-call__character--natan', {
        duration: 2.1,
        ease: 'sine.inOut',
        repeat: -1,
        y: -10,
        yoyo: true,
      })
    }, scene)

    return () => ctx.revert()
  }, [screen, callLineIndex])

  useEffect(() => {
    if (screen !== 'intro-tavern' || !introTavernSceneRef.current) {
      return
    }

    setTavernText('')
    setTavernSegmentIndex(0)
    setTavernCanContinue(false)

    const scene = introTavernSceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro-tavern__backdrop',
        { scale: 1.06 },
        { duration: 1.8, ease: 'power2.out', scale: 1 },
      )

      gsap.fromTo(
        '.intro-tavern__text-card',
        { opacity: 0, y: 20 },
        { duration: 0.9, ease: 'power3.out', opacity: 1, y: 0 },
      )
    }, scene)

    let cancelled = false
    const timers: number[] = []
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const timeout = window.setTimeout(() => resolve(), ms)
        timers.push(timeout)
      })

    const runTypewriter = async () => {
      for (let index = 0; index < TAVERN_LINES.length; index += 1) {
        const line = TAVERN_LINES[index]
        setTavernSegmentIndex(index)
        setTavernText('')

        for (let charIndex = 0; charIndex <= line.length; charIndex += 1) {
          if (cancelled) {
            return
          }
          setTavernText(line.slice(0, charIndex))
          await wait(52)
        }

        if (cancelled) {
          return
        }

        await wait(index === TAVERN_LINES.length - 1 ? 4200 : 3000)

        if (index === TAVERN_LINES.length - 1) {
          setTavernCanContinue(true)
          return
        }

        for (let charIndex = line.length; charIndex >= 0; charIndex -= 1) {
          if (cancelled) {
            return
          }
          setTavernText(line.slice(0, charIndex))
          await wait(22)
        }

        await wait(420)
      }
    }

    void runTypewriter()

    return () => {
      cancelled = true
      timers.forEach((timeout) => window.clearTimeout(timeout))
      ctx.revert()
    }
  }, [screen])

  useEffect(() => {
    if (screen !== 'intro-cat' || !introCatSceneRef.current) {
      return
    }

    const scene = introCatSceneRef.current
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.intro-cat__image',
        { scale: 1.05 },
        { duration: 1.4, ease: 'power2.out', scale: 1 },
      )

      gsap.fromTo(
        '.intro-cat__dialog',
        { opacity: 0, y: 20 },
        { duration: 0.8, ease: 'power3.out', opacity: 1, y: 0 },
      )
    }, scene)

    return () => ctx.revert()
  }, [screen, catLineIndex])

  const showToast = useCallback((title: string, text: string) => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
    }

    setToastState({ title, text, visible: true })
    timeoutRef.current = window.setTimeout(() => {
      setToastState((previous) => ({ ...previous, visible: false }))
    }, 2600)
  }, [])

  useEffect(() => {
    if (!soundEnabled || isMuted || !activeAudioSrc) {
      if (introAudioRef.current) {
        introAudioRef.current.pause()
      }
      return
    }

    if (!introAudioRef.current) {
      introAudioRef.current = new Audio(activeAudioSrc)
      introAudioRef.current.loop = true
      introAudioRef.current.volume = 0.52
    }

    if (introAudioRef.current.src !== new URL(activeAudioSrc, window.location.origin).href) {
      introAudioRef.current.pause()
      introAudioRef.current = new Audio(activeAudioSrc)
      introAudioRef.current.loop = true
      introAudioRef.current.volume = 0.52
    }

    void introAudioRef.current.play().catch(() => {
      showToast('Som indisponivel', 'O navegador bloqueou a trilha desta vez.')
    })
  }, [activeAudioSrc, isMuted, soundEnabled, showToast])

  const stopIntroMusic = useCallback(() => {
    if (introAudioRef.current) {
      introAudioRef.current.pause()
    }
  }, [])

  const emitSparkles = useCallback(() => {
    const nextSparkles = Array.from({ length: 34 }, () => ({
      id: sparkIdRef.current++,
      x: Math.random() * 520 - 260,
      y: Math.random() * 420 - 210,
    }))
    setSparkles(nextSparkles)
    window.setTimeout(() => setSparkles([]), 950)
  }, [])

  const openWordModal = useCallback(
    (icon: string, title: string, word: string, text: string, callback: () => void) => {
      setModalState({
        callback,
        icon,
        open: true,
        text,
        title,
        word,
      })
    },
    [],
  )

  const unlockLevel = useCallback((levelId: LevelId) => {
    setProgress((previous) => {
      const completedLevels = previous.completedLevels.includes(levelId)
        ? previous.completedLevels
        : [...previous.completedLevels, levelId]

      const unlockedLevels =
        levelId === 'magic-memory'
          ? (Array.from(
              new Set<LevelId>([...previous.unlockedLevels, 'magic-memory', 'diamond-words']),
            ) as LevelId[])
          : previous.unlockedLevels

      const rewardUnlocked =
        completedLevels.includes('magic-memory') &&
        completedLevels.includes('diamond-words')

      return {
        completedLevels,
        rewardUnlocked,
        unlockedLevels,
      }
    })
  }, [])

  const resetProgress = useCallback(() => {
    setProgress(initialProgress)
    setScreen('level-menu')
  }, [])

  const openStartScreenWithSound = useCallback(async () => {
    setSoundEnabled(true)
    setIsMuted(false)
    setActiveAudioSrc(START_SCREEN_AUDIO)
    setScreen('campaign-start')
  }, [])

  const openStartScreenWithoutSound = useCallback(() => {
    stopIntroMusic()
    setSoundEnabled(true)
    setIsMuted(true)
    setActiveAudioSrc(START_SCREEN_AUDIO)
    setScreen('campaign-start')
  }, [stopIntroMusic])

  const openIntroArrival = useCallback(() => {
    setActiveAudioSrc(INTRO_AUDIO)
    setScreen('intro-arrival')
  }, [])

  const openIntroAngry = useCallback(() => {
    setScreen('intro-angry')
  }, [])

  const openIntroPrison = useCallback(() => {
    setPrisonLineIndex(0)
    setScreen('intro-prison')
  }, [])

  const openIntroCall = useCallback(() => {
    setCallLineIndex(0)
    setScreen('intro-call')
  }, [])

  const openIntroTavern = useCallback(() => {
    setActiveAudioSrc(GATA_MAGA_AUDIO)
    setScreen('intro-tavern')
  }, [])

  const openIntroCat = useCallback(() => {
    setCatLineIndex(0)
    setScreen('intro-cat')
  }, [])

  const openCampaignMenu = useCallback(() => {
    setActiveAudioSrc(null)
    setScreen('level-menu')
  }, [])

  const advancePrisonLine = useCallback(() => {
    if (prisonLineIndex >= NATAN_PRISON_LINES.length - 1) {
      openIntroCall()
      return
    }

    setPrisonLineIndex((previous) => Math.min(previous + 1, NATAN_PRISON_LINES.length - 1))
  }, [openIntroCall, prisonLineIndex])

  const advanceCallLine = useCallback(() => {
    if (callLineIndex >= INTRO_CALL_LINES.length - 1) {
      openIntroTavern()
      return
    }

    setCallLineIndex((previous) => Math.min(previous + 1, INTRO_CALL_LINES.length - 1))
  }, [callLineIndex, openIntroTavern])

  const advanceCatLine = useCallback(() => {
    if (catLineIndex >= CAT_LINES.length - 1) {
      openCampaignMenu()
      return
    }

    setCatLineIndex((previous) => Math.min(previous + 1, CAT_LINES.length - 1))
  }, [catLineIndex, openCampaignMenu])

  const toggleMute = useCallback(async () => {
    if (!soundEnabled) {
      setSoundEnabled(true)
    }

    if (isMuted) {
      setIsMuted(false)
      return
    }

    setIsMuted(true)
    stopIntroMusic()
  }, [isMuted, soundEnabled, stopIntroMusic])

  const resetMemoryGame = useCallback(() => {
    setMemoryCards(createMemoryDeck())
    setMemorySelections([])
    setMemoryPairsFound(0)
    setMemoryCurseCounter(0)
    setMemoryTurns(0)
    setMemoryBusy(false)
    setCurseActive(false)
    setAllowMobileMemoryMode(false)
  }, [])

  const prepareWord = useCallback((wordIndex: number) => {
    setCurrent(wordIndex)
    setGuessed([])
    setWrong(0)
    setSolved(false)
    setScreen('hangman-game')
  }, [])

  const startHangmanGame = useCallback(() => {
    setCurrent(0)
    setScore(0)
    setGuessed([])
    setLives(MAX_HANGMAN_LIVES)
    setSolvedWordIndexes([])
    setWrong(0)
    setSolved(false)
    setScreen('hangman-game')
  }, [])

  const finishMemoryLevel = useCallback(() => {
    unlockLevel('magic-memory')
    openWordModal(
      '💎',
      'Missao concluida',
      'Cartas Magicas do Diamante',
      'As Cartas Magicas do Diamante foram restauradas. Uma nova missao foi desbloqueada.',
      () => setScreen('level-menu'),
    )
  }, [openWordModal, unlockLevel])

  const activateCurse = useCallback(() => {
    setCurseActive(true)
    setMemoryBusy(true)
    showToast(
      'OPS!',
      'A Maldicao do Diamante foi ativada. As cartas escondidas trocaram de lugar.',
    )

    window.setTimeout(() => {
      setMemoryCards((previous) => {
        const next = [...previous]
        const unmatchedIndexes = next
          .map((card, index) => (!card.matched ? index : -1))
          .filter((index) => index >= 0)
        const unmatchedCards = shuffleArray(unmatchedIndexes.map((index) => next[index]))

        unmatchedIndexes.forEach((index, position) => {
          next[index] = {
            ...unmatchedCards[position],
            revealed: false,
          }
        })

        return next
      })
      setMemorySelections([])
      setMemoryCurseCounter(0)
      setCurseActive(false)
      setMemoryBusy(false)
    }, 1400)
  }, [showToast])

  const handleMemoryCardClick = useCallback(
    (cardId: string) => {
      if (memoryBusy) {
        return
      }

      const clickedCard = memoryCards.find((card) => card.id === cardId)
      if (!clickedCard || clickedCard.matched || clickedCard.revealed) {
        return
      }

      const nextSelections = [...memorySelections, cardId]
      setMemorySelections(nextSelections)
      setMemoryCards((previous) =>
        previous.map((card) => (card.id === cardId ? { ...card, revealed: true } : card)),
      )

      if (nextSelections.length < 2) {
        return
      }

      setMemoryBusy(true)
      setMemoryTurns((previous) => previous + 1)

      const [firstId, secondId] = nextSelections
      const firstCard = memoryCards.find((card) => card.id === firstId)
      const secondCard = memoryCards.find((card) => card.id === secondId) ?? clickedCard

      if (firstCard?.pairId === secondCard?.pairId) {
        window.setTimeout(() => {
          const nextPairsFound = memoryPairsFound + 1
          const nextCurseCounter = memoryCurseCounter + 1
          const shouldFinishLevel = nextPairsFound >= memorySymbols.length
          const shouldTriggerCurse = nextCurseCounter >= 3 && !shouldFinishLevel

          setMemoryCards((previous) =>
            previous.map((card) =>
              card.id === firstId || card.id === secondId
                ? { ...card, matched: true, revealed: true }
                : card,
            ),
          )
          setMemorySelections([])
          setMemoryPairsFound((previous) => previous + 1)
          setMemoryCurseCounter(shouldTriggerCurse ? 0 : nextCurseCounter)

          if (shouldFinishLevel) {
            setMemoryBusy(false)
            finishMemoryLevel()
            return
          }

          if (shouldTriggerCurse) {
            window.setTimeout(() => activateCurse(), 80)
          } else {
            setMemoryBusy(false)
          }
        }, 500)
        return
      }

      window.setTimeout(() => {
        setMemoryCards((previous) =>
          previous.map((card) =>
            card.id === firstId || card.id === secondId
              ? { ...card, revealed: false }
              : card,
          ),
        )
        setMemorySelections([])
        setMemoryBusy(false)
      }, 800)
    },
    [
      activateCurse,
      finishMemoryLevel,
      memoryBusy,
      memoryCards,
      memoryCurseCounter,
      memoryPairsFound,
      memorySelections,
    ],
  )

  const winWord = useCallback(() => {
    const nextSolvedWordIndexes = solvedWordIndexes.includes(current)
      ? solvedWordIndexes
      : [...solvedWordIndexes, current]

    setSolved(true)
    setSolvedWordIndexes(nextSolvedWordIndexes)
    setScore(nextSolvedWordIndexes.length)
    emitSparkles()

    if (nextSolvedWordIndexes.length >= words.length) {
      openWordModal(
        '💎',
        'Nivel concluido',
        currentWord.w,
        `${currentWord.msg} Todas as palavras foram concluidas. O caminho para o proximo desafio esta aberto.`,
        () => {
          unlockLevel('diamond-words')
          setScreen('reward')
        },
      )
      return
    }

    openWordModal(
      '💎',
      'Palavra revelada',
      currentWord.w,
      currentWord.msg,
      () => prepareWord(findNextUnsolvedWordIndex(current, nextSolvedWordIndexes)),
    )
  }, [
    current,
    currentWord,
    emitSparkles,
    openWordModal,
    prepareWord,
    solvedWordIndexes,
    unlockLevel,
  ])

  const loseWord = useCallback(() => {
    const nextLives = lives - 1

    setSolved(true)
    setLives(nextLives)
    showToast('O cristal perdeu forca', 'Voce perdeu um coracao e seguira para outra palavra.')

    if (nextLives <= 0) {
      openWordModal(
        '💔',
        'Sem coracoes',
        currentWord.w,
        `A palavra era ${currentWord.w}. ${currentWord.msg} Seus coracoes acabaram e a fase precisara recomecar.`,
        () => setScreen('level-menu'),
      )
      return
    }

    openWordModal(
      '🌙',
      'Palavra revelada',
      currentWord.w,
      `A palavra era ${currentWord.w}. ${currentWord.msg} O contador de erros foi resetado para a proxima palavra.`,
      () => prepareWord(findNextUnsolvedWordIndex(current, solvedWordIndexes)),
    )
  }, [current, currentWord, lives, openWordModal, prepareWord, showToast, solvedWordIndexes])

  const guessLetter = useCallback(
    (letter: string) => {
      if (solved || guessed.includes(letter)) {
        return
      }

      const nextGuessed = [...guessed, letter]
      setGuessed(nextGuessed)

      if (currentWord.w.includes(letter)) {
        const distinctLetters = [...new Set(currentWord.w.replace(/ /g, '').split(''))]
        const allFound = distinctLetters.every((character) =>
          nextGuessed.includes(normalizeLetter(character)),
        )

        if (allFound) {
          winWord()
        }
        return
      }

      setWrong((previous) => {
        const nextWrong = previous + 1
        if (nextWrong >= MAX_WORD_ERRORS) {
          window.setTimeout(() => loseWord(), 0)
        }
        return nextWrong
      })
    },
    [currentWord, guessed, loseWord, solved, winWord],
  )

  useEffect(() => {
    if (screen !== 'hangman-game') {
      return
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const letter = event.key.toUpperCase()
      if (alphabet.includes(letter) && !guessed.includes(letter)) {
        guessLetter(letter)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [guessLetter, guessed, screen])

  const openLevel = (levelId: LevelId) => {
    if (!progress.unlockedLevels.includes(levelId)) {
      return
    }

    if (levelId === 'magic-memory') {
      resetMemoryGame()
      setScreen('memory-dialog')
      return
    }

    setScreen('hangman-dialog')
  }

  const hangmanProgressWidth = `${(score / words.length) * 100}%`
  const heartsDisplay = Array.from({ length: MAX_HANGMAN_LIVES }, (_, index) =>
    index < lives ? '❤️' : '🖤',
  ).join(' ')

  return (
    <>
      <div className={`toast ${toastState.visible ? 'show' : ''}`}>
        <h3>{toastState.title}</h3>
        <p>{toastState.text}</p>
      </div>

      <button
        aria-label={isMuted ? 'Ativar som' : 'Mutar som'}
        className={`global-sound-toggle ${isMuted ? 'is-muted' : ''}`}
        onClick={() => void toggleMute()}
        type="button"
      >
        <span className="global-sound-toggle__icon" aria-hidden="true">
          {isMuted ? '🔇' : '🔊'}
        </span>
      </button>

      <div className={`modal ${modalState.open ? 'show' : ''}`}>
        <div className="modal-card">
          <div className="big">{modalState.icon}</div>
          <h2>{modalState.title}</h2>
          <div className="word-title">{modalState.word}</div>
          <p>{modalState.text}</p>
          <div className="actions">
            <button
              className="btn"
              onClick={() => {
                setModalState((previous) => ({ ...previous, open: false }))
                modalState.callback?.()
              }}
              type="button"
            >
              Continuar
            </button>
          </div>
        </div>
      </div>

      {sparkles.map((spark) => (
        <span
          className="spark"
          key={spark.id}
          style={{
            left: `${window.innerWidth / 2}px`,
            top: `${window.innerHeight / 2}px`,
            ['--x' as string]: `${spark.x}px`,
            ['--y' as string]: `${spark.y}px`,
          }}
        />
      ))}

      {curseActive ? (
        <div className="curse-overlay">
          <div className="curse-overlay__card">
            <span className="eyebrow">Maldicao ativada</span>
            <h2>OPS!</h2>
            <p>A Maldicao do Diamante foi ativada. As cartas escondidas trocaram de lugar.</p>
          </div>
        </div>
      ) : null}

      <main className="app">
        <section className={`screen screen--experience ${screen === 'experience-gate' ? 'active' : ''}`}>
          <div className="panel experience-panel">
            <div className="experience-copy">
              <span className="eyebrow">Aviso de experiencia</span>
              <h1>Antes de entrar em LoveYou</h1>
              <p className="lead">
                Para ter a melhor experiencia, recomendamos habilitar o som. A tela inicial foi
                pensada como uma abertura de jogo, com trilha retro em loop e elementos animados.
              </p>
              <div className="experience-notes">
                <p>O som e opcional, mas ajuda a dar o clima da aventura.</p>
                <p>Se preferir, voce pode continuar sem audio.</p>
              </div>
              <div className="actions experience-actions">
                <button className="btn" onClick={() => void openStartScreenWithSound()} type="button">
                  Permitir som e continuar
                </button>
                <button className="btn secondary" onClick={openStartScreenWithoutSound} type="button">
                  Continuar sem som
                </button>
              </div>
            </div>
            <div className="experience-preview">
              <img
                alt="Preview da tela inicial LoveYou"
                src="/assets/imgs/screeen_start_somente_personagem_e_bg.png"
              />
            </div>
          </div>
        </section>

        <section className={`screen screen--start ${screen === 'campaign-start' ? 'active' : ''}`}>
          <div className="start-screen" ref={startSceneRef}>
            <div className="start-screen__bg" />
            <div className="start-screen__veil" />
            <div className="start-screen__glow start-screen__glow--left" />
            <div className="start-screen__glow start-screen__glow--right" />

            {startDecorations.map((item, index) => (
              <span
                aria-hidden="true"
                className={`floating-deco floating-deco--${item.className} floating-deco--${item.size}`}
                key={`${item.className}-${index}`}
                style={{ left: item.left, top: item.top }}
              />
            ))}

            <div className="start-screen__content">
              <span className="eyebrow start-screen__subtitle">
                {soundEnabled && !isMuted ? 'Som habilitado' : 'Modo silencioso'}
              </span>
              <div className="start-screen__logo-wrap" aria-hidden="false">
                <img
                  alt="LoveYou Lara Adventure"
                  className="start-screen__logo"
                  src="/assets/imgs/start_screen_title_subtitle_transparent.png"
                />
                <span aria-hidden="true" className="start-screen__logo-shine" />
              </div>
              <p className="start-screen__hint">
                Um coracao. Muitas escolhas. Um amor para lembrar.
              </p>
              <button
                aria-label="Comecar jornada"
                className="start-screen__cta"
                onClick={openIntroArrival}
                type="button"
              >
                <img alt="" src="/assets/imgs/btn_comecar.png" />
              </button>
            </div>
          </div>
        </section>

        <section className={`screen screen--intro ${screen === 'intro-arrival' ? 'active' : ''}`}>
          <div className="intro-scene" ref={introSceneRef}>
            <div className="intro-scene__sky" />
            <div className="intro-scene__backdrop" />
            <div className="intro-scene__road" />
            <div className="intro-scene__text-card">
              <span className="eyebrow">Capitulo 1</span>
              <p className="intro-scene__text">{introText}</p>
              <div className="intro-scene__dots">
                {INTRO_LINES.map((_, index) => (
                  <span
                    className={`intro-scene__dot ${index === introSegmentIndex ? 'is-active' : ''} ${index < introSegmentIndex ? 'is-done' : ''}`}
                    key={`intro-dot-${index}`}
                  />
                ))}
              </div>
            </div>
            <img
              alt="Lara chegando de carro"
              className="intro-scene__car"
              src="/assets/imgs/intro/lara_chegando_de_carro_alpha.png"
            />
            {introCanContinue ? (
              <button className="intro-scene__continue" onClick={openIntroAngry} type="button">
                Continuar
              </button>
            ) : null}
          </div>
        </section>

        <section className={`screen screen--intro ${screen === 'intro-angry' ? 'active' : ''}`}>
          <div className="intro-angry" ref={introAngrySceneRef}>
            <div className="intro-angry__backdrop" />
            <div className="intro-angry__veil" />
            <div className="intro-angry__content">
              <img
                alt="Lara indignada"
                className="intro-angry__lara"
                src="/assets/imgs/intro/lara_indignada_transparent_alpha.png"
              />
              <div className="intro-angry__dialog">
                <span className="eyebrow">Lara</span>
                <p>
                  Eu não acredito nisso, Natan! Você me fez vir até Santana do Riacho, marcou
                  horário, marcou lugar... e simplesmente sumiu?
                </p>
                <p>
                  Se isso for alguma gracinha sua, eu juro que você vai precisar de mais do que um
                  pedido de desculpas!
                </p>
                <div className="actions intro-angry__actions">
                  <button className="btn" onClick={openIntroPrison} type="button">
                    Continuar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={`screen screen--intro ${screen === 'intro-prison' ? 'active' : ''}`}>
          <div className="intro-prison" ref={introPrisonSceneRef}>
            <img
              alt="Natan preso na masmorra"
              className="intro-prison__image"
              src="/assets/imgs/intro/natan_masmorra_desesperado.png"
            />
            <div className="intro-prison__overlay" />
            <div className="intro-prison__dialog">
              <span className="eyebrow">Natan preso</span>
              <p>{currentPrisonLine}</p>
              <div className="intro-prison__footer">
                <span className="intro-scene__counter">
                  {prisonLineIndex + 1} / {NATAN_PRISON_LINES.length}
                </span>
                <button className="btn" onClick={advancePrisonLine} type="button">
                  {prisonLineIndex === NATAN_PRISON_LINES.length - 1 ? 'Atender ligacao' : 'Proximo'}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className={`screen screen--intro ${screen === 'intro-call' ? 'active' : ''}`}>
          <div className="intro-call" ref={introCallSceneRef}>
            <div className="intro-call__backdrop" />
            <div className="intro-call__veil" />
            <div className="intro-call__content">
              <div
                className={`intro-call__character intro-call__character--lara ${
                  currentCallLine.speaker === 'lara' ? 'is-active' : 'is-muted'
                }`}
              >
                <img
                  alt="Lara no telefone"
                  src="/assets/imgs/intro/lara_brava_telefone_alpha.png"
                />
              </div>

              <div
                className={`intro-call__character intro-call__character--natan ${
                  currentCallLine.speaker === 'natan' ? 'is-active' : 'is-muted'
                }`}
              >
                <img
                  alt="Natan ao telefone"
                  src="/assets/imgs/intro/natan_ao_telefone_alpha.png"
                />
              </div>

              <div
                className={`intro-call__dialog intro-call__dialog--${currentCallLine.speaker}`}
              >
                <span className="eyebrow">
                  {currentCallLine.speaker === 'lara' ? 'Lara' : 'Natan'}
                </span>
                <p>{currentCallLine.text}</p>
                <div className="intro-call__footer">
                  <span className="intro-scene__counter">
                    {callLineIndex + 1} / {INTRO_CALL_LINES.length}
                  </span>
                  <button className="btn" onClick={advanceCallLine} type="button">
                    {callLineIndex === INTRO_CALL_LINES.length - 1 ? 'Ir aos desafios' : 'Proximo'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={`screen screen--intro ${screen === 'intro-tavern' ? 'active' : ''}`}>
          <div className="intro-tavern" ref={introTavernSceneRef}>
            <div className="intro-tavern__backdrop" />
            <div className="intro-tavern__veil" />
            <div className="intro-tavern__text-card">
              <span className="eyebrow">Damboludo's</span>
              <p className="intro-scene__text">{tavernText}</p>
              <div className="intro-scene__dots">
                {TAVERN_LINES.map((_, index) => (
                  <span
                    className={`intro-scene__dot ${index === tavernSegmentIndex ? 'is-active' : ''} ${index < tavernSegmentIndex ? 'is-done' : ''}`}
                    key={`tavern-dot-${index}`}
                  />
                ))}
              </div>
            </div>
            {tavernCanContinue ? (
              <button className="intro-scene__continue" onClick={openIntroCat} type="button">
                Continuar
              </button>
            ) : null}
          </div>
        </section>

        <section className={`screen screen--intro ${screen === 'intro-cat' ? 'active' : ''}`}>
          <div className="intro-cat" ref={introCatSceneRef}>
            <img
              alt="Gata maga entregando o grimorio"
              className="intro-cat__image"
              src="/assets/imgs/intro/gata_maga_entrega_grimorio.png"
            />
            <div className="intro-cat__veil" />
            <div className="intro-cat__dialog">
              <span className="eyebrow">Emy, a Gata Maga</span>
              <p>{currentCatLine}</p>
              <div className="intro-call__footer">
                <span className="intro-scene__counter">
                  {catLineIndex + 1} / {CAT_LINES.length}
                </span>
                <button className="btn" onClick={advanceCatLine} type="button">
                  {catLineIndex === CAT_LINES.length - 1 ? 'Ir aos desafios' : 'Proximo'}
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className={`screen ${screen === 'level-menu' ? 'active' : ''}`}>
          <div className="panel campaign-shell">
            <div className="campaign-header">
              <div>
                <span className="eyebrow">Desafios da campanha</span>
                <h2 className="campaign-title">Escolha o proximo selo para desbloquear</h2>
              </div>
              <div className="campaign-progress">
                <div className="stat">
                  <b>{progress.completedLevels.length}/2</b>
                  <span>niveis concluidos</span>
                </div>
                {DEV_MODE ? (
                  <button className="btn secondary debug" onClick={resetProgress} type="button">
                    Resetar progresso
                  </button>
                ) : null}
              </div>
            </div>

            <div className="level-grid">
              {levelCards.map((level, index) => {
                const unlocked = progress.unlockedLevels.includes(level.id)
                const completed = progress.completedLevels.includes(level.id)

                return (
                  <article
                    className={`level-card ${unlocked ? '' : 'level-card--locked'} ${completed ? 'level-card--done' : ''}`}
                    key={level.id}
                  >
                    <div className="level-card__top">
                      <span className="eyebrow">Nivel {index + 1}</span>
                      <span
                        className={`status-pill ${completed ? 'done' : unlocked ? 'open' : 'locked'}`}
                      >
                        {completed ? 'Concluido' : unlocked ? 'Liberado' : 'Bloqueado'}
                      </span>
                    </div>
                    <h3>{level.title}</h3>
                    <p>{level.description}</p>
                    <button
                      className="btn"
                      disabled={!unlocked}
                      onClick={() => openLevel(level.id)}
                      type="button"
                    >
                      {completed
                        ? 'Jogar novamente'
                        : unlocked
                          ? 'Jogar agora'
                          : 'Aguardando liberacao'}
                    </button>
                  </article>
                )
              })}

              <article
                className={`level-card reward-card ${progress.rewardUnlocked ? 'level-card--done' : 'level-card--locked'}`}
              >
                <div className="level-card__top">
                  <span className="eyebrow">Recompensa final</span>
                  <span className={`status-pill ${progress.rewardUnlocked ? 'done' : 'locked'}`}>
                    {progress.rewardUnlocked ? 'Desbloqueada' : 'Bloqueada'}
                  </span>
                </div>
                <h3>Recompensa desbloqueada</h3>
                <p>Complete todos os niveis para acessar a recompensa final da campanha.</p>
                <button
                  className="btn"
                  disabled={!progress.rewardUnlocked}
                  onClick={() => setScreen('reward')}
                  type="button"
                >
                  {progress.rewardUnlocked ? 'Abrir recompensa' : 'Conclua os niveis'}
                </button>
              </article>
            </div>
          </div>
        </section>

        <section className={`screen ${screen === 'memory-dialog' ? 'active' : ''}`}>
          <div className="panel">
            <span className="eyebrow">Lumi, guardia da memoria</span>
            <div className="dialog-card">
              <div className="avatar">🪄</div>
              <div className="dialog-bubble">
                <p>
                  <strong>Lumi:</strong> Bem-vinda a primeira missao.
                </p>
                <p>Estas sao as Cartas Magicas do Diamante.</p>
                <p>Cada par encontrado revela uma pequena parte do caminho.</p>
                <p>
                  Mas cuidado: o diamante e antigo, e sua magia as vezes muda aquilo que ainda nao
                  foi descoberto.
                </p>
                <p>Encontre todos os pares para liberar a proxima missao.</p>
                <div className="actions dialog-actions-left">
                  <button className="btn" onClick={() => setScreen('memory-game')} type="button">
                    Comecar missao
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={`screen screen--memory-game ${screen === 'memory-game' ? 'active' : ''}`}>
          <div className="panel game memory-game-panel">
            <div className="footer-actions">
              <span className="eyebrow">Nivel 1 - Cartas Magicas do Diamante</span>
              {DEV_MODE ? (
                <button
                  className="btn secondary debug"
                  onClick={() => {
                    unlockLevel('magic-memory')
                    setScreen('level-menu')
                  }}
                  type="button"
                >
                  Pular fase (teste)
                </button>
              ) : null}
            </div>

            <div className="topbar">
              <div className="stats">
                <div className="stat">
                  <b>{memoryPairsFound}/20</b>
                  <span>pares</span>
                </div>
                <div className="stat">
                  <b>{memoryCurseCounter}/3</b>
                  <span>ate a maldicao</span>
                </div>
                <div className="stat">
                  <b>{memoryTurns}</b>
                  <span>tentativas</span>
                </div>
              </div>
              <div className="progress">
                <div
                  className="bar"
                  style={{ width: `${(memoryPairsFound / memorySymbols.length) * 100}%` }}
                />
              </div>
            </div>

            {isCompactViewport && !allowMobileMemoryMode ? (
              <div className="mobile-warning-card">
                <span className="eyebrow">Modo celular</span>
                <h2>Este desafio foi pensado para PC</h2>
                <p>
                  O tabuleiro das Cartas Magicas do Diamante foi desenhado para aparecer inteiro em
                  uma tela maior, com melhor leitura e mais conforto.
                </p>
                <p>
                  Se preferir, voce ainda pode continuar no celular. Nesse caso o jogo vai usar
                  rolagem para mostrar todas as cartas.
                </p>
                <div className="actions mobile-warning-actions">
                  <button
                    className="btn secondary"
                    onClick={() => setScreen('level-menu')}
                    type="button"
                  >
                    Voltar aos desafios
                  </button>
                  <button className="btn" onClick={() => setAllowMobileMemoryMode(true)} type="button">
                    Continuar no celular
                  </button>
                </div>
              </div>
            ) : (
              <div className="memory-board-wrap">
                <div className="memory-board">
                  {memoryCards.map((card) => (
                    <button
                      className={`memory-card ${card.matched ? 'memory-card--matched' : ''} ${card.revealed ? 'memory-card--revealed' : ''} ${curseActive && !card.matched ? 'memory-card--cursed' : ''}`}
                      disabled={memoryBusy || card.matched || card.revealed}
                      key={card.id}
                      onClick={() => handleMemoryCardClick(card.id)}
                      type="button"
                    >
                      <span className="memory-card__inner">
                        <span className="memory-card__face memory-card__face--front">✦</span>
                        <span className="memory-card__face memory-card__face--back">{card.emoji}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className={`screen ${screen === 'hangman-dialog' ? 'active' : ''}`}>
          <div className="panel">
            <span className="eyebrow">Lumi, guardia das palavras</span>
            <div className="dialog-card">
              <div className="avatar">✨</div>
              <div className="dialog-bubble">
                <p>
                  <strong>Lumi:</strong> Voce restaurou as cartas. Agora existe outro selo guardando
                  o caminho.
                </p>
                <p>
                  Este e o Selo das Palavras. Ele so se abre para quem consegue reconhecer aquilo
                  que e precioso mesmo quando esta escondido letra por letra.
                </p>
                <p>
                  Voce tera 5 coracoes. Em cada palavra, pode errar ate 6 letras antes de perder um
                  deles.
                </p>
                <p>
                  Descubra todas as palavras para abrir caminho para o proximo desafio da campanha.
                </p>
                <div className="actions dialog-actions-left">
                  <button className="btn" onClick={startHangmanGame} type="button">
                    Iniciar palavras magicas
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={`screen ${screen === 'hangman-game' ? 'active' : ''}`}>
          <div className="panel game">
            <div className="footer-actions">
              <span className="eyebrow">Nivel 2 - Selo das Palavras</span>
              {DEV_MODE ? (
                <button
                  className="btn secondary debug"
                  onClick={() => {
                    unlockLevel('diamond-words')
                    setScreen('reward')
                  }}
                  type="button"
                >
                  Pular fase (teste)
                </button>
              ) : null}
            </div>
            <div className="topbar">
              <div className="stats stats--hangman">
                <div className="stat stat--hearts">
                  <b>{heartsDisplay}</b>
                  <span>coracoes</span>
                </div>
                <div className="stat">
                  <b>{score}/{words.length}</b>
                  <span>concluidas</span>
                </div>
                <div className="stat">
                  <b>{current + 1}/{words.length}</b>
                  <span>palavra atual</span>
                </div>
                <div className="stat">
                  <b>{wrong}/{MAX_WORD_ERRORS}</b>
                  <span>erros desta palavra</span>
                </div>
              </div>
              <div className="progress">
                <div className="bar" style={{ width: hangmanProgressWidth }} />
              </div>
            </div>
            <div className="word-card">
              <div className="hint">
                Dica: {currentWord.hint} ({currentWord.lang})
              </div>
              <div className="word">
                {maskedLetters.map((character, index) => (
                  <div
                    className={`letter-slot ${character === ' ' ? 'space' : ''}`}
                    key={`${currentWord.w}-${index}`}
                  >
                    {character === ' ' ? '' : character}
                  </div>
                ))}
              </div>
            </div>
            <div className="curse-box">
              <div className={`crystal crack${Math.min(wrong, MAX_WORD_ERRORS)}`}>💎</div>
              <div>
                <h3>Energia do cristal</h3>
                <p>
                  Voce pode errar ate 6 letras por palavra. Se passar disso, perde um coracao e vai
                  para a proxima tentativa.
                </p>
              </div>
            </div>
            <div className="keyboard">
              {alphabet.map((letter) => {
                const disabled = guessed.includes(letter) || solved
                const isCorrect = guessed.includes(letter) && currentWord.w.includes(letter)
                const isWrong = guessed.includes(letter) && !currentWord.w.includes(letter)

                return (
                  <button
                    className={`key ${isCorrect ? 'good' : ''} ${isWrong ? 'bad' : ''}`}
                    disabled={disabled}
                    key={letter}
                    onClick={() => guessLetter(letter)}
                    type="button"
                  >
                    {letter}
                  </button>
                )
              })}
            </div>
            <div className="hangman-footer">
              <button className="btn secondary" onClick={() => setScreen('level-menu')} type="button">
                Voltar ao menu
              </button>
            </div>
          </div>
        </section>

        <section className={`screen ${screen === 'reward' ? 'active' : ''}`}>
          <div className="panel center reward">
            <span className="eyebrow">Recompensa desbloqueada</span>
            <h1>Voce completou a campanha</h1>
            <p className="lead">
              Todas as missoes foram concluidas. Agora escaneie para continuar.
            </p>
            <img alt="QR Code da recompensa" src="/qrcode.png" />
            <p className="small-note">Escaneie para continuar.</p>
            <div className="actions">
              <button className="btn secondary" onClick={() => setScreen('level-menu')} type="button">
                Voltar ao menu
              </button>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

export default App
