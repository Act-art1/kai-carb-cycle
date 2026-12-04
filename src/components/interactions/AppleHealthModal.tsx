import {
  Check,
  ClipboardText,
  Copy,
  Fire,
  Heart,
  Link as LinkIcon,
  Play,
  SneakerMove,
  Trash,
  X,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import {
  buildShortcutUrlTemplate,
  buildSimulatedHealthSnapshot,
  parseHealthFromText,
} from '../../engine/healthSync'
import type { AppleHealthSnapshot } from '../../engine/types'

interface AppleHealthModalProps {
  open: boolean
  onClose: () => void
  lanUrl: string
  currentWeightKg: number
  formulaBmr: number
  formulaTdee: number
  healthSnapshot: AppleHealthSnapshot | null
  useHealthTdee: boolean
  onToggleUseHealthTdee: (use: boolean) => void
  onApplySnapshot: (snapshot: AppleHealthSnapshot) => void
  onClearSnapshot: () => void
  onNotify: (title: string, detail?: string, tone?: 'success' | 'info' | 'warn') => void
}

export function AppleHealthModal({
  open,
  onClose,
  lanUrl,
  currentWeightKg,
  formulaBmr,
  formulaTdee,
  healthSnapshot,
  useHealthTdee,
  onToggleUseHealthTdee,
  onApplySnapshot,
  onClearSnapshot,
  onNotify,
}: AppleHealthModalProps) {
  const [copiedTpl, setCopiedTpl] = useState(false)
  const [manualText, setManualText] = useState('')
  const [pasteOpen, setPasteOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const shortcutTemplate = buildShortcutUrlTemplate(lanUrl)

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(shortcutTemplate)
      setCopiedTpl(true)
      setTimeout(() => setCopiedTpl(false), 2200)
      onNotify('已复制快捷指令 URL 模板', '粘贴到 iPhone 快捷指令的“打开 URL”动作即可')
    } catch {
      onNotify('剪贴板受限', '请长按复制下方链接模板', 'warn')
    }
  }

  const handleClipboardImport = async () => {
    try {
      const text = await navigator.clipboard.readText()
      const parsed = parseHealthFromText(text)
      if (parsed) {
        onApplySnapshot(parsed)
        onNotify('已从剪贴板导入健康数据', '体重与当日真实消耗已刷新')
      } else {
        setPasteOpen(true)
        onNotify('剪贴板未检测到标准健康字段', '可在下方文本框粘贴 JSON 或中文键值导入', 'info')
      }
    } catch {
      setPasteOpen(true)
    }
  }

  const handleManualParse = () => {
    const parsed = parseHealthFromText(manualText)
    if (!parsed) {
      onNotify(
        '未能识别数据格式',
        '支持如 {"weight":70.5,"active":540,"steps":9850} 或 “体重: 70.5”',
        'warn'
      )
      return
    }
    onApplySnapshot(parsed)
    setManualText('')
    setPasteOpen(false)
    onNotify('健康数据导入成功', '页面数值已按实测数据刷新')
  }

  const formattedTime = healthSnapshot
    ? new Date(healthSnapshot.syncedAt).toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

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
            aria-label="Apple Health 同步配置"
            className="modal-panel"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="card-header" style={{ marginBottom: 10 }}>
              <div>
                <h2 className="card-title">
                  <Heart size={20} color="#FA114F" weight="fill" />
                  Apple Health 健康数据同步
                </h2>
                <p className="card-subtitle">
                  通过 iOS 自带「快捷指令」读取健康 App 的体重、活动消耗与步数并同步至本页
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

            {/* 1. 当前同步数据卡 */}
            <div className="modal-section">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <h4 style={{ margin: 0 }}>
                  {healthSnapshot ? `最近同步时间：${formattedTime}` : '当前尚未同步 iPhone 健康数据'}
                </h4>
                {healthSnapshot && (
                  <button
                    type="button"
                    className={`health-switch-btn ${useHealthTdee ? 'active' : ''}`}
                    onClick={() => onToggleUseHealthTdee(!useHealthTdee)}
                  >
                    {useHealthTdee ? '正在使用实测消耗校准' : `当前使用公式预估 (${formulaTdee} kcal)`}
                  </button>
                )}
              </div>

              {healthSnapshot ? (
                <div className="health-metric-grid tabular">
                  <div className="health-mini-tile">
                    <span>同步体重</span>
                    <strong>
                      {healthSnapshot.weightKg !== undefined ? `${healthSnapshot.weightKg} kg` : '未读取'}
                    </strong>
                  </div>
                  <div className="health-mini-tile">
                    <span>活动能量</span>
                    <strong style={{ color: '#FA114F' }}>
                      {healthSnapshot.activeEnergyKcal !== undefined
                        ? `${healthSnapshot.activeEnergyKcal} kcal`
                        : '未读取'}
                    </strong>
                  </div>
                  <div className="health-mini-tile">
                    <span>静息能量</span>
                    <strong style={{ color: '#00D9F5' }}>
                      {healthSnapshot.basalEnergyKcal !== undefined
                        ? `${healthSnapshot.basalEnergyKcal} kcal`
                        : '按公式'}
                    </strong>
                  </div>
                  <div className="health-mini-tile">
                    <span>今日步数</span>
                    <strong style={{ color: '#92E82A' }}>
                      {healthSnapshot.steps !== undefined ? `${healthSnapshot.steps} 步` : '未读取'}
                    </strong>
                  </div>
                </div>
              ) : (
                <p style={{ margin: '0 0 10px' }}>
                  Safari 纯网页受限于苹果隐私沙盒，无法直接弹出系统 HealthKit 权限框。使用 iOS 自带的「快捷指令」作为桥梁，即可在 1 秒内把最新体重和 Apple Watch 真实消耗传给本页。
                </p>
              )}

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                <button type="button" className="btn-ghost-pill" onClick={handleClipboardImport}>
                  <ClipboardText size={15} color="#00D9F5" />
                  从剪贴板导入
                </button>
                <button
                  type="button"
                  className="btn-ghost-pill"
                  onClick={() => {
                    const sim = buildSimulatedHealthSnapshot(currentWeightKg, formulaBmr)
                    onApplySnapshot(sim)
                    onNotify('已加载模拟健康数据', '可先体验 Apple Health 实测消耗校准效果', 'info')
                  }}
                >
                  <Play size={15} color="#92E82A" />
                  模拟同步体验
                </button>
                {healthSnapshot && (
                  <button
                    type="button"
                    className="btn-ghost-pill"
                    onClick={() => {
                      onClearSnapshot()
                      onNotify('已清除本地健康快照', '已切回纯公式 TDEE 计算', 'info')
                    }}
                  >
                    <Trash size={15} color="#FF9F0A" />
                    清除同步记录
                  </button>
                )}
              </div>

              {pasteOpen && (
                <div style={{ marginTop: 10 }}>
                  <textarea
                    rows={3}
                    className="health-paste-area"
                    placeholder={'粘贴 JSON 或中文键值，例如：\n体重: 70.5\n活动能量: 540\n静息能量: 1690\n步数: 9850'}
                    value={manualText}
                    onChange={(e) => setManualText(e.target.value)}
                  />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <button type="button" className="btn-primary-pill" onClick={handleManualParse}>
                      <span>解析并同步</span>
                    </button>
                    <button
                      type="button"
                      className="btn-ghost-pill"
                      onClick={() => setPasteOpen(false)}
                    >
                      收起
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. 3步 iOS 快捷指令配置教程 */}
            <div className="modal-section">
              <h4>iPhone「快捷指令」3 步永久配置教程</h4>
              <ol className="ios-step-list">
                <li>
                  <Heart size={16} color="#FA114F" />
                  <span>
                    打开 iPhone 自带 <strong>快捷指令</strong> App → 右上角 <strong>+</strong> 新建 → 搜索添加 3 个 <strong>查找健康样本</strong> 动作，分别筛选：<strong>体重</strong>（最近 1 个）、<strong>活动能量</strong>（今天总计）、<strong>步数</strong>（今天总计）。
                  </span>
                </li>
                <li>
                  <LinkIcon size={16} color="#00D9F5" />
                  <span>
                    添加一个 <strong>URL</strong> 动作，填入下方链接模板，并将中括号里的占位词替换成上面 3 个健康样本变量（提示：快捷指令里可设单位为 kg 和千卡）：
                  </span>
                </li>
              </ol>

              <div className="shortcut-code-box">
                <code className="tabular">{shortcutTemplate}</code>
                <button type="button" className="btn-ghost-pill" onClick={handleCopyTemplate}>
                  {copiedTpl ? <Check size={14} color="#92E82A" /> : <Copy size={14} />}
                  {copiedTpl ? '已复制模板' : '复制模板'}
                </button>
              </div>

              <ol className="ios-step-list" style={{ marginTop: 10 }}>
                <li>
                  <SneakerMove size={16} color="#92E82A" />
                  <span>
                    最后添加动作 <strong>打开 URL</strong>，并把该快捷指令「添加到主屏幕」或在「自动化」中设为每天 20:00 自动运行。之后点击它就会带着你的真实健康数据打开本页并自动校准热量。
                  </span>
                </li>
              </ol>
            </div>

            <div className="modal-section" style={{ marginBottom: 0 }}>
              <h4>为什么网页不直接弹出苹果官方健康权限窗口？</h4>
              <p style={{ margin: 0 }}>
                <Fire size={14} color="#FF9F0A" style={{ verticalAlign: '-2px', marginRight: 5 }} />
                Apple 仅向通过 Xcode 编译的原生 App 开放 HealthKit 权限接口，任何 Safari 网页都无法直接弹窗授权。通过「快捷指令」桥接无需 Mac 或 Xcode，且所有健康数据仅保存在你的手机浏览器本地，不上传任何第三方服务器。
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
