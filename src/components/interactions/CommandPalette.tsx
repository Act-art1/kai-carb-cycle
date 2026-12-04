import {
  ArrowRight,
  BookOpen,
  CalendarBlank,
  Copy,
  DeviceMobile,
  Flame,
  Heart,
  Lightning,
  MagnifyingGlass,
  Sliders,
  X,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { BodyType, DietMethod } from '../../engine/types'

export interface CommandItem {
  id: string
  group: string
  title: string
  subtitle: string
  keywords: string
  icon: ReactNode
  action: () => void
}

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
  method: DietMethod
  onSwitchMethod: (m: DietMethod) => void
  onSelectBodyType: (b: BodyType) => void
  onSelectDay: (idx: number) => void
  onToggleBatchMode: () => void
  onOpenFormula: () => void
  onOpenIosGuide: () => void
  onOpenHealthSync: () => void
  onCopyPlan: () => void
  onResetAll: () => void
}

/**
 * #9 命令面板 + #5 形变弹层 (CommandPalette)
 * 支持 ⌘K / Ctrl+K 呼出，实时搜索并执行全部核心控制指令
 */
export function CommandPalette({
  open,
  onClose,
  method,
  onSwitchMethod,
  onSelectBodyType,
  onSelectDay,
  onToggleBatchMode,
  onOpenFormula,
  onOpenIosGuide,
  onOpenHealthSync,
  onCopyPlan,
  onResetAll,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const commands: CommandItem[] = useMemo(
    () => [
      {
        id: 'switch-kai',
        group: '算法模式',
        title: '切换为 凯圣王标准循环',
        subtitle: method === 'kaishengwang' ? '当前已启用' : '2 高碳 / 3 中碳 / 2 低碳温和周期',
        keywords: '凯圣王 标准 模式 碳循环 kaishengwang',
        icon: <Flame size={16} color="#92E82A" />,
        action: () => onSwitchMethod('kaishengwang'),
      },
      {
        id: 'switch-tan',
        group: '算法模式',
        title: '切换为 谭成义极速循环',
        subtitle: method === 'tanchengyi' ? '当前已启用' : '4 天极低碳 + 1 天极高碳快速刷脂',
        keywords: '谭成义 极速 极端 碳循环 tanchengyi',
        icon: <Lightning size={16} color="#FA114F" />,
        action: () => onSwitchMethod('tanchengyi'),
      },
      {
        id: 'body-endo',
        group: '体质预设',
        title: '体质设为 内胚型（易胖）',
        subtitle: '碳水基准 2.0 g/kg，稳健控脂',
        keywords: '内胚型 易胖 体质 endomorph',
        icon: <Sliders size={16} color="#FF9F0A" />,
        action: () => onSelectBodyType('endomorph'),
      },
      {
        id: 'body-meso',
        group: '体质预设',
        title: '体质设为 中胚型（均衡）',
        subtitle: '碳水基准 2.5 g/kg，肌脂兼顾',
        keywords: '中胚型 均衡 体质 mesomorph',
        icon: <Sliders size={16} color="#00D9F5" />,
        action: () => onSelectBodyType('mesomorph'),
      },
      {
        id: 'body-ecto',
        group: '体质预设',
        title: '体质设为 外胚型（易瘦）',
        subtitle: '碳水基准 3.0 g/kg，保体重护代谢',
        keywords: '外胚型 易瘦 体质 ectomorph',
        icon: <Sliders size={16} color="#92E82A" />,
        action: () => onSelectBodyType('ectomorph'),
      },
      {
        id: 'batch-mode',
        group: '周排期操作',
        title: '开启 / 关闭 7 天批量排期多选',
        subtitle: '勾选多天并批量设为高碳、中碳或低碳日',
        keywords: '批量 多选 排期 高碳 低碳 batch',
        icon: <CalendarBlank size={16} color="#00D9F5" />,
        action: onToggleBatchMode,
      },
      ...['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map(
        (label, idx) => ({
          id: `jump-day-${idx}`,
          group: '跳转到日期',
          title: `查看 ${label} 代谢环与食谱`,
          subtitle: `切换全局视角至${label}`,
          keywords: `${label} 日期 食谱 训练 day`,
          icon: <CalendarBlank size={16} />,
          action: () => onSelectDay(idx),
        })
      ),
      {
        id: 'open-health',
        group: '设备与导出',
        title: '配置或同步 Apple Health 健康数据',
        subtitle: '通过 iPhone 快捷指令同步体重、活动消耗与步数',
        keywords: 'apple health 健康 同步 快捷指令 步数 消耗',
        icon: <Heart size={16} color="#FA114F" weight="fill" />,
        action: onOpenHealthSync,
      },
      {
        id: 'open-ios',
        group: '设备与导出',
        title: '打开 iPhone 手机打开与安装指南',
        subtitle: '局域网直连方法 + Safari 添加到主屏幕全屏模式',
        keywords: 'ios iphone 手机 安装 pwa safari 主屏幕',
        icon: <DeviceMobile size={16} color="#00D9F5" />,
        action: onOpenIosGuide,
      },
      {
        id: 'open-formula',
        group: '设备与导出',
        title: '查看计算公式与 GitHub 开源借鉴',
        subtitle: '查看 BMR / TDEE 实时推导步骤',
        keywords: '公式 github 开源 推导 bmr tdee',
        icon: <BookOpen size={16} />,
        action: onOpenFormula,
      },
      {
        id: 'copy-plan',
        group: '设备与导出',
        title: '导出并复制本周饮食与训练计划',
        subtitle: '一键写入系统剪贴板',
        keywords: '复制 导出 剪贴板 计划 copy',
        icon: <Copy size={16} color="#92E82A" />,
        action: onCopyPlan,
      },
      {
        id: 'reset-all',
        group: '设备与导出',
        title: '恢复默认排期与食材选择',
        subtitle: '重置本周碳日分布与四餐默认食材',
        keywords: '重置 恢复 默认 reset',
        icon: <X size={16} />,
        action: onResetAll,
      },
    ],
    [
      method,
      onCopyPlan,
      onOpenFormula,
      onOpenHealthSync,
      onOpenIosGuide,
      onResetAll,
      onSelectBodyType,
      onSelectDay,
      onSwitchMethod,
      onToggleBatchMode,
    ]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.keywords.toLowerCase().includes(q)
    )
  }, [commands, query])

  useEffect(() => {
    setActiveIndex(0)
  }, [query, open])

  useEffect(() => {
    if (!open) return
    setQuery('')
    const timer = setTimeout(() => inputRef.current?.focus(), 40)
    return () => clearTimeout(timer)
  }, [open])

  const execute = (item: CommandItem | undefined) => {
    if (!item) return
    item.action()
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="全局命令面板"
            className="cmd-panel"
            initial={{ opacity: 0, scale: 0.94, y: -14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActiveIndex((i) => Math.min(filtered.length - 1, i + 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActiveIndex((i) => Math.max(0, i - 1))
              }
              if (e.key === 'Enter') {
                e.preventDefault()
                execute(filtered[activeIndex])
              }
            }}
          >
            <div className="cmd-search-row">
              <MagnifyingGlass size={17} color="#98989D" />
              <input
                ref={inputRef}
                type="text"
                className="cmd-input"
                placeholder="输入指令搜索：高碳日、内胚型、iPhone、谭成义、导出..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button
                type="button"
                className="cmd-esc-btn"
                onClick={onClose}
                aria-label="关闭命令面板"
              >
                ESC
              </button>
            </div>

            <div className="cmd-list">
              {filtered.length === 0 ? (
                <div className="cmd-empty">未找到匹配指令，换个关键词试试</div>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`cmd-item ${idx === activeIndex ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => execute(item)}
                  >
                    <span className="cmd-item-icon">{item.icon}</span>
                    <span className="cmd-item-text">
                      <span className="cmd-item-title">{item.title}</span>
                      <span className="cmd-item-sub">{item.subtitle}</span>
                    </span>
                    <span className="cmd-item-group">{item.group}</span>
                    <ArrowRight size={14} color="#636366" />
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
