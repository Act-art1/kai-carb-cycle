import { DEFAULT_MEAL_SELECTIONS, FOOD_MAP } from './foods'
import type {
  CarbDayType,
  DailyMealPlanResult,
  DayPlan,
  FoodItem,
  MealFoodSelection,
  MealPlan,
  SolvedFoodPortion,
} from './types'

interface MealTemplate {
  mealId: string
  mealName: string
  timeWindow: string
  purposeByDayType: Record<CarbDayType, string>
  carbRatioByDayType: Record<CarbDayType, number>
  proteinRatio: number
  fatRatioByDayType: Record<CarbDayType, number>
  veggieGrams: number
}

const MEAL_TEMPLATES: MealTemplate[] = [
  {
    mealId: 'breakfast',
    mealName: '早餐 / 启动代谢',
    timeWindow: '07:30 - 08:30',
    purposeByDayType: {
      high: '优质慢碳唤醒糖原，搭配全蛋稳定上午血糖',
      medium: '均衡蛋白与缓释碳水，支撑上午工作与训练准备',
      low: '压低碳水比例，以蛋类与坚果维持平稳饱腹感',
    },
    carbRatioByDayType: { high: 0.24, medium: 0.26, low: 0.30 },
    proteinRatio: 0.22,
    fatRatioByDayType: { high: 0.30, medium: 0.30, low: 0.32 },
    veggieGrams: 100,
  },
  {
    mealId: 'lunch',
    mealName: '午餐 / 核心供能',
    timeWindow: '12:00 - 13:00',
    purposeByDayType: {
      high: '高碳主力正餐，为下午大肌群训练储备充足肌糖原',
      medium: '标准“碳水+瘦肉+高纤蔬菜”黄金三角正餐',
      low: '主食减半，依靠高蛋白与高纤维绿叶菜压低饥饿感',
    },
    carbRatioByDayType: { high: 0.32, medium: 0.34, low: 0.35 },
    proteinRatio: 0.30,
    fatRatioByDayType: { high: 0.30, medium: 0.32, low: 0.34 },
    veggieGrams: 175,
  },
  {
    mealId: 'post_workout',
    mealName: '练后 / 下午加餐',
    timeWindow: '16:30 - 18:00',
    purposeByDayType: {
      high: '窗口期快速补碳 + 乳清蛋白，最大化肌肉合成与糖原超量恢复',
      medium: '训练后及时补充中等碳水与蛋白，防止肌肉分解',
      low: '休息/有氧日转为轻盈加餐，重点补充蛋白与少量优质脂肪',
    },
    carbRatioByDayType: { high: 0.30, medium: 0.25, low: 0.15 },
    proteinRatio: 0.23,
    fatRatioByDayType: { high: 0.15, medium: 0.13, low: 0.14 },
    veggieGrams: 75,
  },
  {
    mealId: 'dinner',
    mealName: '晚餐 / 夜间恢复',
    timeWindow: '19:30 - 20:30',
    purposeByDayType: {
      high: '适量补碳恢复夜间代谢，严格控制烹调油脂',
      medium: '适量低GI主食 + 高蛋白 + 足量深色绿叶蔬菜',
      low: '极简晚间碳水，用优质脂肪与瘦肉维持夜间脂肪动员',
    },
    carbRatioByDayType: { high: 0.14, medium: 0.15, low: 0.20 },
    proteinRatio: 0.25,
    fatRatioByDayType: { high: 0.25, medium: 0.25, low: 0.20 },
    veggieGrams: 175,
  },
]

function roundToStep(value: number, step: number): number {
  if (value <= 0) return 0
  return Math.max(0, Math.round(value / step) * step)
}

function buildPortion(food: FoodItem, grams: number): SolvedFoodPortion {
  const factor = grams / 100
  const carbsG = Math.round(food.carbsPer100g * factor * 10) / 10
  const proteinG = Math.round(food.proteinPer100g * factor * 10) / 10
  const fatG = Math.round(food.fatPer100g * factor * 10) / 10
  const calories = Math.round(food.caloriesPer100g * factor)

  let extraNote: string | undefined
  if (food.id === 'boiled_egg' && grams > 0) {
    const count = Math.round((grams / 50) * 10) / 10
    extraNote = `约 ${count} 个全蛋`
  } else if (food.id === 'whey_protein' && grams > 0) {
    const scoops = Math.round((grams / 30) * 10) / 10
    extraNote = `约 ${scoops} 勺`
  } else if (food.id === 'whole_wheat_bread' && grams > 0) {
    const slices = Math.round((grams / 35) * 10) / 10
    extraNote = `约 ${slices} 片`
  }

  return {
    food,
    grams,
    calories,
    carbsG,
    proteinG,
    fatG,
    extraNote,
  }
}

/**
 * 顺序宏观营养素反算求解器：
 * 1) 先根据本餐碳水目标算出主食克数，并扣减主食自身附带的蛋白质与脂肪；
 * 2) 再根据剩余蛋白需求算出主蛋白食材克数，并扣减其附带脂肪与碳水；
 * 3) 若剩余脂肪 >= 2g，用优质脂肪源补足；
 * 4) 加上绿叶蔬菜建议克数，保证贴近凯圣王“每日 300~500g 蔬菜”实操建议。
 */
export function generateDailyMealPlan(
  day: DayPlan,
  customSelections?: Record<string, MealFoodSelection>
): DailyMealPlanResult {
  const selections = customSelections ?? DEFAULT_MEAL_SELECTIONS
  const meals: MealPlan[] = []

  let totalActualCarbsG = 0
  let totalActualProteinG = 0
  let totalActualFatG = 0
  let totalActualCalories = 0
  let veggieTotalG = 0

  for (const tpl of MEAL_TEMPLATES) {
    const sel = selections[tpl.mealId] ?? DEFAULT_MEAL_SELECTIONS[tpl.mealId]
    const carbFood = FOOD_MAP[sel.carbFoodId] ?? FOOD_MAP.brown_rice_cooked
    const proteinFood = FOOD_MAP[sel.proteinFoodId] ?? FOOD_MAP.chicken_breast_cooked
    const fatFood = FOOD_MAP[sel.fatFoodId] ?? FOOD_MAP.olive_oil
    const veggieFood = FOOD_MAP[sel.veggieFoodId] ?? FOOD_MAP.broccoli

    const targetCarbsG = Math.round(day.carbsG * tpl.carbRatioByDayType[day.carbType])
    const targetProteinG = Math.round(day.proteinG * tpl.proteinRatio)
    const targetFatG = Math.round(day.fatG * tpl.fatRatioByDayType[day.carbType])
    const targetCalories = targetCarbsG * 4 + targetProteinG * 4 + targetFatG * 9

    // 1. 求解碳水主食
    let carbPortion: SolvedFoodPortion | null = null
    if (targetCarbsG >= 5 && carbFood.carbsPer100g > 0) {
      const rawG = (targetCarbsG / carbFood.carbsPer100g) * 100
      const grams = roundToStep(rawG, carbFood.defaultStepG ?? 5)
      if (grams > 0) {
        carbPortion = buildPortion(carbFood, grams)
      }
    }

    const remainingProtein = Math.max(
      0,
      targetProteinG - (carbPortion?.proteinG ?? 0)
    )
    const remainingFatAfterCarb = Math.max(
      0,
      targetFatG - (carbPortion?.fatG ?? 0)
    )

    // 2. 求解蛋白食材
    let proteinPortion: SolvedFoodPortion | null = null
    if (remainingProtein >= 3 && proteinFood.proteinPer100g > 0) {
      const rawG = (remainingProtein / proteinFood.proteinPer100g) * 100
      const grams = roundToStep(rawG, proteinFood.defaultStepG ?? 5)
      if (grams > 0) {
        proteinPortion = buildPortion(proteinFood, grams)
      }
    }

    const remainingFat = Math.max(
      0,
      remainingFatAfterCarb - (proteinPortion?.fatG ?? 0)
    )

    // 3. 求解脂肪来源（如全蛋/三文鱼已覆盖脂肪，则可能无需额外加油脂）
    let fatPortion: SolvedFoodPortion | null = null
    if (remainingFat >= 1.5 && fatFood.fatPer100g > 0) {
      const rawG = (remainingFat / fatFood.fatPer100g) * 100
      const grams = roundToStep(rawG, fatFood.defaultStepG ?? 2)
      if (grams > 0) {
        fatPortion = buildPortion(fatFood, grams)
      }
    }

    // 4. 蔬菜（按凯圣王实操，绿叶蔬菜主用于提供纤维与饱腹感）
    const veggiePortion = buildPortion(veggieFood, tpl.veggieGrams)

    const coreParts = [carbPortion, proteinPortion, fatPortion].filter(
      Boolean
    ) as SolvedFoodPortion[]

    const actualCarbsG = Math.round(
      coreParts.reduce((s, p) => s + p.carbsG, 0)
    )
    const actualProteinG = Math.round(
      coreParts.reduce((s, p) => s + p.proteinG, 0)
    )
    const actualFatG = Math.round(
      coreParts.reduce((s, p) => s + p.fatG, 0)
    )
    const actualCalories =
      coreParts.reduce((s, p) => s + p.calories, 0) + veggiePortion.calories

    totalActualCarbsG += actualCarbsG
    totalActualProteinG += actualProteinG
    totalActualFatG += actualFatG
    totalActualCalories += actualCalories
    veggieTotalG += veggiePortion.grams

    meals.push({
      mealId: tpl.mealId,
      mealName: tpl.mealName,
      timeWindow: tpl.timeWindow,
      purpose: tpl.purposeByDayType[day.carbType],
      targetCarbsG,
      targetProteinG,
      targetFatG,
      targetCalories,
      actualCarbsG,
      actualProteinG,
      actualFatG,
      actualCalories,
      portions: {
        carb: carbPortion,
        protein: proteinPortion,
        fat: fatPortion,
        veggie: veggiePortion,
      },
    })
  }

  return {
    meals,
    totalActualCarbsG,
    totalActualProteinG,
    totalActualFatG,
    totalActualCalories,
    veggieTotalG,
  }
}
