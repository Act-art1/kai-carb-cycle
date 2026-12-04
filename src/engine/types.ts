export type Gender = 'male' | 'female'

export type BodyType = 'endomorph' | 'mesomorph' | 'ectomorph'

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active'

export type FitnessGoal = 'fat_loss' | 'recomp' | 'maintain' | 'lean_bulk'

export type DietMethod = 'kaishengwang' | 'tanchengyi'

export type CalibrationMode = 'smart_tdee' | 'raw_weight'

export type CarbDayType = 'high' | 'medium' | 'low'

export type CardioVerdict = 'avoid_long' | 'post_strength' | 'liss_primary' | 'rest_steps'

export interface WorkoutGuidance {
  focusMuscle: string
  strengthDuration: string
  strengthIntensity: string
  exercises: string[]
  cardioVerdict: CardioVerdict
  cardioBadge: string
  cardioDuration: string
  cardioType: string
  targetHrMin: number
  targetHrMax: number
  maxHr: number
  timingTip: string
}

export type FoodCategory = 'carb' | 'protein' | 'fat' | 'veggie'

export interface UserProfile {
  gender: Gender
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevel
  bodyType: BodyType
  proteinPerKg: number
  goal: FitnessGoal
  method: DietMethod
  calibrationMode: CalibrationMode
}

export interface AppleHealthSnapshot {
  syncedAt: string
  weightKg?: number
  bodyFatPct?: number
  activeEnergyKcal?: number
  basalEnergyKcal?: number
  steps?: number
  restingHr?: number
  source: 'shortcut_url' | 'clipboard_json' | 'simulated'
}

export interface TdeeBreakdown {
  bmr: number
  tdee: number
  formulaTdee: number
  isHealthCalibrated: boolean
  tef: number
  activityBurn: number
  activityFactor: number
  bmi: number
  bmiLabel: string
  waterMl: number
}

export interface DayPlan {
  dayIndex: number // 0 = 周一 ... 6 = 周日
  dayLabel: string
  shortLabel: string
  trainingLabel: string
  carbType: CarbDayType
  carbsG: number
  proteinG: number
  fatG: number
  calories: number
  carbCalories: number
  proteinCalories: number
  fatCalories: number
  carbPerKg: number
  proteinPerKg: number
  fatPerKg: number
  calorieDeltaVsTdee: number
  waterRecommendedMl: number
  workout: WorkoutGuidance
}

export interface WeeklySummary {
  totalCalories: number
  avgCalories: number
  avgDeltaVsTdee: number // 正值表示热量缺口，负值表示热量盈余
  estimatedWeeklyWeightChangeKg: number // 负值表示减重，正值表示增重
  totalCarbsG: number
  avgCarbsG: number
  totalProteinG: number
  totalFatG: number
  highDays: number
  mediumDays: number
  lowDays: number
  belowBmrWarning: boolean
  warningMessage: string | null
}

export interface CalculationResult {
  metrics: TdeeBreakdown
  days: DayPlan[]
  summary: WeeklySummary
}

export interface FoodItem {
  id: string
  name: string
  category: FoodCategory
  stateLabel: string // 生重 / 熟重 / 干重 / 成品
  caloriesPer100g: number
  carbsPer100g: number
  proteinPer100g: number
  fatPer100g: number
  unitNote?: string
  defaultStepG?: number
  minG?: number
  maxG?: number
  lowGi?: boolean
}

export interface MealFoodSelection {
  carbFoodId: string
  proteinFoodId: string
  fatFoodId: string
  veggieFoodId: string
}

export interface SolvedFoodPortion {
  food: FoodItem
  grams: number
  calories: number
  carbsG: number
  proteinG: number
  fatG: number
  extraNote?: string
}

export interface MealPlan {
  mealId: string
  mealName: string
  timeWindow: string
  purpose: string
  targetCarbsG: number
  targetProteinG: number
  targetFatG: number
  targetCalories: number
  actualCarbsG: number
  actualProteinG: number
  actualFatG: number
  actualCalories: number
  portions: {
    carb: SolvedFoodPortion | null
    protein: SolvedFoodPortion | null
    fat: SolvedFoodPortion | null
    veggie: SolvedFoodPortion | null
  }
}

export interface DailyMealPlanResult {
  meals: MealPlan[]
  totalActualCarbsG: number
  totalActualProteinG: number
  totalActualFatG: number
  totalActualCalories: number
  veggieTotalG: number
}
