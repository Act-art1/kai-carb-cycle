import {
  ArrowClockwise,
  CaretDown,
  CheckCircle,
  Circle,
  ForkKnife,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { FOOD_MAP, FOODS_BY_CATEGORY } from '../engine/foods'
import type {
  DailyMealPlanResult,
  DayPlan,
  FoodItem,
  MealFoodSelection,
} from '../engine/types'
import { AnimatedNumber, SpotlightCard } from './interactions/MotionPrimitives'

interface MealPlanSectionProps {
  selectedDay: DayPlan
  mealResult: DailyMealPlanResult
  selections: Record<string, MealFoodSelection>
  checkedMealIds: string[]
  onToggleMealChecked: (mealId: string) => void
  onChangeMealFood: (
    mealId: string,
    slot: keyof MealFoodSelection,
    foodId: string
  ) => void
  onResetMeals: () => void
}

const KAI_PRACTICAL_TIPS = [
  {
    id: 'net-carbs',
    title: '1. 算的是纯碳水，不是米饭重',
    summary: '100g 熟米饭仅含约 25.6g 碳水',
    detail:
      '很多新手把“每日 200g 碳水”当成吃 200g 米饭。实际上 100g 熟大米饭只有约 25.6g 碳水、100g 熟红薯约 23.1g。本页面已经按《中国食物成分表第6版》直接反算出了真实称重克数，照着厨房秤称量即可。',
  },
  {
    id: 'clean-high',
    title: '2. 高碳日不是放纵欺骗餐',
    summary: '高碳日必须同步严格压低油脂',
    detail:
      '凯圣王体系强调高碳日依然是干净饮食（Clean Diet）。高碳水应该来自糙米、红薯、燕麦、全麦面包等优质碳水，如果去吃炸鸡火锅奶茶，就会出现“高碳 + 高脂”热量彻底失控。',
  },
  {
    id: 'electrolyte',
    title: '3. 低碳日补水与电解质',
    summary: '每天多喝 400ml 水，蔬菜保留正常盐分',
    detail:
      '低碳日肝糖原和肌糖原排空会带走 3 倍水分与钠钾，容易引发口渴、乏力和头晕。低碳日请把饮水量提高到标准以上，并在绿叶菜里正常放盐，不要彻底无盐水煮。',
  },
  {
    id: 'refeed',
    title: '4. 平台期代谢重启策略',
    summary: '连续 3~5 天停滞可临时重启高碳日',
    detail:
      '如果严格执行 2 周后体重毫无波动且训练力量明显下滑、手脚冰凉，可以把下一个低碳日直接替换为一次重启高碳日（碳水 ×1.5 倍，脂肪压低），次日再回到正常循环。',
  },
]

export function MealPlanSection({
  selectedDay,
  mealResult,
  selections,
  checkedMealIds,
  onToggleMealChecked,
  onChangeMealFood,
  onResetMeals,
}: MealPlanSectionProps) {
  const [hoveredFood, setHoveredFood] = useState<{
    mealId: string
    food: FoodItem
  } | null>(null)
  const [expandedTipId, setExpandedTipId] = useState<string | null>('net-carbs')

  const completedMeals = mealResult.meals.filter((m) =>
    checkedMealIds.includes(m.mealId)
  )
  const completedCalories = completedMeals.reduce(
    (s, m) => s + m.actualCalories,
    0
  )
  const completedPct = Math.min(
    100,
    Math.round((completedCalories / Math.max(1, mealResult.totalActualCalories)) * 100)
  )

  const calDiff = mealResult.totalActualCalories - selectedDay.calories
  const diffLabel =
    Math.abs(calDiff) <= 35
      ? '精准吻合目标'
      : calDiff > 0
      ? `比目标高 +${calDiff} kcal`
      : `比目标低 ${calDiff} kcal`

  return (
    <SpotlightCard as="section" ariaLabel="四餐精准饮食与食材换算">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <ForkKnife size={18} color="#FF9F0A" weight="duotone" />
            {selectedDay.dayLabel}四餐精准饮食清单（支持打卡与换算）
          </h2>
          <p className="card-subtitle">
            营养密度源自《中国食物成分表第6版》，悬停食材行可预览每 100g 净营养密度
          </p>
        </div>
        <button type="button" className="btn-ghost-pill" onClick={onResetMeals}>
          <ArrowClockwise size={15} />
          恢复默认食材
        </button>
      </div>

      {/* 当日已吃打卡进度条 (#18 动态进度) */}
      <div className="intake-progress-box">
        <div className="intake-progress-top tabular">
          <span>
            今日餐食打卡进度：<strong>{completedMeals.length} / 4 餐</strong>
          </span>
          <span>
            已摄入 <AnimatedNumber value={completedCalories} /> /{' '}
            {mealResult.totalActualCalories} kcal ({completedPct}%)
          </span>
        </div>
        <div className="macro-bar-track" style={{ marginTop: 8, height: 6 }}>
          <motion.div
            className="macro-bar-fill"
            initial={false}
            animate={{ width: `${completedPct}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            style={{
              background: 'linear-gradient(90deg, #92E82A, #00D9F5)',
            }}
          />
        </div>
      </div>

      <div className="meal-grid">
        {mealResult.meals.map((meal) => {
          const currentSel = selections[meal.mealId]
          const isChecked = checkedMealIds.includes(meal.mealId)
          const activePreview =
            hoveredFood?.mealId === meal.mealId ? hoveredFood.food : null

          const previewFood = (foodId: string | undefined) => {
            if (!foodId) return
            const item = FOOD_MAP[foodId]
            if (item) setHoveredFood({ mealId: meal.mealId, food: item })
          }

          return (
            <div
              key={meal.mealId}
              className={`meal-card ${isChecked ? 'meal-checked' : ''}`}
              onMouseLeave={() =>
                setHoveredFood((prev) =>
                  prev?.mealId === meal.mealId ? null : prev
                )
              }
            >
              <div className="meal-card-head">
                <div>
                  <h3 className="meal-name">{meal.mealName}</h3>
                  <span className="meal-time tabular">{meal.timeWindow}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="meal-kcal-badge tabular">
                    {meal.actualCalories} kcal
                  </span>
                  <button
                    type="button"
                    className={`meal-check-btn ${isChecked ? 'checked' : ''}`}
                    onClick={() => onToggleMealChecked(meal.mealId)}
                    aria-label={isChecked ? `取消${meal.mealName}打卡` : `打卡${meal.mealName}`}
                  >
                    {isChecked ? (
                      <CheckCircle size={20} color="#92E82A" weight="fill" />
                    ) : (
                      <Circle size={20} color="#636366" />
                    )}
                  </button>
                </div>
              </div>

              <p className="meal-purpose">{meal.purpose}</p>

              {/* #14 悬停食材密度预览浮条 */}
              <AnimatePresence>
                {activePreview && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="food-hover-preview tabular"
                  >
                    <span>
                      <strong>{activePreview.name}</strong> ({activePreview.stateLabel} / 每 100g)
                    </span>
                    <span>
                      {activePreview.caloriesPer100g} kcal | 碳 {activePreview.carbsPer100g}g | 蛋{' '}
                      {activePreview.proteinPer100g}g | 脂 {activePreview.fatPer100g}g
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="meal-items">
                {/* 主食碳水行 */}
                <div
                  className="meal-food-row"
                  onMouseEnter={() => previewFood(currentSel?.carbFoodId ?? 'brown_rice_cooked')}
                >
                  <span
                    className="food-tag"
                    style={{ background: 'rgba(146, 232, 42, 0.16)', color: '#92E82A' }}
                  >
                    碳水
                  </span>
                  <select
                    className="food-select"
                    aria-label={`${meal.mealName}碳水食材`}
                    value={currentSel?.carbFoodId ?? 'brown_rice_cooked'}
                    onChange={(e) =>
                      onChangeMealFood(meal.mealId, 'carbFoodId', e.target.value)
                    }
                  >
                    {FOODS_BY_CATEGORY.carb.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}（{f.stateLabel} 碳{f.carbsPer100g}g/100g）
                      </option>
                    ))}
                  </select>
                  <div className="food-grams tabular">
                    {meal.portions.carb ? (
                      <>
                        {meal.portions.carb.grams} g
                        <span className="food-sub-note">
                          {meal.portions.carb.extraNote ?? meal.portions.carb.food.stateLabel}
                        </span>
                      </>
                    ) : (
                      <span className="food-sub-note">本餐略过</span>
                    )}
                  </div>
                </div>

                {/* 蛋白质行 */}
                <div
                  className="meal-food-row"
                  onMouseEnter={() =>
                    previewFood(currentSel?.proteinFoodId ?? 'chicken_breast_cooked')
                  }
                >
                  <span
                    className="food-tag"
                    style={{ background: 'rgba(0, 217, 245, 0.16)', color: '#00D9F5' }}
                  >
                    蛋白
                  </span>
                  <select
                    className="food-select"
                    aria-label={`${meal.mealName}蛋白质食材`}
                    value={currentSel?.proteinFoodId ?? 'chicken_breast_cooked'}
                    onChange={(e) =>
                      onChangeMealFood(meal.mealId, 'proteinFoodId', e.target.value)
                    }
                  >
                    {FOODS_BY_CATEGORY.protein.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}（{f.stateLabel} 蛋{f.proteinPer100g}g/100g）
                      </option>
                    ))}
                  </select>
                  <div className="food-grams tabular">
                    {meal.portions.protein ? (
                      <>
                        {meal.portions.protein.grams} g
                        <span className="food-sub-note">
                          {meal.portions.protein.extraNote ??
                            meal.portions.protein.food.stateLabel}
                        </span>
                      </>
                    ) : (
                      <span className="food-sub-note">已由主食补足</span>
                    )}
                  </div>
                </div>

                {/* 优质脂肪行 */}
                <div
                  className="meal-food-row"
                  onMouseEnter={() => previewFood(currentSel?.fatFoodId ?? 'olive_oil')}
                >
                  <span
                    className="food-tag"
                    style={{ background: 'rgba(255, 159, 10, 0.16)', color: '#FF9F0A' }}
                  >
                    脂肪
                  </span>
                  <select
                    className="food-select"
                    aria-label={`${meal.mealName}脂肪食材`}
                    value={currentSel?.fatFoodId ?? 'olive_oil'}
                    onChange={(e) =>
                      onChangeMealFood(meal.mealId, 'fatFoodId', e.target.value)
                    }
                  >
                    {FOODS_BY_CATEGORY.fat.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}（脂{f.fatPer100g}g/100g）
                      </option>
                    ))}
                  </select>
                  <div className="food-grams tabular">
                    {meal.portions.fat ? (
                      <>
                        {meal.portions.fat.grams} g
                        <span className="food-sub-note">
                          {meal.portions.fat.food.stateLabel}
                        </span>
                      </>
                    ) : (
                      <span className="food-sub-note">肉蛋已含足量</span>
                    )}
                  </div>
                </div>

                {/* 高纤维蔬菜行 */}
                <div
                  className="meal-food-row"
                  onMouseEnter={() => previewFood(currentSel?.veggieFoodId ?? 'broccoli')}
                >
                  <span
                    className="food-tag"
                    style={{ background: 'rgba(255, 255, 255, 0.1)', color: '#D1D1D6' }}
                  >
                    蔬菜
                  </span>
                  <select
                    className="food-select"
                    aria-label={`${meal.mealName}蔬菜食材`}
                    value={currentSel?.veggieFoodId ?? 'broccoli'}
                    onChange={(e) =>
                      onChangeMealFood(meal.mealId, 'veggieFoodId', e.target.value)
                    }
                  >
                    {FOODS_BY_CATEGORY.veggie.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}（高纤饱腹）
                      </option>
                    ))}
                  </select>
                  <div className="food-grams tabular">
                    {meal.portions.veggie ? `${meal.portions.veggie.grams} g` : '100 g'}
                    <span className="food-sub-note">生重</span>
                  </div>
                </div>
              </div>

              <div className="meal-footer-macros tabular">
                <span>碳水 {meal.actualCarbsG}g</span>
                <span>蛋白 {meal.actualProteinG}g</span>
                <span>脂肪 {meal.actualFatG}g</span>
                <span>目标 {meal.targetCalories} kcal</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* 当日总配比核对条 */}
      <div className="audit-strip tabular">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
          <CheckCircle size={16} color="#92E82A" weight="fill" />
          食谱实算汇总（含 {mealResult.veggieTotalG}g 绿叶蔬菜）：
          <strong>{mealResult.totalActualCalories} kcal</strong>
        </span>
        <span style={{ color: 'var(--text-secondary)' }}>
          碳水 {mealResult.totalActualCarbsG}g / 目标 {selectedDay.carbsG}g ｜ 蛋白{' '}
          {mealResult.totalActualProteinG}g / 目标 {selectedDay.proteinG}g ｜ 脂肪{' '}
          {mealResult.totalActualFatG}g / 目标 {selectedDay.fatG}g（{diffLabel}）
        </span>
      </div>

      {/* #6 可展开卡片（凯圣王核心实操要点） */}
      <div className="expandable-tips-grid">
        {KAI_PRACTICAL_TIPS.map((tip) => {
          const isOpen = expandedTipId === tip.id
          return (
            <div key={tip.id} className={`expandable-tip-card ${isOpen ? 'open' : ''}`}>
              <button
                type="button"
                className="expandable-tip-trigger"
                aria-expanded={isOpen}
                onClick={() => setExpandedTipId(isOpen ? null : tip.id)}
              >
                <div>
                  <h4>{tip.title}</h4>
                  <span className="tip-summary-line">{tip.summary}</span>
                </div>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ display: 'inline-flex', flexShrink: 0 }}
                >
                  <CaretDown size={16} color="#98989D" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <p className="expandable-tip-detail">{tip.detail}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </SpotlightCard>
  )
}
