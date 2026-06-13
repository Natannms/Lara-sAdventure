import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { gsap } from 'gsap'

type LevelId = 'magic-memory' | 'diamond-words'

type AppScreen =
  | 'experience-gate'
  | 'campaign-start'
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

const STORAGE_KEY = 'loveyou-campaign-progress'
const DEV_MODE = true
const MAX_HANGMAN_LIVES = 5
const MAX_WORD_ERRORS = 6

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

  const showToast = useCallback((title: string, text: string) => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
    }

    setToastState({ title, text, visible: true })
    timeoutRef.current = window.setTimeout(() => {
      setToastState((previous) => ({ ...previous, visible: false }))
    }, 2600)
  }, [])

  const stopIntroMusic = useCallback(() => {
    if (introAudioRef.current) {
      introAudioRef.current.pause()
    }
  }, [])

  const startIntroMusic = useCallback(async () => {
    if (!introAudioRef.current) {
      introAudioRef.current = new Audio('/assets/sounds/start_screen_music.mp3')
      introAudioRef.current.loop = true
      introAudioRef.current.volume = 0.52
    }

    try {
      await introAudioRef.current.play()
    } catch {
      showToast('Som indisponivel', 'O navegador bloqueou a trilha desta vez.')
    }
  }, [showToast])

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
    await startIntroMusic()
    setScreen('campaign-start')
  }, [startIntroMusic])

  const openStartScreenWithoutSound = useCallback(() => {
    stopIntroMusic()
    setSoundEnabled(true)
    setIsMuted(true)
    setScreen('campaign-start')
  }, [stopIntroMusic])

  const openCampaignMenu = useCallback(() => {
    setScreen('level-menu')
  }, [])

  const toggleMute = useCallback(async () => {
    if (!soundEnabled) {
      setSoundEnabled(true)
    }

    if (isMuted) {
      setIsMuted(false)
      await startIntroMusic()
      return
    }

    setIsMuted(true)
    stopIntroMusic()
  }, [isMuted, soundEnabled, startIntroMusic, stopIntroMusic])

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
                onClick={openCampaignMenu}
                type="button"
              >
                <img alt="" src="/assets/imgs/btn_comecar.png" />
              </button>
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
