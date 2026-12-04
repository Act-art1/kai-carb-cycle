import type {
  ActivityLevel,
  AppleHealthSnapshot,
  BodyType,
  CalculationResult,
  CarbDayType,
  DayPlan,
  DietMethod,
  FitnessGoal,
  TdeeBreakdown,
  UserProfile,
  WorkoutGuidance,
} from './types'

export const DAY_META = [
  { dayIndex: 0, dayLabel: '周一', shortLabel: '一', defaultTraining: '练腿日（大肌群）' },
  { dayIndex: 1, dayLabel: '周二', shortLabel: '二', defaultTraining: '胸肩训练' },
  { dayIndex: 2, dayLabel: '周三', shortLabel: '三', defaultTraining: '休息 / 轻有氧' },
  { dayIndex: 3, dayLabel: '周四', shortLabel: '四', defaultTraining: '背部训练' },
  { dayIndex: 4, dayLabel: '周五', shortLabel: '五', defaultTraining: '下肢 / 复合训练' },
  { dayIndex: 5, dayLabel: '周六', shortLabel: '六', defaultTraining: '手臂 / 核心有氧' },
  { dayIndex: 6, dayLabel: '周日', shortLabel: '日', defaultTraining: '完全休息恢复' },
] as const

export const DEFAULT_WEEK_PATTERN_KAISHENGWANG: CarbDayType[] = [
  'high',   // 周一 练腿
  'medium', // 周二 胸肩
  'low',    // 周三 休息
  'medium', // 周四 背
  'high',   // 周五 下肢/复合
  'medium', // 周六 手臂/有氧
  'low',    // 周日 休息
]

// 谭成义模式：4天极低碳 + 1天极高碳循环映射至7天（周四/周日可按周期错峰，默认周五为极高碳日）
export const DEFAULT_WEEK_PATTERN_TANCHENGYI: CarbDayType[] = [
  'low',
  'low',
  'low',
  'low',
  'high',
  'low',
  'low',
]

export const ACTIVITY_OPTIONS: Array<{
  value: ActivityLevel
  label: string
  desc: string
  factor: number
}> = [
  { value: 'sedentary', label: '久坐少动', desc: '办公室工作，几乎无运动', factor: 1.2 },
  { value: 'light', label: '轻度活动', desc: '每周 1~2 次轻量训练', factor: 1.375 },
  { value: 'moderate', label: '中度规律', desc: '每周 3~4 次力量或有氧', factor: 1.55 },
  { value: 'active', label: '高频训练', desc: '每周 5~6 次系统力量训练', factor: 1.725 },
  { value: 'very_active', label: '高强度双练', desc: '每日高强度训练或体力工作', factor: 1.9 },
]

export const BODY_TYPE_OPTIONS: Array<{
  value: BodyType
  label: string
  desc: string
  kaiCarbPerKg: number
  kaiFatPerKg: number
}> = [
  {
    value: 'endomorph',
    label: '内胚型（易胖）',
    desc: '喝水易囤脂，碳水起跳 2g/kg',
    kaiCarbPerKg: 2.0,
    kaiFatPerKg: 0.8,
  },
  {
    value: 'mesomorph',
    label: '中胚型（均衡）',
    desc: '肌脂比例协调，碳水起跳 2.5g/kg',
    kaiCarbPerKg: 2.5,
    kaiFatPerKg: 0.85,
  },
  {
    value: 'ectomorph',
    label: '外胚型（易瘦）',
    desc: '代谢偏快不易胖，碳水起跳 3g/kg',
    kaiCarbPerKg: 3.0,
    kaiFatPerKg: 1.0,
  },
]

export const GOAL_OPTIONS: Array<{
  value: FitnessGoal
  label: string
  desc: string
  dailyCalorieDelta: number // 负值为缺口，正值为盈余
}> = [
  { value: 'fat_loss', label: '稳健减脂', desc: '日均缺口 ~450 kcal，保肌减脂', dailyCalorieDelta: -450 },
  { value: 'recomp', label: '温和塑形', desc: '日均缺口 ~250 kcal，提线条感', dailyCalorieDelta: -250 },
  { value: 'maintain', label: '代谢维持', desc: '收支平衡，保持体脂与力量', dailyCalorieDelta: 0 },
  { value: 'lean_bulk', label: '干净增肌', desc: '日均盈余 ~250 kcal，控制体脂', dailyCalorieDelta: 250 },
]

export const DEFAULT_USER_PROFILE: UserProfile = {
  gender: 'male',
  age: 27,
  heightCm: 175,
  weightKg: 72,
  activityLevel: 'moderate',
  bodyType: 'endomorph',
  proteinPerKg: 1.5,
  goal: 'fat_loss',
  method: 'kaishengwang',
  calibrationMode: 'smart_tdee',
}

export function getBmiStatus(bmi: number): string {
  if (bmi < 18.5) return '偏瘦'
  if (bmi < 24.0) return '标准'
  if (bmi < 28.0) return '超重'
  return '肥胖'
}

export function calculateBmrAndTdee(
  profile: UserProfile,
  healthSnapshot?: AppleHealthSnapshot | null,
  useHealthTdee = true
): TdeeBreakdown {
  const { gender, age, heightCm, weightKg, activityLevel } = profile
  const genderOffset = gender === 'male' ? 5 : -161
  const rawBmr = 10 * weightKg + 6.25 * heightCm - 5 * age + genderOffset
  const formulaBmr = Math.max(800, Math.round(rawBmr))

  const activityMeta =
    ACTIVITY_OPTIONS.find((o) => o.value === activityLevel) ?? ACTIVITY_OPTIONS[2]
  const formulaTdee = Math.round(formulaBmr * activityMeta.factor)

  let bmr = formulaBmr
  let tdee = formulaTdee
  let tef = Math.round(formulaTdee * 0.1)
  let activityBurn = Math.max(0, formulaTdee - formulaBmr - tef)
  let isHealthCalibrated = false

  if (
    useHealthTdee &&
    healthSnapshot &&
    (healthSnapshot.activeEnergyKcal !== undefined ||
      healthSnapshot.basalEnergyKcal !== undefined)
  ) {
    isHealthCalibrated = true
    bmr =
      healthSnapshot.basalEnergyKcal !== undefined
        ? Math.round(healthSnapshot.basalEnergyKcal)
        : formulaBmr

    if (
      healthSnapshot.basalEnergyKcal !== undefined &&
      healthSnapshot.activeEnergyKcal !== undefined
    ) {
      activityBurn = Math.round(healthSnapshot.activeEnergyKcal)
      tdee = Math.max(bmr, Math.round(bmr + activityBurn))
      tef = Math.round(tdee * 0.08)
      activityBurn = Math.max(0, tdee - bmr - tef)
    } else if (healthSnapshot.activeEnergyKcal !== undefined) {
      const active = Math.round(healthSnapshot.activeEnergyKcal)
      tef = Math.round((bmr + active) * 0.1)
      tdee = Math.round(bmr + active + tef)
      activityBurn = active
    } else {
      tdee = Math.round(bmr * activityMeta.factor)
      tef = Math.round(tdee * 0.1)
      activityBurn = Math.max(0, tdee - bmr - tef)
    }
  }

  const heightM = Math.max(1.2, heightCm / 100)
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10
  const waterMl = Math.round(weightKg * 38)

  return {
    bmr,
    tdee,
    formulaTdee,
    isHealthCalibrated,
    tef,
    activityBurn,
    activityFactor: activityMeta.factor,
    bmi,
    bmiLabel: getBmiStatus(bmi),
    waterMl,
  }
}

export function buildWorkoutGuidance(
  dayIndex: number,
  carbType: CarbDayType,
  method: DietMethod,
  age: number
): WorkoutGuidance {
  const maxHr = Math.max(150, 220 - age)
  const hrPct = (pct: number) => Math.round(maxHr * pct)

  if (method === 'tanchengyi') {
    if (carbType === 'high') {
      return {
        focusMuscle: '大肌群练腿 / 重启代谢',
        strengthDuration: '55~65 分钟',
        strengthIntensity: '高强度大重量复合动作，充分利用极高碳水冲击肌糖原消耗',
        exercises: ['杠铃深蹲', '倒蹬机腿举', '罗马尼亚硬拉', '负重箭步蹲'],
        cardioVerdict: 'avoid_long',
        cardioBadge: '不做长有氧，专注力量与补碳',
        cardioDuration: '0 分钟（最多 10 分钟拉伸走步）',
        cardioType: '专注无氧抗阻与糖原超量恢复，切勿再用长有氧耗空糖原',
        targetHrMin: hrPct(0.55),
        targetHrMax: hrPct(0.63),
        maxHr,
        timingTip:
          '极高碳日全天脂肪必须严格 < 20g，50%~60% 干净低 GI 碳水集中在练前 1.5 小时与练后 1 小时摄入。',
      }
    }

    const isRest = dayIndex === 2 || dayIndex === 6
    return {
      focusMuscle: isRest ? '低强度有氧 / 核心恢复' : '常规抗阻保肌训练（中等重量）',
      strengthDuration: isRest ? '15 分钟核心激活' : '40~50 分钟',
      strengthIntensity: isRest
        ? '以动态拉伸和低冲击稳态燃脂为主'
        : '维持中等重量 8~12 RM 保肌即可，糖原偏低不强冲极限重量',
      exercises: isRest
        ? ['平板支撑', '死虫式核心', '泡沫轴筋膜放松']
        : ['哑铃卧推', '高位下拉', '哑铃侧平举', '绳索下压'],
      cardioVerdict: 'liss_primary',
      cardioBadge: '推荐 30~40 分钟稳态有氧',
      cardioDuration: '30~40 分钟',
      cardioType: '坡度 8~10 爬坡快走或椭圆机（严禁 HIIT 冲刺，防止低血糖头晕）',
      targetHrMin: hrPct(0.6),
      targetHrMax: hrPct(0.68),
      maxHr,
      timingTip:
        '极低碳日以脂肪动员供能为主，训练前 30 分钟可喝黑咖啡提神，全天多补水及少量食盐电解质。',
    }
  }

  // 凯圣王模式
  if (carbType === 'high') {
    const isLegDay = dayIndex === 0 || dayIndex === 4
    return {
      focusMuscle: isLegDay ? '练腿日（大肌群主导）' : '练背日 / 薄弱大肌群突破',
      strengthDuration: '55~70 分钟',
      strengthIntensity: '高容量复合动作为主，依靠高碳水支撑大重量输出与肌肉泵感',
      exercises: isLegDay
        ? ['杠铃深蹲', '腿举机', '罗马尼亚硬拉', '坐姿腿屈伸']
        : ['传统硬拉 / 杠铃划船', '宽握引体向上', '高位下拉', '面拉'],
      cardioVerdict: 'avoid_long',
      cardioBadge: '力量为主 / 最多 15 分钟缓坡',
      cardioDuration: '0~15 分钟（可选）',
      cardioType:
        '一般不加长有氧；若体脂偏高急需扩大缺口，可在力量后做 15 分钟低强度爬坡走帮助血糖入肌',
      targetHrMin: hrPct(0.58),
      targetHrMax: hrPct(0.65),
      maxHr,
      timingTip:
        '把当日约 55% 碳水安排在练前 1.5 小时（慢碳）和练后 1 小时（偏快碳），次日体重涨 0.5~1kg 属正常肌糖原储水。',
    }
  }

  if (carbType === 'medium') {
    const mediumPlan =
      dayIndex === 1
        ? {
            focusMuscle: '练胸与肱三头肌',
            exercises: ['平板杠铃/哑铃卧推', '上斜哑铃卧推', '蝴蝶机夹胸', '绳索下压'],
          }
        : dayIndex === 3
        ? {
            focusMuscle: '练背与三角肌后束',
            exercises: ['高位下拉', '坐姿绳索划船', '单臂哑铃划船', '俯身飞鸟'],
          }
        : {
            focusMuscle: '练肩与手臂 + 核心',
            exercises: ['坐姿哑铃推举', '哑铃侧平举', '哑铃二头弯举', '悬垂举腿'],
          }

    return {
      focusMuscle: mediumPlan.focusMuscle,
      strengthDuration: '45~60 分钟',
      strengthIntensity: '标准分化训练（8~12 RM），保持动作质量与组间休息 60~90 秒',
      exercises: mediumPlan.exercises,
      cardioVerdict: 'post_strength',
      cardioBadge: '力量后加 20~30 分钟有氧',
      cardioDuration: '20~30 分钟',
      cardioType: '跑步机爬坡（坡度 8~12 / 速度 4.2）、椭圆机或单车，微喘但能正常说话',
      targetHrMin: hrPct(0.62),
      targetHrMax: hrPct(0.72),
      maxHr,
      timingTip:
        '严格遵循“先力量 45~60 分钟，后有氧 20~30 分钟”顺序，避免先做有氧耗尽力量表现。',
    }
  }

  // 低碳日
  const isFullRest = dayIndex === 6
  if (isFullRest) {
    return {
      focusMuscle: '完全休息恢复（非训练日）',
      strengthDuration: '0 分钟力量（可选 15 分钟拉伸）',
      strengthIntensity: '给中枢神经与关节充分修复时间，不安排重训',
      exercises: ['全身静态拉伸', '泡沫轴滚压', '户外轻松散步'],
      cardioVerdict: 'rest_steps',
      cardioBadge: '休息恢复 / 日步数 8,000~10,000 步',
      cardioDuration: '30 分钟轻松散步（或累积 8,000~10,000 步）',
      cardioType: '非正式高强度运动，靠日常步行保持基础热量活动消耗即可',
      targetHrMin: hrPct(0.54),
      targetHrMax: hrPct(0.62),
      maxHr,
      timingTip:
        '低碳休息日糖原消耗慢，主食减量且晚餐控碳水，用优质脂肪与绿叶菜维持平稳饱腹。',
    }
  }

  return {
    focusMuscle: '纯有氧燃脂 / 核心塑形',
    strengthDuration: '15~20 分钟核心或小肌群',
    strengthIntensity: '糖原储备低，只做腹部核心或轻量小肌群维持，勿冲大重量',
    exercises: ['卷腹 / 俄罗斯转体', '平板支撑', '轻重量侧平举（可选）'],
    cardioVerdict: 'liss_primary',
    cardioBadge: '推荐 30~45 分钟稳态有氧',
    cardioDuration: '30~45 分钟',
    cardioType: '空腹快走、坡度爬坡或恒速椭圆机（切忌高强度 HIIT，防止掉肌肉与头晕）',
    targetHrMin: hrPct(0.6),
    targetHrMax: hrPct(0.68),
    maxHr,
    timingTip:
      '低碳日做 30~45 分钟低强度稳态有氧脂肪供能比例最高；注意额外多喝 400ml 水并保留正常菜盐。',
  }
}

export function getTrainingLabelForDay(
  dayIndex: number,
  carbType: CarbDayType,
  method: DietMethod
): string {
  return buildWorkoutGuidance(dayIndex, carbType, method, 27).focusMuscle
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

/**
 * 凯圣王模式日权重：
 * 源于 RalapIT/fat-loss-coach：高碳(2天)=周总量*50%，中碳(3天)=35%，低碳(2天)=15%
 * 换算为单日相对权重：
 *   wHigh = 0.50 / 2 = 0.2500 -> ×7 = 1.7500
 *   wMed  = 0.35 / 3 = 0.1167 -> ×7 = 0.8167
 *   wLow  = 0.15 / 2 = 0.0750 -> ×7 = 0.5250
 * 当 2高3中2低 时，总权重恰好 = 2*1.75 + 3*0.8167 + 2*0.525 = 7.000
 */
const KAI_DAY_WEIGHTS: Record<CarbDayType, number> = {
  high: 1.75,
  medium: 0.8167,
  low: 0.525,
}

// 智能 TDEE 校准模式下，兼顾凯圣王“高低碳日总热量差控制在 500 kcal 以内”的实操原则：
// 2 高碳 + 3 中碳 + 2 低碳 时，加权和 = 2*1.32 + 3*1.00 + 2*0.68 = 7.00
const SMART_CARB_WEIGHTS: Record<CarbDayType, number> = {
  high: 1.32,
  medium: 1.0,
  low: 0.68,
}

export function calculateCarbCyclePlan(
  profile: UserProfile,
  weekPattern: CarbDayType[],
  healthSnapshot?: AppleHealthSnapshot | null,
  useHealthTdee = true
): CalculationResult {
  const safePattern: CarbDayType[] =
    weekPattern.length === 7 ? weekPattern : DEFAULT_WEEK_PATTERN_KAISHENGWANG
  const metrics = calculateBmrAndTdee(profile, healthSnapshot, useHealthTdee)
  const { weightKg, bodyType, proteinPerKg, goal, method, calibrationMode } = profile
  const bodyMeta =
    BODY_TYPE_OPTIONS.find((b) => b.value === bodyType) ?? BODY_TYPE_OPTIONS[0]
  const goalMeta = GOAL_OPTIONS.find((g) => g.value === goal) ?? GOAL_OPTIONS[0]

  const days: DayPlan[] = []
  let belowBmrWarning = false
  let warningMessage: string | null = null

  if (method === 'tanchengyi') {
    // 谭成义极速碳循环（参考 RalapIT/fat-loss-coach 方案 B）
    for (let i = 0; i < 7; i++) {
      const rawType = safePattern[i]
      // 谭成义模式仅包含极高碳(high)与极低碳(low)，若用户保留medium则按low处理
      const effectiveType: CarbDayType = rawType === 'high' ? 'high' : 'low'
      const carbsG =
        effectiveType === 'high'
          ? Math.round(weightKg * 4.5)
          : Math.max(20, Math.round(weightKg * 0.5))
      const proteinG =
        effectiveType === 'high'
          ? Math.round(weightKg * 1.0)
          : Math.round(weightKg * Math.max(1.5, proteinPerKg))
      const fatG =
        effectiveType === 'high'
          ? Math.min(20, Math.max(12, Math.round(weightKg * 0.25)))
          : Math.round(weightKg * 0.8)

      const carbCalories = carbsG * 4
      const proteinCalories = proteinG * 4
      const fatCalories = fatG * 9
      const calories = carbCalories + proteinCalories + fatCalories

      const workout = buildWorkoutGuidance(i, effectiveType, method, profile.age)
      days.push({
        dayIndex: i,
        dayLabel: DAY_META[i].dayLabel,
        shortLabel: DAY_META[i].shortLabel,
        trainingLabel: workout.focusMuscle,
        carbType: effectiveType,
        carbsG,
        proteinG,
        fatG,
        calories,
        carbCalories,
        proteinCalories,
        fatCalories,
        carbPerKg: Math.round((carbsG / weightKg) * 100) / 100,
        proteinPerKg: Math.round((proteinG / weightKg) * 100) / 100,
        fatPerKg: Math.round((fatG / weightKg) * 100) / 100,
        calorieDeltaVsTdee: calories - metrics.tdee,
        waterRecommendedMl:
          effectiveType === 'low' ? metrics.waterMl + 500 : metrics.waterMl,
        workout,
      })
    }
  } else if (calibrationMode === 'raw_weight') {
    // 原版纯体重公式（凯圣王基础版：碳水=2/2.5/3 g/kg，周总量按50%/35%/15%分配）
    const weeklyCarbsTarget = weightKg * bodyMeta.kaiCarbPerKg * 7
    const totalWeight = safePattern.reduce((sum, t) => sum + KAI_DAY_WEIGHTS[t], 0) || 7
    const fixedProteinG = Math.round(weightKg * proteinPerKg)

    const fatMultiplier: Record<CarbDayType, number> = {
      high: 0.78,
      medium: 1.0,
      low: 1.15,
    }

    for (let i = 0; i < 7; i++) {
      const carbType = safePattern[i]
      const rawCarbs = (weeklyCarbsTarget * KAI_DAY_WEIGHTS[carbType]) / totalWeight
      const carbsG = Math.max(Math.round(weightKg * 0.8), Math.round(rawCarbs))
      const proteinG = fixedProteinG
      const fatG = clamp(
        Math.round(weightKg * bodyMeta.kaiFatPerKg * fatMultiplier[carbType]),
        28,
        125
      )

      const carbCalories = carbsG * 4
      const proteinCalories = proteinG * 4
      const fatCalories = fatG * 9
      const calories = carbCalories + proteinCalories + fatCalories

      const workout = buildWorkoutGuidance(i, carbType, method, profile.age)
      days.push({
        dayIndex: i,
        dayLabel: DAY_META[i].dayLabel,
        shortLabel: DAY_META[i].shortLabel,
        trainingLabel: workout.focusMuscle,
        carbType,
        carbsG,
        proteinG,
        fatG,
        calories,
        carbCalories,
        proteinCalories,
        fatCalories,
        carbPerKg: Math.round((carbsG / weightKg) * 100) / 100,
        proteinPerKg: Math.round((proteinG / weightKg) * 100) / 100,
        fatPerKg: Math.round((fatG / weightKg) * 100) / 100,
        calorieDeltaVsTdee: calories - metrics.tdee,
        waterRecommendedMl: carbType === 'low' ? metrics.waterMl + 400 : metrics.waterMl,
        workout,
      })
    }
  } else {
    // 智能 TDEE 校准模式（融合 Mifflin-St Jeor TDEE 与凯圣王 50/35/15 周期分配）
    const targetAvgDailyCal = Math.max(
      Math.round(metrics.bmr * 1.02),
      metrics.tdee + goalMeta.dailyCalorieDelta
    )
    const weeklyCalorieBudget = targetAvgDailyCal * 7
    const fixedProteinG = Math.round(weightKg * proteinPerKg)

    // 碳脂反比：高碳日压低脂肪防止碳脂同高，低碳日适当补脂保护激素与总热量不崩
    const fatMultiplier: Record<CarbDayType, number> = {
      high: 0.65,
      medium: 1.0,
      low: 1.25,
    }
    const baseFatPerKg =
      bodyType === 'endomorph' ? 0.85 : bodyType === 'mesomorph' ? 0.88 : 0.95

    const dailyFats = safePattern.map((t) =>
      clamp(Math.round(weightKg * baseFatPerKg * fatMultiplier[t]), 28, 130)
    )
    const weeklyProteinAndFatCal =
      fixedProteinG * 4 * 7 + dailyFats.reduce((s, f) => s + f * 9, 0)

    const minWeeklyCarbsG = Math.round(weightKg * 1.1 * 7)
    const weeklyCarbBudgetG = Math.max(
      minWeeklyCarbsG,
      Math.round((weeklyCalorieBudget - weeklyProteinAndFatCal) / 4)
    )

    const totalWeight = safePattern.reduce((sum, t) => sum + SMART_CARB_WEIGHTS[t], 0) || 7

    for (let i = 0; i < 7; i++) {
      const carbType = safePattern[i]
      const carbsG = Math.max(
        Math.round(weightKg * 0.7),
        Math.round((weeklyCarbBudgetG * SMART_CARB_WEIGHTS[carbType]) / totalWeight)
      )
      const proteinG = fixedProteinG
      const fatG = dailyFats[i]

      const carbCalories = carbsG * 4
      const proteinCalories = proteinG * 4
      const fatCalories = fatG * 9
      const calories = carbCalories + proteinCalories + fatCalories

      const workout = buildWorkoutGuidance(i, carbType, method, profile.age)
      days.push({
        dayIndex: i,
        dayLabel: DAY_META[i].dayLabel,
        shortLabel: DAY_META[i].shortLabel,
        trainingLabel: workout.focusMuscle,
        carbType,
        carbsG,
        proteinG,
        fatG,
        calories,
        carbCalories,
        proteinCalories,
        fatCalories,
        carbPerKg: Math.round((carbsG / weightKg) * 100) / 100,
        proteinPerKg: Math.round((proteinG / weightKg) * 100) / 100,
        fatPerKg: Math.round((fatG / weightKg) * 100) / 100,
        calorieDeltaVsTdee: calories - metrics.tdee,
        waterRecommendedMl: carbType === 'low' ? metrics.waterMl + 400 : metrics.waterMl,
        workout,
      })
    }
  }

  const totalCalories = days.reduce((s, d) => s + d.calories, 0)
  const avgCalories = Math.round(totalCalories / 7)
  const avgDeltaVsTdee = metrics.tdee - avgCalories // 正数=每日制造缺口
  const estimatedWeeklyWeightChangeKg =
    Math.round(((-avgDeltaVsTdee * 7) / 7700) * 100) / 100

  const totalCarbsG = days.reduce((s, d) => s + d.carbsG, 0)
  const totalProteinG = days.reduce((s, d) => s + d.proteinG, 0)
  const totalFatG = days.reduce((s, d) => s + d.fatG, 0)

  const highDays = days.filter((d) => d.carbType === 'high').length
  const mediumDays = days.filter((d) => d.carbType === 'medium').length
  const lowDays = days.filter((d) => d.carbType === 'low').length

  if (avgCalories < metrics.bmr * 0.95) {
    belowBmrWarning = true
    warningMessage = `当前周均热量 (${avgCalories} kcal) 低于基础代谢 BMR (${metrics.bmr} kcal)，长期执行易导致代谢下降，建议切换为“智能 TDEE 校准”或适当增加日常活动/碳水基数。`
  } else if (method === 'tanchengyi' && highDays === 0) {
    belowBmrWarning = true
    warningMessage = '谭成义极速模式建议至少安排 1 天极高碳日用于糖原回补与代谢重启。'
  }

  return {
    metrics,
    days,
    summary: {
      totalCalories,
      avgCalories,
      avgDeltaVsTdee,
      estimatedWeeklyWeightChangeKg,
      totalCarbsG,
      avgCarbsG: Math.round(totalCarbsG / 7),
      totalProteinG,
      totalFatG,
      highDays,
      mediumDays,
      lowDays,
      belowBmrWarning,
      warningMessage,
    },
  }
}
