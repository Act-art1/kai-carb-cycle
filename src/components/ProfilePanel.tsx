import {
  Flame,
  Pulse,
  SlidersHorizontal,
  User,
} from '@phosphor-icons/react'
import {
  ACTIVITY_OPTIONS,
  BODY_TYPE_OPTIONS,
  GOAL_OPTIONS,
} from '../engine/calculator'
import type { TdeeBreakdown, UserProfile } from '../engine/types'
import {
  AnimatedNumber,
  AnimatedSegmentedControl,
  SmartPopover,
  SpotlightCard,
} from './interactions/MotionPrimitives'
import { RulerSlider } from './interactions/RulerSlider'

interface ProfilePanelProps {
  profile: UserProfile
  metrics: TdeeBreakdown
  onChange: (next: UserProfile) => void
}

const PROTEIN_PRESETS = [
  { value: 1.0, label: '1.0g', title: '入门保底' },
  { value: 1.2, label: '1.2g', title: '凯圣王常规' },
  { value: 1.5, label: '1.5g', title: '力量保肌' },
  { value: 1.8, label: '1.8g', title: '高强度减脂' },
]

export function ProfilePanel({ profile, metrics, onChange }: ProfilePanelProps) {
  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onChange({ ...profile, [key]: value })
  }

  const bmiPercent = Math.min(100, Math.max(0, ((metrics.bmi - 15) / 20) * 100))

  return (
    <SpotlightCard as="aside" className="sidebar-sticky" ariaLabel="身体参数与策略面板">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <User size={18} color="#00D9F5" weight="duotone" />
            身体参数与策略
          </h2>
          <p className="card-subtitle">左右拨动精密刻度尺即可实时校准数据</p>
        </div>
      </div>

      {/* 性别 */}
      <div className="control-group">
        <div className="control-label-row">
          <span>生理性别</span>
          <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
            {profile.gender === 'male' ? '男性 (+5)' : '女性 (-161)'}
          </span>
        </div>
        <AnimatedSegmentedControl
          layoutGroupId="gender-seg"
          fullWidth
          value={profile.gender}
          onChange={(v) => update('gender', v)}
          options={[
            { value: 'male', label: '男性' },
            { value: 'female', label: '女性' },
          ]}
        />
      </div>

      {/* 体重 - 精密刻度标尺 */}
      <div className="control-group">
        <RulerSlider
          label="当前体重"
          value={profile.weightKg}
          min={35}
          max={150}
          step={0.5}
          majorStep={5}
          unit="kg"
          accentColor="#FA114F"
          onChange={(v) => update('weightKg', v)}
        />
      </div>

      {/* 身高 - 精密刻度标尺 */}
      <div className="control-group">
        <RulerSlider
          label="身高"
          value={profile.heightCm}
          min={140}
          max={210}
          step={1}
          majorStep={5}
          unit="cm"
          accentColor="#00D9F5"
          onChange={(v) => update('heightCm', v)}
        />
      </div>

      {/* 年龄 - 精密刻度标尺 */}
      <div className="control-group">
        <RulerSlider
          label="年龄（联动心率区间）"
          value={profile.age}
          min={16}
          max={75}
          step={1}
          majorStep={5}
          unit="岁"
          accentColor="#92E82A"
          onChange={(v) => update('age', v)}
        />

        {/* BMI 状态条 */}
        <div className="bmi-pill-bar">
          <div className="bmi-top">
            <span style={{ color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              当前 BMI 指数
              <SmartPopover
                label="BMI 参考范围"
                content="中国成人参考标准：偏瘦 <18.5，标准 18.5~23.9，超重 24.0~27.9，肥胖 >=28.0。"
              />
            </span>
            <span className="tabular" style={{ fontWeight: 700 }}>
              <AnimatedNumber value={metrics.bmi} decimals={1} /> ({metrics.bmiLabel})
            </span>
          </div>
          <div className="bmi-track">
            <div className="bmi-marker" style={{ left: `${bmiPercent}%` }} />
          </div>
        </div>
      </div>

      {/* 活动强度 */}
      <div className="control-group">
        <div className="control-label-row">
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Pulse size={14} color="#FA114F" /> 日常与训练活动量
          </span>
          <span className="tabular" style={{ fontSize: 12 }}>
            ×{metrics.activityFactor}
          </span>
        </div>
        <select
          className="select-field"
          aria-label="日常与训练活动量"
          value={profile.activityLevel}
          onChange={(e) => update('activityLevel', e.target.value as UserProfile['activityLevel'])}
        >
          {ACTIVITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}（{opt.desc}）
            </option>
          ))}
        </select>
      </div>

      {/* 凯圣王体质类型 */}
      {profile.method === 'kaishengwang' && (
        <div className="control-group">
          <div className="control-label-row">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              凯圣王体质判定
              <SmartPopover
                label="体质判定"
                content="内胚型（易胖）从 2.0g/kg 碳水起步；中胚型（均衡）2.5g/kg；外胚型（易瘦）从 3.0g/kg 起步。"
              />
            </span>
            <span style={{ fontSize: 11 }}>碳水起跳基准</span>
          </div>
          <div className="option-grid-3">
            {BODY_TYPE_OPTIONS.map((bt) => (
              <button
                key={bt.value}
                type="button"
                className={`choice-tile ${profile.bodyType === bt.value ? 'active' : ''}`}
                onClick={() => update('bodyType', bt.value)}
              >
                <span className="choice-tile-title">{bt.label.split('（')[0]}</span>
                <span className="choice-tile-desc">{bt.kaiCarbPerKg}g/kg 碳</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 目标热量缺口与校准方式 */}
      {profile.method === 'kaishengwang' && (
        <>
          <div className="control-group">
            <div className="control-label-row">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <SlidersHorizontal size={14} color="#92E82A" /> 算法引擎模式
              </span>
            </div>
            <AnimatedSegmentedControl
              layoutGroupId="calib-seg"
              fullWidth
              value={profile.calibrationMode}
              onChange={(v) => update('calibrationMode', v)}
              options={[
                { value: 'smart_tdee', label: '智能 TDEE 校准' },
                { value: 'raw_weight', label: '凯圣王原版公式' },
              ]}
            />
          </div>

          {profile.calibrationMode === 'smart_tdee' && (
            <div className="control-group">
              <div className="control-label-row">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Flame size={14} color="#FF9F0A" /> 周期目标设定
                </span>
              </div>
              <div className="option-grid-2">
                {GOAL_OPTIONS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    className={`choice-tile ${profile.goal === g.value ? 'active' : ''}`}
                    onClick={() => update('goal', g.value)}
                  >
                    <span className="choice-tile-title">{g.label}</span>
                    <span className="choice-tile-desc">{g.desc}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* 蛋白质系数 */}
      <div className="control-group">
        <div className="control-label-row">
          <span>蛋白质保肌系数</span>
          <span className="tabular" style={{ color: 'var(--ring-protein)', fontWeight: 700 }}>
            {profile.proteinPerKg} g/kg
          </span>
        </div>
        <AnimatedSegmentedControl
          layoutGroupId="protein-seg"
          compact
          fullWidth
          value={profile.proteinPerKg}
          onChange={(v) => update('proteinPerKg', Number(v))}
          options={PROTEIN_PRESETS}
        />
      </div>
    </SpotlightCard>
  )
}
