import { ArrowSquareOut, X } from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect } from 'react'
import { ACTIVITY_OPTIONS, BODY_TYPE_OPTIONS } from '../engine/calculator'
import type { CalculationResult, UserProfile } from '../engine/types'

interface FormulaModalProps {
  isOpen: boolean
  onClose: () => void
  profile: UserProfile
  result: CalculationResult
}

export function FormulaModal({
  isOpen,
  onClose,
  profile,
  result,
}: FormulaModalProps) {
  const { metrics, summary } = result
  const actMeta = ACTIVITY_OPTIONS.find((a) => a.value === profile.activityLevel)
  const bodyMeta = BODY_TYPE_OPTIONS.find((b) => b.value === profile.bodyType)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="计算公式与 GitHub 开源参考"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header" style={{ marginBottom: 8 }}>
              <div>
                <h2 className="card-title">算法推导明细与 GitHub 开源借鉴</h2>
                <p className="card-subtitle">
                  结合凯圣王碳循环官方逻辑、Mifflin-St Jeor 代谢公式与 GitHub 开源项目最佳实践
                </p>
              </div>
              <button
                type="button"
                className="btn-ghost-pill"
                onClick={onClose}
                aria-label="关闭弹窗"
              >
                <X size={16} />
              </button>
            </div>

            <div className="modal-section">
              <h4>一、你的实时基础代谢 (BMR) 与总消耗 (TDEE)</h4>
              <p className="tabular">
                • <strong>Mifflin-St Jeor 公式</strong>：10 × {profile.weightKg}kg + 6.25 ×{' '}
                {profile.heightCm}cm − 5 × {profile.age}岁{' '}
                {profile.gender === 'male' ? '+ 5' : '− 161'} ={' '}
                <strong>{metrics.bmr} kcal/天</strong>
                <br />• <strong>每日总消耗 TDEE</strong>：{metrics.bmr} ×{' '}
                {metrics.activityFactor}（{actMeta?.label}）={' '}
                <strong>{metrics.tdee} kcal/天</strong>
                <br />• <strong>能量拆解</strong>：基础代谢 {metrics.bmr} kcal + 活动消耗{' '}
                {metrics.activityBurn} kcal + 食物热效应 TEF {metrics.tef} kcal
              </p>
            </div>

            <div className="modal-section">
              <h4>二、凯圣王碳水循环计算公式与周总量守恒</h4>
              <p className="tabular">
                • <strong>体质基准</strong>：{bodyMeta?.label}（起跳碳水 {bodyMeta?.kaiCarbPerKg}{' '}
                g/kg，脂肪 {bodyMeta?.kaiFatPerKg} g/kg）
                <br />• <strong>周碳水分配权重（源于 RalapIT/fat-loss-coach 凯圣王模式）</strong>：
                高碳日（2天）占周总量 50%，中碳日（3天）占 35%，低碳日（2天）占 15%，智能校准下控制高低碳热差不超过 500 kcal。
                <br />• <strong>蛋白质恒定保肌</strong>：{profile.weightKg}kg ×{' '}
                {profile.proteinPerKg} g/kg ={' '}
                <strong>{Math.round(profile.weightKg * profile.proteinPerKg)} g/天</strong>
                <br />• <strong>你的周均摄入与预计速度</strong>：周总摄入{' '}
                {summary.totalCalories} kcal，周均 {summary.avgCalories} kcal/天，日均
                {summary.avgDeltaVsTdee >= 0
                  ? `缺口 ${summary.avgDeltaVsTdee}`
                  : `盈余 +${Math.abs(summary.avgDeltaVsTdee)}`}{' '}
                kcal（按 7700 kcal ≈ 1 kg 脂肪估算）。
              </p>
            </div>

            <div className="modal-section">
              <h4>三、本页面借鉴的 GitHub 开源方案</h4>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                <li>
                  <a
                    href="https://github.com/RalapIT/fat-loss-coach"
                    target="_blank"
                    rel="noreferrer"
                  >
                    RalapIT/fat-loss-coach <ArrowSquareOut size={13} />
                  </a>
                  ：直接借鉴其整理的《凯圣王模式》50%/35%/15% 碳循环配比、谭成义极速碳循环方案以及中国食物成分表第6版食材营养库。
                </li>
                <li>
                  <a
                    href="https://github.com/5180118/activity-rings"
                    target="_blank"
                    rel="noreferrer"
                  >
                    5180118/activity-rings <ArrowSquareOut size={13} />
                  </a>{' '}
                  与{' '}
                  <a
                    href="https://github.com/iamadhitya1/react-macro-rings"
                    target="_blank"
                    rel="noreferrer"
                  >
                    iamadhitya1/react-macro-rings <ArrowSquareOut size={13} />
                  </a>
                  ：借鉴其纯 SVG Apple Watch 健身三环渐变描边、圆角端点与动态 stroke-dashoffset 渲染方案。
                </li>
              </ul>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
