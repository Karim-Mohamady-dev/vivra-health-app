import { useEffect, useMemo, useState } from 'react'
import {
  Pulse,
  Check,
  Drop,
  Heart,
  ListChecks,
  Moon,
  PersonSimpleRun,
  Pill,
  Plus,
  Scales,
  Sun,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type Tab = 'heart' | 'activity' | 'sleep' | 'body' | 'routines'
type FaceStyle = 'classic' | 'minimal' | 'solar'

interface Routine {
  id: number
  name: string
  time: string
  done: boolean
}

interface Persisted {
  water: number
  sleepHours: number
  weight: number
  weights: number[]
  omegaTaken: boolean
  runDone: boolean
  routines: Routine[]
  faceColor: string
  faceStyle: FaceStyle
}

const STORE_KEY = 'vivra-state-v1'
const GOAL_WEIGHT = 62.5
const START_WEIGHT = 64.6

const DEFAULTS: Persisted = {
  water: 5,
  sleepHours: 7.4,
  weight: 63.8,
  weights: [64.6, 64.4, 64.2, 64.1, 64.0, 63.9, 63.8],
  omegaTaken: false,
  runDone: false,
  routines: [
    { id: 1, name: 'Omega-3', time: '20:00', done: false },
    { id: 2, name: 'Morning stretch', time: '07:30', done: true },
    { id: 3, name: 'Evening wind-down', time: '22:00', done: false },
  ],
  faceColor: '#2563EB',
  faceStyle: 'solar',
}

function loadState(): Persisted {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return DEFAULTS
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<Persisted>) }
  } catch {
    return DEFAULTS
  }
}

function fmtHM(hours: number): string {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  if (m === 60) return `${h + 1}h 0m`
  return `${h}h ${m}m`
}

function fmtClock(d: Date): string {
  const hh = d.getHours().toString().padStart(2, '0')
  const mm = d.getMinutes().toString().padStart(2, '0')
  return `${hh}:${mm}`
}

const FACE_COLORS = [
  { name: 'Blue', value: '#2563EB' },
  { name: 'Amber', value: '#F59E0B' },
  { name: 'Emerald', value: '#10B981' },
  { name: 'Rose', value: '#F43F5E' },
  { name: 'Violet', value: '#8B5CF6' },
]

const WEEK_STEPS = [8200, 10400, 6800, 12300, 9100, 14200, 9860]

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)
  const [tab, setTab] = useState<Tab>('heart')
  const [state, setState] = useState<Persisted>(loadState)
  const [sleepInput, setSleepInput] = useState('7.4')
  const [weightInput, setWeightInput] = useState('63.8')
  const [newRoutine, setNewRoutine] = useState('')
  const [savedNote, setSavedNote] = useState('')
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state))
    } catch {
      // storage unavailable
    }
  }, [state])

  useEffect(() => {
    try {
      localStorage.setItem('vivra-lang', lang)
    } catch {
      // storage unavailable
    }
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  const update = (patch: Partial<Persisted>) => setState((s) => ({ ...s, ...patch }))

  const dateStr = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }).format(new Date()),
    [lang],
  )

  // Sleep breakdown, proportional to the logged total (defaults: 1.9 / 3.5 / 1.92h)
  const deep = state.sleepHours * (1.9 / 7.4)
  const light = state.sleepHours * (3.5 / 7.4)
  const rem = state.sleepHours - deep - light
  const deepPct = (deep / state.sleepHours) * 100
  const lightPct = (light / state.sleepHours) * 100
  const remPct = 100 - deepPct - lightPct

  const weightProgress = Math.min(
    100,
    Math.max(0, ((START_WEIGHT - state.weight) / (START_WEIGHT - GOAL_WEIGHT)) * 100),
  )
  const toGoal = Math.max(0, state.weight - GOAL_WEIGHT)

  const dayNames = useMemo(() => {
    const base = new Date(2026, 10, 23) // a Monday
    return Array.from({ length: 7 }, (_, i) =>
      new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', { weekday: 'short' }).format(
        new Date(base.getFullYear(), base.getMonth(), base.getDate() + i),
      ),
    )
  }, [lang])

  const tabs: { id: Tab; icon: typeof Heart; label: string }[] = [
    { id: 'heart', icon: Heart, label: t('nav.heart') },
    { id: 'activity', icon: Pulse, label: t('nav.activity') },
    { id: 'sleep', icon: Moon, label: t('nav.sleep') },
    { id: 'body', icon: Scales, label: t('nav.body') },
    { id: 'routines', icon: ListChecks, label: t('nav.routines') },
  ]

  const toggleLang = () => setLang((l) => (l === 'en' ? 'ar' : 'en'))

  const logSleep = () => {
    const v = parseFloat(sleepInput)
    if (Number.isFinite(v) && v > 0 && v <= 16) {
      update({ sleepHours: Math.round(v * 10) / 10 })
      setSavedNote(t('sleep.saved'))
    }
  }

  const logWeight = () => {
    const v = parseFloat(weightInput)
    if (Number.isFinite(v) && v > 30 && v < 200) {
      const rounded = Math.round(v * 10) / 10
      update({ weight: rounded, weights: [...state.weights.slice(1), rounded] })
      setSavedNote(t('body.saved'))
    }
  }

  const addRoutine = () => {
    const name = newRoutine.trim()
    if (!name) return
    const id = Math.max(0, ...state.routines.map((r) => r.id)) + 1
    update({ routines: [...state.routines, { id, name, time: '08:00', done: false }] })
    setNewRoutine('')
  }

  const toggleRoutine = (id: number) =>
    update({ routines: state.routines.map((r) => (r.id === id ? { ...r, done: !r.done } : r)) })

  const doneCount = state.routines.filter((r) => r.done).length

  const sleepBar = (
    <div>
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#E7DFCB]">
        <div className="bg-[#1E3A8A]" style={{ width: `${deepPct}%` }} />
        <div className="bg-[#60A5FA]" style={{ width: `${lightPct}%` }} />
        <div className="bg-[#F59E0B]" style={{ width: `${remPct}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div>
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#1E3A8A]" /> {t('heart.deep')}
          <div className="mt-0.5 font-bold text-[#1F2937]">{fmtHM(deep)}</div>
        </div>
        <div>
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#60A5FA]" /> {t('heart.light')}
          <div className="mt-0.5 font-bold text-[#1F2937]">{fmtHM(light)}</div>
        </div>
        <div>
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F59E0B]" /> {t('heart.rem')}
          <div className="mt-0.5 font-bold text-[#1F2937]">{fmtHM(rem)}</div>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#E9E2D0] text-[#1F2937]">
      <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col bg-[#F6F1E6] shadow-xl">
        {/* Header */}
        <header className="flex items-start justify-between px-5 pt-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2563EB] text-white">
                <Heart size={20} weight="fill" />
              </span>
              <span className="text-xl font-extrabold tracking-tight">Vivra</span>
              <span className="rounded-full bg-[#E7DFCB] px-2 py-0.5 text-[10px] font-bold text-[#6B7280]">
                {t('app.demo')}
              </span>
            </div>
            <p className="mt-3 text-[13px] text-[#6B7280]">{dateStr}</p>
            <h1 className="mt-1 text-2xl font-extrabold">{t('header.greeting')}</h1>
            <p className="text-sm text-[#6B7280]">{t('header.subtitle')}</p>
          </div>
          <button
            onClick={toggleLang}
            className="rounded-full border border-[#D8CFB8] bg-white px-3 py-1.5 text-xs font-bold text-[#2563EB]"
            aria-label="Switch language"
          >
            {lang === 'en' ? 'عربي' : 'EN'}
          </button>
        </header>

        {/* Main views */}
        <main className="flex-1 px-5 pb-28 pt-5">
          {savedNote && (
            <button
              onClick={() => setSavedNote('')}
              className="mb-4 w-full rounded-xl bg-[#DCFCE7] px-4 py-2 text-sm font-semibold text-[#166534]"
            >
              {savedNote}
            </button>
          )}

          {tab === 'heart' && (
            <div className="space-y-4">
              {/* Sleep summary */}
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold">
                    <Moon size={18} className="text-[#2563EB]" /> {t('heart.sleepTitle')}
                  </div>
                  <span className="rounded-full bg-[#DBEAFE] px-2.5 py-1 text-[11px] font-bold text-[#2563EB]">
                    {t('heart.sleepScore')}
                  </span>
                </div>
                <div className="mt-2 text-3xl font-extrabold">
                  {state.sleepHours.toFixed(1)}
                  <span className="text-base font-semibold text-[#6B7280]">h</span>
                </div>
                <div className="mt-3">{sleepBar}</div>
              </section>

              {/* Weight */}
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold">
                    <Scales size={18} className="text-[#2563EB]" /> {t('heart.weightTitle')}
                  </div>
                  <span className="text-xs text-[#6B7280]">
                    {t('heart.goal')}: {GOAL_WEIGHT.toFixed(1)} kg
                  </span>
                </div>
                <div className="mt-2 flex items-end gap-2">
                  <span className="text-3xl font-extrabold">{state.weight.toFixed(1)} kg</span>
                  <span className="pb-1 text-xs text-[#6B7280]">
                    {toGoal.toFixed(1)} kg {t('heart.toGoal')}
                  </span>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#E7DFCB]">
                  <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${weightProgress}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-[#6B7280]">{Math.round(weightProgress)}%</p>
              </section>

              {/* Water */}
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold">
                    <Drop size={18} className="text-[#2563EB]" /> {t('heart.waterTitle')}
                  </div>
                  <span className="text-sm font-bold text-[#2563EB]">
                    {state.water}/8 {t('heart.glasses')}
                  </span>
                </div>
                <div className="mt-3 flex gap-1.5">
                  {Array.from({ length: 8 }, (_, i) => (
                    <button
                      key={i}
                      onClick={() => update({ water: state.water === i + 1 ? i : i + 1 })}
                      aria-label={`Glass ${i + 1}`}
                      className={`flex h-11 flex-1 items-center justify-center rounded-xl transition ${
                        i < state.water ? 'bg-[#2563EB] text-white' : 'bg-[#EDE7D6] text-[#9CA3AF]'
                      }`}
                    >
                      <Drop size={20} weight={i < state.water ? 'fill' : 'regular'} />
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-[#6B7280]">{t('heart.waterHint')}</p>
              </section>

              {/* Up next: Omega-3 */}
              <section className="rounded-3xl bg-[#2563EB] p-4 text-white shadow-sm">
                <p className="text-xs font-semibold text-[#BFDBFE]">{t('heart.nextTitle')}</p>
                <div className="mt-1 flex items-center gap-2 font-bold">
                  <Pill size={18} /> {t('heart.omega')} · 20:00
                </div>
                <p className="mt-1 text-sm text-[#DBEAFE]">{t('heart.omegaNote')}</p>
                <button
                  onClick={() => update({ omegaTaken: !state.omegaTaken })}
                  className="mt-3 flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-bold text-[#2563EB]"
                >
                  {state.omegaTaken && <Check size={16} weight="bold" />}
                  {state.omegaTaken ? t('heart.taken') : t('heart.markTaken')}
                </button>
              </section>

              {/* Next run */}
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 font-bold">
                      <PersonSimpleRun size={18} className="text-[#2563EB]" /> {t('heart.runTitle')}
                    </div>
                    <p className="mt-1 text-sm font-semibold">{t('heart.runName')}</p>
                    <p className="text-xs text-[#6B7280]">{t('heart.runNote')}</p>
                  </div>
                  <button
                    onClick={() => update({ runDone: !state.runDone })}
                    className={`rounded-full px-4 py-2 text-sm font-bold ${
                      state.runDone ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#2563EB] text-white'
                    }`}
                  >
                    {state.runDone ? t('heart.completed') : t('heart.start')}
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === 'activity' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold">{t('activity.title')}</h2>
              <p className="-mt-2 text-sm text-[#6B7280]">{t('activity.subtitle')}</p>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-3xl bg-white p-3 shadow-sm">
                  <Pulse size={18} className="text-[#2563EB]" />
                  <div className="mt-2 text-xl font-extrabold">9,860</div>
                  <div className="text-xs font-semibold">{t('activity.steps')}</div>
                  <div className="text-[11px] text-[#6B7280]">{t('activity.stepsGoal')}</div>
                </div>
                <div className="rounded-3xl bg-white p-3 shadow-sm">
                  <Sun size={18} className="text-[#F59E0B]" />
                  <div className="mt-2 text-xl font-extrabold">412</div>
                  <div className="text-xs font-semibold">{t('activity.calories')}</div>
                  <div className="text-[11px] text-[#6B7280]">{t('activity.caloriesNote')}</div>
                </div>
                <div className="rounded-3xl bg-white p-3 shadow-sm">
                  <Heart size={18} className="text-[#F43F5E]" />
                  <div className="mt-2 text-xl font-extrabold">48</div>
                  <div className="text-xs font-semibold">{t('activity.activeMin')}</div>
                  <div className="text-[11px] text-[#6B7280]">{t('activity.activeNote')}</div>
                </div>
              </div>
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <h3 className="font-bold">{t('activity.weekly')}</h3>
                <p className="text-xs text-[#6B7280]">{t('activity.weekSteps')}</p>
                <div className="mt-4 flex items-end gap-2">
                  {WEEK_STEPS.map((s, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold text-[#6B7280]">
                        {(s / 1000).toFixed(1)}k
                      </span>
                      <div
                        className={`w-full rounded-t-lg ${i === 6 ? 'bg-[#2563EB]' : 'bg-[#BFDBFE]'}`}
                        style={{ height: `${(s / 14200) * 110}px` }}
                      />
                      <span className="text-[11px] text-[#6B7280]">{dayNames[i]}</span>
                    </div>
                  ))}
                </div>
              </section>
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 font-bold">
                      <PersonSimpleRun size={18} className="text-[#2563EB]" /> {t('heart.runTitle')}
                    </div>
                    <p className="mt-1 text-sm font-semibold">{t('heart.runName')}</p>
                    <p className="text-xs text-[#6B7280]">{t('heart.runNote')}</p>
                  </div>
                  <button
                    onClick={() => update({ runDone: !state.runDone })}
                    className={`rounded-full px-4 py-2 text-sm font-bold ${
                      state.runDone ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#2563EB] text-white'
                    }`}
                  >
                    {state.runDone ? t('heart.completed') : t('heart.start')}
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === 'sleep' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold">{t('sleep.title')}</h2>
              <p className="-mt-2 text-sm text-[#6B7280]">{t('sleep.subtitle')}</p>
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-[#6B7280]">{t('sleep.total')}</p>
                    <p className="text-3xl font-extrabold">
                      {state.sleepHours.toFixed(1)}
                      <span className="text-base font-semibold text-[#6B7280]">h</span>
                    </p>
                  </div>
                  <div className="text-end text-xs text-[#6B7280]">
                    <p>
                      {t('sleep.bedtime')}: <span className="font-bold text-[#1F2937]">23:10</span>
                    </p>
                    <p>
                      {t('sleep.wake')}: <span className="font-bold text-[#1F2937]">06:34</span>
                    </p>
                  </div>
                </div>
                <div className="mt-4">{sleepBar}</div>
                <div className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between rounded-xl bg-[#EFF6FF] px-3 py-2">
                    <span>{t('sleep.deep')}</span>
                    <b>{fmtHM(deep)}</b>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[#EFF6FF] px-3 py-2">
                    <span>{t('sleep.light')}</span>
                    <b>{fmtHM(light)}</b>
                  </div>
                  <div className="flex justify-between rounded-xl bg-[#FFFBEB] px-3 py-2">
                    <span>{t('sleep.rem')}</span>
                    <b>{fmtHM(rem)}</b>
                  </div>
                </div>
              </section>
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <h3 className="font-bold">{t('sleep.logTitle')}</h3>
                <label className="mt-3 block text-xs font-semibold text-[#6B7280]">
                  {t('sleep.logLabel')}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    min={0}
                    max={16}
                    step={0.1}
                    value={sleepInput}
                    onChange={(e) => setSleepInput(e.target.value)}
                    className="w-full rounded-xl border border-[#D8CFB8] bg-[#F6F1E6] px-3 py-2.5 text-sm font-bold outline-none focus:border-[#2563EB]"
                  />
                  <button
                    onClick={logSleep}
                    className="shrink-0 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    {t('sleep.logButton')}
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === 'body' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold">{t('body.title')}</h2>
              <p className="-mt-2 text-sm text-[#6B7280]">{t('body.subtitle')}</p>
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-[#6B7280]">{t('body.current')}</p>
                    <p className="text-3xl font-extrabold">{state.weight.toFixed(1)} kg</p>
                  </div>
                  <div className="text-end text-xs text-[#6B7280]">
                    <p>
                      {t('body.goal')}: <span className="font-bold text-[#1F2937]">{GOAL_WEIGHT.toFixed(1)} kg</span>
                    </p>
                    <p>
                      {t('body.progress')}: <span className="font-bold text-[#2563EB]">{Math.round(weightProgress)}%</span>
                    </p>
                  </div>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#E7DFCB]">
                  <div className="h-full rounded-full bg-[#2563EB]" style={{ width: `${weightProgress}%` }} />
                </div>
                <div className="mt-5 flex items-end gap-2">
                  {state.weights.map((w, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] font-semibold text-[#6B7280]">{w.toFixed(1)}</span>
                      <div
                        className={`w-full rounded-t-lg ${i === state.weights.length - 1 ? 'bg-[#2563EB]' : 'bg-[#BFDBFE]'}`}
                        style={{ height: `${((w - 62) / (65 - 62)) * 100}px` }}
                      />
                      <span className="text-[11px] text-[#6B7280]">{dayNames[i]}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-[#6B7280]">{t('body.weekly')}</p>
              </section>
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <h3 className="font-bold">{t('body.logTitle')}</h3>
                <label className="mt-3 block text-xs font-semibold text-[#6B7280]">
                  {t('body.logLabel')}
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    type="number"
                    min={30}
                    max={200}
                    step={0.1}
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    className="w-full rounded-xl border border-[#D8CFB8] bg-[#F6F1E6] px-3 py-2.5 text-sm font-bold outline-none focus:border-[#2563EB]"
                  />
                  <button
                    onClick={logWeight}
                    className="shrink-0 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white"
                  >
                    {t('body.logButton')}
                  </button>
                </div>
              </section>
            </div>
          )}

          {tab === 'routines' && (
            <div className="space-y-4">
              <h2 className="text-xl font-extrabold">{t('routines.title')}</h2>
              <p className="-mt-2 text-sm text-[#6B7280]">
                {t('routines.subtitle')} · {doneCount}/{state.routines.length} {t('routines.done')}
              </p>
              <section className="space-y-2">
                {state.routines.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => toggleRoutine(r.id)}
                    className="flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-start shadow-sm"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        r.done ? 'bg-[#2563EB] text-white' : 'border-2 border-[#D8CFB8] text-transparent'
                      }`}
                    >
                      <Check size={16} weight="bold" />
                    </span>
                    <span className="flex-1">
                      <span className={`block font-bold ${r.done ? 'text-[#9CA3AF] line-through' : ''}`}>
                        {r.name}
                      </span>
                      <span className="text-xs text-[#6B7280]">{r.time}</span>
                    </span>
                  </button>
                ))}
              </section>
              <div className="flex gap-2">
                <input
                  value={newRoutine}
                  onChange={(e) => setNewRoutine(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') addRoutine()
                  }}
                  placeholder={t('routines.addPlaceholder')}
                  className="w-full rounded-xl border border-[#D8CFB8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2563EB]"
                />
                <button
                  onClick={addRoutine}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-bold text-white"
                >
                  <Plus size={16} weight="bold" /> {t('routines.addButton')}
                </button>
              </div>

              {/* Watch face customizer */}
              <section className="rounded-3xl bg-white p-4 shadow-sm">
                <h3 className="font-bold">{t('routines.watchTitle')} — {t('routines.watchName')}</h3>
                <p className="mt-1 text-sm text-[#6B7280]">{t('routines.watchDesc')}</p>
                <div className="mt-4 flex justify-center">
                  <div
                    className="relative flex h-44 w-44 items-center justify-center rounded-full shadow-inner"
                    style={{
                      background:
                        state.faceStyle === 'solar'
                          ? `radial-gradient(circle at 50% 35%, ${state.faceColor}33 0%, #111827 78%)`
                          : '#111827',
                      border: `6px solid ${state.faceColor}`,
                    }}
                  >
                    {state.faceStyle === 'solar' && (
                      <Sun size={28} className="absolute top-4 text-[#F59E0B]" weight="fill" />
                    )}
                    {state.faceStyle === 'classic' &&
                      Array.from({ length: 12 }, (_, i) => (
                        <span
                          key={i}
                          className="absolute h-2 w-0.5 bg-white/70"
                          style={{
                            transform: `rotate(${i * 30}deg) translateY(-78px)`,
                            transformOrigin: 'center',
                          }}
                        />
                      ))}
                    <div className="text-center text-white">
                      <div className={`font-extrabold ${state.faceStyle === 'minimal' ? 'text-4xl' : 'text-3xl'}`}>
                        {fmtClock(now)}
                      </div>
                      {state.faceStyle !== 'minimal' && (
                        <div className="text-[11px] text-white/70">
                          {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          }).format(now)}
                        </div>
                      )}
                      <div className="mt-1 text-[11px] font-bold" style={{ color: state.faceColor === '#2563EB' ? '#93C5FD' : state.faceColor }}>
                        VIVRA
                      </div>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-center text-xs text-[#6B7280]">{t('routines.preview')}</p>
                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#6B7280]">{t('routines.faceColor')}</p>
                  <div className="mt-2 flex gap-2">
                    {FACE_COLORS.map((c) => (
                      <button
                        key={c.value}
                        onClick={() => update({ faceColor: c.value })}
                        aria-label={c.name}
                        className={`flex h-9 w-9 items-center justify-center rounded-full ${
                          state.faceColor === c.value ? 'ring-2 ring-[#1F2937] ring-offset-2' : ''
                        }`}
                        style={{ backgroundColor: c.value }}
                      >
                        {state.faceColor === c.value && <Check size={16} weight="bold" className="text-white" />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#6B7280]">{t('routines.faceStyle')}</p>
                  <div className="mt-2 flex gap-2">
                    {(['classic', 'minimal', 'solar'] as FaceStyle[]).map((s) => (
                      <button
                        key={s}
                        onClick={() => update({ faceStyle: s })}
                        className={`flex-1 rounded-full px-3 py-2 text-xs font-bold ${
                          state.faceStyle === s ? 'bg-[#2563EB] text-white' : 'bg-[#EDE7D6] text-[#1F2937]'
                        }`}
                      >
                        {t(`routines.style${s.charAt(0).toUpperCase()}${s.slice(1)}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="px-5 pb-24 text-center text-[11px] text-[#9CA3AF]">{t('footer.note')}</footer>

        {/* Bottom nav */}
        <nav className="fixed bottom-0 left-1/2 w-full max-w-[430px] -translate-x-1/2 border-t border-[#E7DFCB] bg-white/95 px-2 pb-3 pt-2 backdrop-blur">
          <div className="flex">
            {tabs.map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                onClick={() => {
                  setTab(id)
                  setSavedNote('')
                }}
                className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[11px] font-bold ${
                  tab === id ? 'text-[#2563EB]' : 'text-[#9CA3AF]'
                }`}
              >
                <Icon size={22} weight={tab === id ? 'fill' : 'regular'} />
                {label}
              </button>
            ))}
          </div>
        </nav>
      </div>
    </div>
  )
}
