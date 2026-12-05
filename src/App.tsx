import {
  ArrowRight,
  BookOpen,
  CalendarBlank,
  Command,
  Copy,
  DeviceMobile,
  Flame,
  ForkKnife,
  Heart,
  Sliders,
  Sparkle,
  Toolbox,
  Warning,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FormulaModal } from './components/FormulaModal'
import { HeroOverview } from './components/HeroOverview'
import { MealPlanSection } from './components/MealPlanSection'
import { ProfilePanel } from './components/ProfilePanel'
import { WeeklySchedule } from './components/WeeklySchedule'
import { WorkoutGuidanceCard } from './components/WorkoutGuidanceCard'
import { AppleHealthModal } from './components/interactions/AppleHealthModal'
import { CommandPalette } from './components/interactions/CommandPalette'
import { IosInstallModal } from './components/interactions/IosInstallModal'
import {
  AnimatedSegmentedControl,
  MagneticButton,
} from './components/interactions/MotionPrimitives'
import { ToastStack, type ToastNotice } from './components/interactions/ToastStack'
import {
  DEFAULT_USER_PROFILE,
  DEFAULT_WEEK_PATTERN_KAISHENGWANG,
  DEFAULT_WEEK_PATTERN_TANCHENGYI,
  calculateCarbCyclePlan,
} from './engine/calculator'
import { DEFAULT_MEAL_SELECTIONS } from './engine/foods'
import { parseHealthFromUrl } from './engine/healthSync'
import { generateDailyMealPlan } from './engine/mealPlanner'
import type {
  AppleHealthSnapshot,
  BodyType,
  CarbDayType,
  DietMethod,
  MealFoodSelection,
  UserProfile,
} from './engine/types'

const STORAGE_KEY = 'kai_carb_cycle_state_v2'

type MobileTab = 'today' | 'schedule' | 'meals' | 'profile'

interface PersistedState {
  profile: UserProfile
  weekPattern: CarbDayType[]
  mealSelections: Record<string, MealFoodSelection>
  customTrainingTitles: Record<number, string>
  checkedMealsByDay: Record<number, string[]>
  sidebarWidth: number
  healthSnapshot: AppleHealthSnapshot | null
  useHealthTdee: boolean
  incomingHealthFromUrl: AppleHealthSnapshot | null
}

function loadInitialState(): PersistedState {
  const incomingHealthFromUrl =
    typeof window !== 'undefined' ? parseHealthFromUrl(window.location.search) : null

  let base: Omit<PersistedState, 'incomingHealthFromUrl'> = {
    profile: DEFAULT_USER_PROFILE,
    weekPattern: DEFAULT_WEEK_PATTERN_KAISHENGWANG,
    mealSelections: DEFAULT_MEAL_SELECTIONS,
    customTrainingTitles: {},
    checkedMealsByDay: {},
    sidebarWidth: 368,
    healthSnapshot: null,
    useHealthTdee: true,
  }

  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem('kai_carb_cycle_state_v1')
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>
      base = {
        profile: { ...DEFAULT_USER_PROFILE, ...(parsed.profile ?? {}) },
        weekPattern:
          Array.isArray(parsed.weekPattern) && parsed.weekPattern.length === 7
            ? parsed.weekPattern
            : DEFAULT_WEEK_PATTERN_KAISHENGWANG,
        mealSelections: parsed.mealSelections ?? DEFAULT_MEAL_SELECTIONS,
        customTrainingTitles: parsed.customTrainingTitles ?? {},
        checkedMealsByDay: parsed.checkedMealsByDay ?? {},
        sidebarWidth:
          typeof parsed.sidebarWidth === 'number'
            ? Math.min(460, Math.max(320, parsed.sidebarWidth))
            : 368,
        healthSnapshot: parsed.healthSnapshot ?? null,
        useHealthTdee: parsed.useHealthTdee ?? true,
      }
    }
  } catch {
    // ignore storage errors
  }

  if (incomingHealthFromUrl) {
    base.healthSnapshot = incomingHealthFromUrl
    if (incomingHealthFromUrl.weightKg !== undefined) {
      base.profile = { ...base.profile, weightKg: incomingHealthFromUrl.weightKg }
    }
    if (
      incomingHealthFromUrl.activeEnergyKcal !== undefined ||
      incomingHealthFromUrl.basalEnergyKcal !== undefined
    ) {
      base.useHealthTdee = true
    }
  }

  return { ...base, incomingHealthFromUrl }
}

export function App() {
  const initial = useMemo(() => loadInitialState(), [])
  const [profile, setProfile] = useState<UserProfile>(initial.profile)
  const [weekPattern, setWeekPattern] = useState<CarbDayType[]>(initial.weekPattern)
  const [mealSelections, setMealSelections] = useState<Record<string, MealFoodSelection>>(
    initial.mealSelections
  )
  const [customTrainingTitles, setCustomTrainingTitles] = useState<Record<number, string>>(
    initial.customTrainingTitles
  )
  const [checkedMealsByDay, setCheckedMealsByDay] = useState<Record<number, string[]>>(
    initial.checkedMealsByDay
  )
  const [sidebarWidth, setSidebarWidth] = useState<number>(initial.sidebarWidth)
  const [healthSnapshot, setHealthSnapshot] = useState<AppleHealthSnapshot | null>(
    initial.healthSnapshot
  )
  const [useHealthTdee, setUseHealthTdee] = useState<boolean>(initial.useHealthTdee)

  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0)
  const [batchMode, setBatchMode] = useState<boolean>(false)
  const [toolbarOpen, setToolbarOpen] = useState<boolean>(false)
  const [commandOpen, setCommandOpen] = useState<boolean>(false)
  const [formulaOpen, setFormulaOpen] = useState<boolean>(false)
  const [iosGuideOpen, setIosGuideOpen] = useState<boolean>(false)
  const [healthModalOpen, setHealthModalOpen] = useState<boolean>(false)
  const [isSkeletonLoading, setIsSkeletonLoading] = useState<boolean>(false)
  const [toasts, setToasts] = useState<ToastNotice[]>([])

  // 移动端 iOS Dock 视图状态
  const [mobileTab, setMobileTab] = useState<MobileTab>('today')
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 820 : false
  )

  const resizingRef = useRef(false)

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 820px)')
    const sync = () => setIsMobileViewport(mq.matches)
    sync()
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', sync)
      return () => mq.removeEventListener('change', sync)
    }
    mq.addListener(sync)
    return () => mq.removeListener(sync)
  }, [])

  // 全局 Cmd+K / Ctrl+K 打开命令面板
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // 持久化状态
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          profile,
          weekPattern,
          mealSelections,
          customTrainingTitles,
          checkedMealsByDay,
          sidebarWidth,
          healthSnapshot,
          useHealthTdee,
        })
      )
    } catch {
      // ignore storage quota errors
    }
  }, [
    profile,
    weekPattern,
    mealSelections,
    customTrainingTitles,
    checkedMealsByDay,
    sidebarWidth,
    healthSnapshot,
    useHealthTdee,
  ])

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastNotice['tone'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
      setToasts((prev) => [...prev, { id, title, detail, tone }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3200)
    },
    []
  )

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  // 若 URL 携带 Apple Health 快捷指令参数进入，清理地址栏并弹出反馈通知
  useEffect(() => {
    if (!initial.incomingHealthFromUrl) return
    const snap = initial.incomingHealthFromUrl
    const items: string[] = []
    if (snap.weightKg !== undefined) items.push(`体重 ${snap.weightKg}kg`)
    if (snap.activeEnergyKcal !== undefined) items.push(`活动 ${snap.activeEnergyKcal}kcal`)
    if (snap.steps !== undefined) items.push(`${snap.steps}步`)
    pushToast(
      'Apple Health 数据已同步',
      items.length > 0 ? items.join(' / ') : '已校准今日参数'
    )
    window.history.replaceState({}, '', window.location.pathname)
  }, [initial.incomingHealthFromUrl, pushToast])

  const result = useMemo(
    () => calculateCarbCyclePlan(profile, weekPattern, healthSnapshot, useHealthTdee),
    [profile, weekPattern, healthSnapshot, useHealthTdee]
  )

  const selectedDay = result.days[selectedDayIndex] ?? result.days[0]
  const maxDayCarbs = Math.max(...result.days.map((d) => d.carbsG), 1)

  const mealResult = useMemo(
    () => generateDailyMealPlan(selectedDay, mealSelections),
    [selectedDay, mealSelections]
  )

  const lanUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'http://192.168.66.145:5173'
    const host = window.location.hostname
    const port = window.location.port || '5173'
    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://192.168.66.145:${port}`
    }
    return window.location.origin
  }, [])

  const handleMethodSwitch = (nextMethod: DietMethod) => {
    if (nextMethod === profile.method) return
    setIsSkeletonLoading(true)
    setProfile((prev) => ({ ...prev, method: nextMethod }))
    setWeekPattern(
      nextMethod === 'kaishengwang'
        ? DEFAULT_WEEK_PATTERN_KAISHENGWANG
        : DEFAULT_WEEK_PATTERN_TANCHENGYI
    )
    setTimeout(() => setIsSkeletonLoading(false), 210)
    pushToast(
      `已切换至${nextMethod === 'kaishengwang' ? '凯圣王标准循环' : '谭成义极速循环'}`,
      '已按新模式重新分配 7 天碳日与四餐热量',
      'info'
    )
  }

  const handleSelectBodyType = (bodyType: BodyType) => {
    setProfile((prev) => ({ ...prev, bodyType }))
    const label =
      bodyType === 'endomorph' ? '内胚型' : bodyType === 'mesomorph' ? '中胚型' : '外胚型'
    pushToast(`体质已设为${label}`, '碳水起跳基准与脂肪配比已更新', 'info')
  }

  const handleCycleDayType = (dayIndex: number) => {
    setWeekPattern((prev) => {
      const next = [...prev]
      const current = next[dayIndex]
      if (profile.method === 'tanchengyi') {
        next[dayIndex] = current === 'high' ? 'low' : 'high'
      } else {
        const order: CarbDayType[] = ['high', 'medium', 'low']
        next[dayIndex] = order[(order.indexOf(current) + 1) % order.length]
      }
      return next
    })
  }

  const handleSetDayType = (dayIndex: number, type: CarbDayType) => {
    setWeekPattern((prev) => {
      const next = [...prev]
      next[dayIndex] = type
      return next
    })
    pushToast(`已更新${result.days[dayIndex]?.dayLabel ?? ''}碳日类型`, '周总量守恒已重算', 'info')
  }

  const handleSwapDays = (fromIndex: number, toIndex: number) => {
    setWeekPattern((prev) => {
      const next = [...prev]
      const tmp = next[fromIndex]
      next[fromIndex] = next[toIndex]
      next[toIndex] = tmp
      return next
    })
    pushToast(
      `已对调${result.days[fromIndex]?.dayLabel}与${result.days[toIndex]?.dayLabel}`,
      '7 天能量分配已自动同步'
    )
  }

  const handleBatchSetDays = (indices: number[], type: CarbDayType) => {
    setWeekPattern((prev) => {
      const next = [...prev]
      for (const idx of indices) {
        if (idx >= 0 && idx < 7) next[idx] = type
      }
      return next
    })
    pushToast(`已批量调整 ${indices.length} 天的碳日类型`, '周均热量缺口已实时更新')
  }

  const handleResetPattern = () => {
    setWeekPattern(
      profile.method === 'kaishengwang'
        ? DEFAULT_WEEK_PATTERN_KAISHENGWANG
        : DEFAULT_WEEK_PATTERN_TANCHENGYI
    )
    pushToast('已恢复推荐 7 天排布', undefined, 'info')
  }

  const handleChangeMealFood = (
    mealId: string,
    slot: keyof MealFoodSelection,
    foodId: string
  ) => {
    setMealSelections((prev) => ({
      ...prev,
      [mealId]: {
        ...(prev[mealId] ?? DEFAULT_MEAL_SELECTIONS[mealId]),
        [slot]: foodId,
      },
    }))
    pushToast('已更新食材搭配', '克数与热量误差已实时重算', 'info')
  }

  const handleToggleMealChecked = (mealId: string) => {
    setCheckedMealsByDay((prev) => {
      const current = prev[selectedDayIndex] ?? []
      const exists = current.includes(mealId)
      const next = exists ? current.filter((id) => id !== mealId) : [...current, mealId]
      return { ...prev, [selectedDayIndex]: next }
    })
    const mealName = mealResult.meals.find((m) => m.mealId === mealId)?.mealName ?? '该餐'
    const isNowChecked = !(checkedMealsByDay[selectedDayIndex] ?? []).includes(mealId)
    pushToast(
      isNowChecked ? `已完成 ${mealName} 打卡` : `已取消 ${mealName} 打卡`,
      undefined,
      isNowChecked ? 'success' : 'info'
    )
  }

  const handleSaveCustomTitle = (dayIndex: number, nextTitle: string) => {
    setCustomTrainingTitles((prev) => {
      const copy = { ...prev }
      if (!nextTitle) {
        delete copy[dayIndex]
      } else {
        copy[dayIndex] = nextTitle
      }
      return copy
    })
    if (nextTitle) {
      pushToast(`已更新${result.days[dayIndex]?.dayLabel}训练重点`, nextTitle)
    }
  }

  const handleResetAll = () => {
    setWeekPattern(
      profile.method === 'kaishengwang'
        ? DEFAULT_WEEK_PATTERN_KAISHENGWANG
        : DEFAULT_WEEK_PATTERN_TANCHENGYI
    )
    setMealSelections(DEFAULT_MEAL_SELECTIONS)
    setCustomTrainingTitles({})
    pushToast('已恢复默认排期与食材设置', undefined, 'info')
  }

  const handleCopySummary = async () => {
    const typeName = (t: CarbDayType) =>
      profile.method === 'tanchengyi'
        ? t === 'high'
          ? '极高碳日'
          : '极低碳日'
        : t === 'high'
        ? '高碳日'
        : t === 'medium'
        ? '中碳日'
        : '低碳日'

    const lines = [
      `【碳循环代谢舱 / ${profile.method === 'kaishengwang' ? '凯圣王标准模式' : '谭成义极速模式'}】`,
      `身体参数：${profile.gender === 'male' ? '男' : '女'} | ${profile.age}岁 | ${profile.heightCm}cm | ${profile.weightKg}kg | BMI ${result.metrics.bmi}`,
      `代谢基准：BMR ${result.metrics.bmr} kcal | TDEE ${result.metrics.tdee} kcal`,
      `周均摄入：${result.summary.avgCalories} kcal/天 | 日均${
        result.summary.avgDeltaVsTdee >= 0
          ? `缺口 ${result.summary.avgDeltaVsTdee}`
          : `盈余 +${Math.abs(result.summary.avgDeltaVsTdee)}`
      } kcal`,
      '',
      '【7天碳循环排期与训练有氧】',
      ...result.days.map(
        (d) =>
          `${d.dayLabel} [${typeName(d.carbType)}]：${d.calories} kcal（碳水 ${d.carbsG}g / 蛋白 ${d.proteinG}g / 脂肪 ${d.fatG}g）| 训练：${
            customTrainingTitles[d.dayIndex] || d.workout.focusMuscle
          }（${d.workout.strengthDuration}）| 有氧：${d.workout.cardioDuration}（心率 ${d.workout.targetHrMin}~${d.workout.targetHrMax} bpm）`
      ),
      '',
      `【${selectedDay.dayLabel}四餐参考食谱】`,
      ...mealResult.meals.map((m) => {
        const parts = [
          m.portions.carb ? `${m.portions.carb.food.name}${m.portions.carb.grams}g` : null,
          m.portions.protein ? `${m.portions.protein.food.name}${m.portions.protein.grams}g` : null,
          m.portions.fat ? `${m.portions.fat.food.name}${m.portions.fat.grams}g` : null,
          m.portions.veggie ? `${m.portions.veggie.food.name}${m.portions.veggie.grams}g` : null,
        ].filter(Boolean)
        return `${m.mealName} (${m.actualCalories} kcal)：${parts.join(' + ')}`
      }),
    ]

    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      pushToast(
        '已导出本周计划到剪贴板',
        `包含 7 天排期、训练有氧处方及${selectedDay.dayLabel}四餐克数`
      )
    } catch {
      pushToast('剪贴板权限受限', '请尝试在安全上下文下复制', 'warn')
    }
  }

  const handleApplyHealthSnapshot = (snap: AppleHealthSnapshot) => {
    setHealthSnapshot(snap)
    if (snap.weightKg !== undefined) {
      setProfile((prev) => ({ ...prev, weightKg: snap.weightKg! }))
    }
    if (snap.activeEnergyKcal !== undefined || snap.basalEnergyKcal !== undefined) {
      setUseHealthTdee(true)
    }
  }

  // #22 桌面端可拖拽调整双栏宽度
  const startResize = () => {
    resizingRef.current = true
    const onMove = (e: MouseEvent) => {
      if (!resizingRef.current) return
      const next = Math.min(460, Math.max(320, e.clientX - 24))
      setSidebarWidth(next)
    }
    const onUp = () => {
      resizingRef.current = false
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const checkedMealIds = checkedMealsByDay[selectedDayIndex] ?? []

  const dockItems: Array<{
    id: MobileTab
    label: string
    title: string
    icon: typeof Flame
    color: string
  }> = [
    { id: 'today', label: '摘要', title: '摘要', icon: Flame, color: '#92E82A' },
    { id: 'schedule', label: '碳循环', title: '碳循环排期', icon: CalendarBlank, color: '#00D9F5' },
    { id: 'meals', label: '饮食', title: '四餐食谱', icon: ForkKnife, color: '#FF9F0A' },
    { id: 'profile', label: '参数', title: '身体参数', icon: Sliders, color: '#FA114F' },
  ]

  const currentMobileTitle =
    dockItems.find((d) => d.id === mobileTab)?.title ?? '摘要'

  const renderSkeletonBlock = () => (
    <div className="skeleton-stack" aria-busy="true" aria-label="正在重算碳循环">
      <div className="skeleton-card h-260" />
      <div className="skeleton-card h-180" />
    </div>
  )

  return (
    <div className="app-shell">
      {/* 固定微粒胶片噪点层（不挂在滚动容器上） */}
      <div className="noise-overlay" aria-hidden="true" />

      {/* 桌面端悬浮玻璃岛导航 / 移动端极简单行 iOS 顶栏（绝不遮挡正文） */}
      {isMobileViewport ? (
        <header className="mobile-ios-header">
          <div className="mobile-ios-bar">
            <button
              type="button"
              className="mobile-mode-pill"
              onClick={() =>
                handleMethodSwitch(
                  profile.method === 'kaishengwang' ? 'tanchengyi' : 'kaishengwang'
                )
              }
              title="点按切换凯圣王或谭成义模式"
            >
              {profile.method === 'kaishengwang' ? '凯圣王' : '谭成义'}
            </button>

            <h1 className="mobile-ios-title">{currentMobileTitle}</h1>

            <div className="mobile-ios-right">
              <button
                type="button"
                className="mobile-icon-circle"
                onClick={() => setHealthModalOpen(true)}
                aria-label="Apple Health 同步"
              >
                <Heart size={16} color="#FA114F" weight="fill" />
              </button>
              <button
                type="button"
                className="mobile-icon-circle"
                onClick={() => setCommandOpen(true)}
                aria-label="快捷指令与菜单"
              >
                <Command size={16} color="#F5F5F7" />
              </button>
            </div>
          </div>
        </header>
      ) : (
        <header className="floating-nav-wrap">
          <nav className="floating-island" aria-label="主导航栏">
            <div className="brand">
              <div className="brand-mark" aria-hidden="true">
                <Sparkle size={18} color="#92E82A" weight="fill" />
              </div>
              <div>
                <h1 className="brand-title">碳循环代谢舱</h1>
                <p className="brand-sub">凯圣王碳循环与代谢营养工作台</p>
              </div>
            </div>

            <div className="topbar-actions">
              <AnimatedSegmentedControl
                layoutGroupId="method-seg"
                value={profile.method}
                onChange={handleMethodSwitch}
                options={[
                  { value: 'kaishengwang', label: '凯圣王标准' },
                  { value: 'tanchengyi', label: '谭成义极速' },
                ]}
              />

              <div className="expand-toolbar-wrap">
                <button
                  type="button"
                  className={`btn-ghost-pill ${toolbarOpen ? 'is-active' : ''}`}
                  onClick={() => setToolbarOpen((v) => !v)}
                  aria-expanded={toolbarOpen}
                >
                  <Toolbox size={15} />
                  <span>工具</span>
                </button>

                <AnimatePresence>
                  {toolbarOpen && (
                    <motion.div
                      initial={{ opacity: 0, width: 0, x: -8 }}
                      animate={{ opacity: 1, width: 'auto', x: 0 }}
                      exit={{ opacity: 0, width: 0, x: -8 }}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="expand-toolbar-tray"
                    >
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => {
                          setCommandOpen(true)
                          setToolbarOpen(false)
                        }}
                        title="快捷键 Cmd+K / Ctrl+K"
                      >
                        <Command size={14} />
                        <span>命令</span>
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => {
                          setHealthModalOpen(true)
                          setToolbarOpen(false)
                        }}
                      >
                        <Heart size={14} color="#FA114F" weight="fill" />
                        <span>健康同步</span>
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => {
                          setIosGuideOpen(true)
                          setToolbarOpen(false)
                        }}
                      >
                        <DeviceMobile size={14} color="#00D9F5" />
                        <span>iPhone 打开</span>
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => {
                          setFormulaOpen(true)
                          setToolbarOpen(false)
                        }}
                      >
                        <BookOpen size={14} />
                        <span>公式参考</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <MagneticButton
                variant="primary"
                onClick={handleCopySummary}
                trailingIcon={<ArrowRight size={13} weight="bold" />}
              >
                导出计划
              </MagneticButton>
            </div>
          </nav>
        </header>
      )}

      {/* 主体区域 */}
      {isMobileViewport ? (
        <main className="main-container mobile-view">
          {result.summary.belowBmrWarning && result.summary.warningMessage && (
            <div className="warning-banner" role="alert">
              <Warning size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{result.summary.warningMessage}</span>
            </div>
          )}

          {isSkeletonLoading ? (
            renderSkeletonBlock()
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={mobileTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
                className="dashboard-stack"
              >
                {mobileTab === 'today' && (
                  <>
                    <HeroOverview
                      metrics={result.metrics}
                      days={result.days}
                      selectedDayIndex={selectedDayIndex}
                      onSelectDay={setSelectedDayIndex}
                      selectedDay={selectedDay}
                      summary={result.summary}
                      method={profile.method}
                      maxDayCarbs={maxDayCarbs}
                      healthSnapshot={healthSnapshot}
                      useHealthTdee={useHealthTdee}
                      onToggleUseHealthTdee={setUseHealthTdee}
                      onOpenHealthModal={() => setHealthModalOpen(true)}
                    />
                    <WorkoutGuidanceCard
                      selectedDay={selectedDay}
                      age={profile.age}
                      method={profile.method}
                      customTitle={customTrainingTitles[selectedDay.dayIndex]}
                      onSaveCustomTitle={handleSaveCustomTitle}
                    />
                  </>
                )}

                {mobileTab === 'schedule' && (
                  <WeeklySchedule
                    days={result.days}
                    tdee={result.metrics.tdee}
                    selectedDayIndex={selectedDayIndex}
                    method={profile.method}
                    summary={result.summary}
                    batchMode={batchMode}
                    onToggleBatchMode={() => setBatchMode((v) => !v)}
                    onSelectDay={(idx) => setSelectedDayIndex(idx)}
                    onCycleDayType={handleCycleDayType}
                    onSetDayType={handleSetDayType}
                    onSwapDays={handleSwapDays}
                    onBatchSetDays={handleBatchSetDays}
                    onResetPattern={handleResetPattern}
                  />
                )}

                {mobileTab === 'meals' && (
                  <MealPlanSection
                    days={result.days}
                    selectedDayIndex={selectedDayIndex}
                    onSelectDay={setSelectedDayIndex}
                    selectedDay={selectedDay}
                    mealResult={mealResult}
                    selections={mealSelections}
                    checkedMealIds={checkedMealIds}
                    onToggleMealChecked={handleToggleMealChecked}
                    onChangeMealFood={handleChangeMealFood}
                    onResetMeals={() => {
                      setMealSelections(DEFAULT_MEAL_SELECTIONS)
                      pushToast('已恢复四餐默认食材', undefined, 'info')
                    }}
                  />
                )}

                {mobileTab === 'profile' && (
                  <>
                    <ProfilePanel
                      profile={profile}
                      metrics={result.metrics}
                      onChange={setProfile}
                    />
                    <div className="mobile-extra-actions">
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => setHealthModalOpen(true)}
                      >
                        <Heart size={16} color="#FA114F" weight="fill" />
                        Apple Health 快捷指令同步
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => setIosGuideOpen(true)}
                      >
                        <DeviceMobile size={16} color="#00D9F5" />
                        iPhone 全屏安装指南
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={() => setFormulaOpen(true)}
                      >
                        <BookOpen size={16} />
                        公式与开源借鉴
                      </button>
                      <button
                        type="button"
                        className="btn-ghost-pill"
                        onClick={handleCopySummary}
                      >
                        <Copy size={16} color="#92E82A" />
                        复制本周计划
                      </button>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </main>
      ) : (
        <main
          className="main-container desktop-split"
          style={{
            gridTemplateColumns: `${sidebarWidth}px 12px minmax(0, 1fr)`,
          }}
        >
          <ProfilePanel
            profile={profile}
            metrics={result.metrics}
            onChange={setProfile}
          />

          {/* #22 可调整分栏拖拽条 */}
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="调整左侧参数面板宽度"
            className="split-resizer"
            onMouseDown={startResize}
            title="左右拖拽调整左侧参数面板宽度"
          >
            <div className="split-resizer-pill" />
          </div>

          <div className="dashboard-stack">
            {result.summary.belowBmrWarning && result.summary.warningMessage && (
              <div className="warning-banner" role="alert">
                <Warning size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{result.summary.warningMessage}</span>
              </div>
            )}

            {isSkeletonLoading ? (
              renderSkeletonBlock()
            ) : (
              <>
                <HeroOverview
                  metrics={result.metrics}
                  days={result.days}
                  selectedDayIndex={selectedDayIndex}
                  onSelectDay={setSelectedDayIndex}
                  selectedDay={selectedDay}
                  summary={result.summary}
                  method={profile.method}
                  maxDayCarbs={maxDayCarbs}
                  healthSnapshot={healthSnapshot}
                  useHealthTdee={useHealthTdee}
                  onToggleUseHealthTdee={setUseHealthTdee}
                  onOpenHealthModal={() => setHealthModalOpen(true)}
                />

                <WeeklySchedule
                  days={result.days}
                  tdee={result.metrics.tdee}
                  selectedDayIndex={selectedDayIndex}
                  method={profile.method}
                  summary={result.summary}
                  batchMode={batchMode}
                  onToggleBatchMode={() => setBatchMode((v) => !v)}
                  onSelectDay={setSelectedDayIndex}
                  onCycleDayType={handleCycleDayType}
                  onSetDayType={handleSetDayType}
                  onSwapDays={handleSwapDays}
                  onBatchSetDays={handleBatchSetDays}
                  onResetPattern={handleResetPattern}
                />

                <WorkoutGuidanceCard
                  selectedDay={selectedDay}
                  age={profile.age}
                  method={profile.method}
                  customTitle={customTrainingTitles[selectedDay.dayIndex]}
                  onSaveCustomTitle={handleSaveCustomTitle}
                />

                <MealPlanSection
                  days={result.days}
                  selectedDayIndex={selectedDayIndex}
                  onSelectDay={setSelectedDayIndex}
                  selectedDay={selectedDay}
                  mealResult={mealResult}
                  selections={mealSelections}
                  checkedMealIds={checkedMealIds}
                  onToggleMealChecked={handleToggleMealChecked}
                  onChangeMealFood={handleChangeMealFood}
                  onResetMeals={() => {
                    setMealSelections(DEFAULT_MEAL_SELECTIONS)
                    pushToast('已恢复四餐默认食材', undefined, 'info')
                  }}
                />
              </>
            )}
          </div>
        </main>
      )}

      {/* #2 iOS 液态玻璃浮动胶囊 Dock（仅移动端显示） */}
      {isMobileViewport && (
        <div className="ios-bottom-dock-wrap">
          <nav className="ios-bottom-dock" aria-label="移动端视图切换">
            {dockItems.map((item) => {
              const Icon = item.icon
              const active = mobileTab === item.id
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  animate={{ scale: active ? 1.05 : 1 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                  className={`dock-item ${active ? 'active' : ''}`}
                  onClick={() => setMobileTab(item.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="ios-dock-pill"
                      className="dock-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <Icon
                    size={19}
                    weight={active ? 'fill' : 'regular'}
                    color={active ? item.color : '#98989D'}
                    style={{ position: 'relative', zIndex: 1 }}
                  />
                  <span className="dock-label">{item.label}</span>
                </motion.button>
              )
            })}
          </nav>
        </div>
      )}

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        method={profile.method}
        onSwitchMethod={handleMethodSwitch}
        onSelectBodyType={handleSelectBodyType}
        onSelectDay={(idx) => {
          setSelectedDayIndex(idx)
          if (isMobileViewport) setMobileTab('today')
          pushToast(`已切换至${result.days[idx]?.dayLabel}`, undefined, 'info')
        }}
        onToggleBatchMode={() => {
          setBatchMode((v) => !v)
          if (isMobileViewport) setMobileTab('schedule')
        }}
        onOpenFormula={() => setFormulaOpen(true)}
        onOpenIosGuide={() => setIosGuideOpen(true)}
        onOpenHealthSync={() => setHealthModalOpen(true)}
        onCopyPlan={handleCopySummary}
        onResetAll={handleResetAll}
      />

      <FormulaModal
        isOpen={formulaOpen}
        onClose={() => setFormulaOpen(false)}
        profile={profile}
        result={result}
      />

      <IosInstallModal
        open={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        lanUrl={lanUrl}
      />

      <AppleHealthModal
        open={healthModalOpen}
        onClose={() => setHealthModalOpen(false)}
        lanUrl={lanUrl}
        currentWeightKg={profile.weightKg}
        formulaBmr={result.metrics.bmr}
        formulaTdee={result.metrics.formulaTdee}
        healthSnapshot={healthSnapshot}
        useHealthTdee={useHealthTdee}
        onToggleUseHealthTdee={setUseHealthTdee}
        onApplySnapshot={handleApplyHealthSnapshot}
        onClearSnapshot={() => {
          setHealthSnapshot(null)
          setUseHealthTdee(false)
        }}
        onNotify={pushToast}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App
