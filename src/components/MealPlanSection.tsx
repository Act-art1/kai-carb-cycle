import {
  ArrowClockwise,
  CaretDown,
  CheckCircle,
  Circle,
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
  days?: DayPlan[]
  selectedDayIndex?: number
  onSelectDay?: (dayIndex: number) => void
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
    title: '算的是纯碳水，不是主食重量',
    detail:
      '100g 熟大米饭约含 25.6g 碳水、100g 熟红薯约 23.1g。上方克数已按《中国食物成分表第6版》折算为真实称重克数。',
  },
  {
    id: 'clean-high',
    title: '高碳日不是放纵欺骗餐',
    detail:
      '高碳日依然需要干净饮食（糙米、红薯、燕麦、全麦面包）并严格压低油脂，切忌炸鸡奶茶造成碳脂同时爆表。',
  },
  {
    id: 'electrolyte',
    title: '低碳日多补水与保留菜盐',
    detail:
      '低碳日糖原排空会带走水分与电解质，请额外多喝 400ml 水，绿叶菜正常放盐，防止乏力和头晕。',
  },
  {
    id: 'refeed',
    title: '平台期代谢重启策略',
    detail:
      '连续 3~5 天体重停滞且力量下滑，可临时将下一个低碳日替换为重启高碳日（碳水 ×1.5 倍、低脂）。',
  },
]

export function MealPlanSection({
  days,
  selectedDayIndex,
  onSelectDay,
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
  const [expandedTipId, setExpandedTipId] = useState<string | null>(null)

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
      ? '吻合目标'
      : calDiff > 0
      ? `高 +${calDiff}`
      : `低 ${calDiff}`

  return (
    <SpotlightCard as="section" ariaLabel="四餐精准饮食与食材换算">
      {/* 顶部标题 + 星期切换条 */}
      <div className="ios-section-head">
        <div>
          <h2 className="ios-section-title">{selectedDay.dayLabel}食谱</h2>
          <span className="ios-section-meta tabular">
            目标 {selectedDay.calories} 千卡（{diffLabel}）
          </span>
        </div>

        <button type="button" className="btn-ghost-pill" onClick={onResetMeals}>
          <ArrowClockwise size={14} />
          默认食材
        </button>
      </div>

      {days && onSelectDay && selectedDayIndex !== undefined && (
        <div className="hero-day-pills" style={{ marginBottom: 12, width: 'max-content', maxWidth: '100%', overflowX: 'auto' }}>
          {days.map((d) => {
            const active = d.dayIndex === selectedDayIndex
            const dotColor =
              d.carbType === 'high'
                ? '#92E82A'
                : d.carbType === 'medium'
                ? '#00D9F5'
                : '#FF9F0A'
            return (
              <button
                key={d.dayIndex}
                type="button"
                className={`hero-day-chip ${active ? 'active' : ''}`}
                onClick={() => onSelectDay(d.dayIndex)}
              >
                {active && (
                  <motion.span
                    layoutId="meal-day-active-bg"
                    className="hero-day-chip-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="hero-day-chip-text">{d.shortLabel}</span>
                <span className="hero-day-dot" style={{ backgroundColor: dotColor }} />
              </button>
            )
          })}
        </div>
      )}

      {/* Apple Fitness 风格今日摄入概览卡 */}
      <div className="fitness-intake-summary">
        <div className="fitness-intake-top">
          <div>
            <span className="fitness-tile-kicker">今日餐食打卡</span>
            <div className="fitness-tile-big tabular" style={{ color: '#92E82A' }}>
              <AnimatedNumber value={completedCalories} />
              <small style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                {' '}
                / {mealResult.totalActualCalories} 千卡
              </small>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span className="fitness-tile-kicker">完成度</span>
            <div className="fitness-tile-big tabular">
              {completedMeals.length}
              <small style={{ color: 'var(--text-secondary)', fontSize: 13 }}> / 4 餐</small>
            </div>
          </div>
        </div>

        <div className="macro-bar-track" style={{ marginTop: 10, height: 6 }}>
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

        <div className="fitness-macro-pills tabular">
          <span style={{ color: '#92E82A' }}>
            碳 {mealResult.totalActualCarbsG}/{selectedDay.carbsG}g
          </span>
          <span style={{ color: '#00D9F5' }}>
            蛋 {mealResult.totalActualProteinG}/{selectedDay.proteinG}g
          </span>
          <span style={{ color: '#FF9F0A' }}>
            脂 {mealResult.totalActualFatG}/{selectedDay.fatG}g
          </span>
          <span style={{ color: 'var(--text-secondary)' }}>
            蔬 {mealResult.veggieTotalG}g
          </span>
        </div>
      </div>

      {/* 四餐 iOS Inset Grouped 极简列表卡 */}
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
              className={`ios-meal-card ${isChecked ? 'meal-checked' : ''}`}
              onMouseLeave={() =>
                setHoveredFood((prev) =>
                  prev?.mealId === meal.mealId ? null : prev
                )
              }
            >
              <div className="ios-meal-head">
                <div>
                  <h3 className="ios-meal-name">{meal.mealName}</h3>
                  <span className="ios-meal-time tabular">{meal.timeWindow}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="ios-meal-kcal tabular" style={{ color: '#FF9F0A' }}>
                    {meal.actualCalories} <small>千卡</small>
                  </span>
                  <button
                    type="button"
                    className="meal-check-btn"
                    onClick={() => onToggleMealChecked(meal.mealId)}
                    aria-label={isChecked ? `取消${meal.mealName}打卡` : `打卡${meal.mealName}`}
                  >
                    {isChecked ? (
                      <CheckCircle size={22} color="#92E82A" weight="fill" />
                    ) : (
                      <Circle size={22} color="#636366" />
                    )}
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {activePreview && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="food-hover-preview tabular"
                  >
                    <span>
                      <strong>{activePreview.name}</strong> ({activePreview.stateLabel} 每100g)
                    </span>
                    <span>
                      {activePreview.caloriesPer100g}千卡 / 碳{activePreview.carbsPer100g}g / 蛋
                      {activePreview.proteinPer100g}g / 脂{activePreview.fatPer100g}g
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* iOS Inset Grouped 极细分隔线列表 */}
              <div className="ios-inset-list">
                {/* 碳水 */}
                <div
                  className="ios-inset-row"
                  onMouseEnter={() => previewFood(currentSel?.carbFoodId ?? 'brown_rice_cooked')}
                >
                  <span className="ios-dot" style={{ background: '#92E82A' }} />
                  <span className="ios-row-kicker">碳水</span>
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
                        {f.name} ({f.stateLabel})
                      </option>
                    ))}
                  </select>
                  <div className="ios-row-grams tabular">
                    {meal.portions.carb ? (
                      <>
                        <strong>{meal.portions.carb.grams} g</strong>
                        <span>
                          {meal.portions.carb.extraNote ?? meal.portions.carb.food.stateLabel}
                        </span>
                      </>
                    ) : (
                      <span>略过</span>
                    )}
                  </div>
                </div>

                {/* 蛋白 */}
                <div
                  className="ios-inset-row"
                  onMouseEnter={() =>
                    previewFood(currentSel?.proteinFoodId ?? 'chicken_breast_cooked')
                  }
                >
                  <span className="ios-dot" style={{ background: '#00D9F5' }} />
                  <span className="ios-row-kicker">蛋白</span>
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
                        {f.name} ({f.stateLabel})
                      </option>
                    ))}
                  </select>
                  <div className="ios-row-grams tabular">
                    {meal.portions.protein ? (
                      <>
                        <strong>{meal.portions.protein.grams} g</strong>
                        <span>
                          {meal.portions.protein.extraNote ??
                            meal.portions.protein.food.stateLabel}
                        </span>
                      </>
                    ) : (
                      <span>主食补足</span>
                    )}
                  </div>
                </div>

                {/* 脂肪 */}
                <div
                  className="ios-inset-row"
                  onMouseEnter={() => previewFood(currentSel?.fatFoodId ?? 'olive_oil')}
                >
                  <span className="ios-dot" style={{ background: '#FF9F0A' }} />
                  <span className="ios-row-kicker">脂肪</span>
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
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <div className="ios-row-grams tabular">
                    {meal.portions.fat ? (
                      <>
                        <strong>{meal.portions.fat.grams} g</strong>
                        <span>{meal.portions.fat.food.stateLabel}</span>
                      </>
                    ) : (
                      <span>肉蛋已足</span>
                    )}
                  </div>
                </div>

                {/* 蔬菜 */}
                <div
                  className="ios-inset-row"
                  onMouseEnter={() => previewFood(currentSel?.veggieFoodId ?? 'broccoli')}
                >
                  <span className="ios-dot" style={{ background: '#8E8E93' }} />
                  <span className="ios-row-kicker">蔬菜</span>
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
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <div className="ios-row-grams tabular">
                    <strong>{meal.portions.veggie ? meal.portions.veggie.grams : 100} g</strong>
                    <span>生重</span>
                  </div>
                </div>
              </div>

              <div className="ios-meal-foot tabular">
                <span>碳 {meal.actualCarbsG}g</span>
                <span>蛋 {meal.actualProteinG}g</span>
                <span>脂 {meal.actualFatG}g</span>
              </div>
            </div>
          )
        })}
      </div>

      {/* 单一 iOS Inset Grouped 凯圣王实操要点折叠列表 */}
      <div className="ios-grouped-tips">
        {KAI_PRACTICAL_TIPS.map((tip) => {
          const isOpen = expandedTipId === tip.id
          return (
            <div key={tip.id} className="ios-tip-item">
              <button
                type="button"
                className="ios-tip-trigger"
                aria-expanded={isOpen}
                onClick={() => setExpandedTipId(isOpen ? null : tip.id)}
              >
                <span>{tip.title}</span>
                <motion.span
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  style={{ display: 'inline-flex', flexShrink: 0 }}
                >
                  <CaretDown size={14} color="#8E8E93" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
                    style={{ overflow: 'hidden' }}
                  >
                    <p className="ios-tip-detail">{tip.detail}</p>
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
