import {
  Check,
  Copy,
  DeviceMobile,
  Export,
  PlusSquare,
  WifiHigh,
  X,
} from '@phosphor-icons/react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'

interface IosInstallModalProps {
  open: boolean
  onClose: () => void
  lanUrl: string
}

/**
 * iPhone 真机访问与「添加到主屏幕」PWA 全屏安装指南
 */
export function IosInstallModal({
  open,
  onClose,
  lanUrl,
}: IosInstallModalProps) {
  const [copiedUrl, setCopiedUrl] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lanUrl)
      setCopiedUrl(true)
      setTimeout(() => setCopiedUrl(false), 2000)
    } catch {
      setCopiedUrl(false)
    }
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
            aria-label="iPhone 打开与主屏幕安装指南"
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
                  <DeviceMobile size={20} color="#00D9F5" />
                  在 iPhone 上全屏运行（PWA 适配指南）
                </h2>
                <p className="card-subtitle">
                  已配置安全区刘海适配、iOS 底部导航 Dock 与 180px 主屏幕图标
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
              {lanUrl.startsWith('https://') ? (
                <>
                  <h4>第一步：已部署至公网 HTTPS，任意网络直接用 Safari 打开</h4>
                  <p>
                    当前应用已运行在公网安全链接上，无论 5G 还是 Wi-Fi，用 iPhone 自带{' '}
                    <strong>Safari 浏览器</strong>访问下方地址即可：
                  </p>
                  <div className="lan-copy-row">
                    <span className="lan-url-code tabular">
                      <WifiHigh size={16} color="#92E82A" /> {lanUrl}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost-pill"
                      onClick={handleCopy}
                    >
                      {copiedUrl ? <Check size={14} color="#92E82A" /> : <Copy size={14} />}
                      {copiedUrl ? '已复制链接' : '复制地址'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h4>第一步：同一 Wi-Fi 下用 iPhone Safari 打开</h4>
                  <p>
                    确保手机和这台电脑连接同一个路由器 Wi-Fi，用 iPhone 自带的{' '}
                    <strong>Safari 浏览器</strong>访问下方局域网地址：
                  </p>
                  <div className="lan-copy-row">
                    <span className="lan-url-code tabular">
                      <WifiHigh size={16} color="#92E82A" /> {lanUrl}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost-pill"
                      onClick={handleCopy}
                    >
                      {copiedUrl ? <Check size={14} color="#92E82A" /> : <Copy size={14} />}
                      {copiedUrl ? '已复制链接' : '复制地址'}
                    </button>
                  </div>
                  <p style={{ marginTop: 8, fontSize: 12 }}>
                    若手机暂时打不开，检查 Windows 防火墙是否放行了 5173 端口（或将当前 Wi-Fi 网络设为“专用网络”）。
                  </p>
                </>
              )}
            </div>

            <div className="modal-section">
              <h4>第二步：添加到 iPhone 主屏幕（变身独立全屏 App）</h4>
              <ol className="ios-step-list">
                <li>
                  <Export size={16} color="#00D9F5" />
                  <span>
                    在 Safari 底部工具栏点击中间的 <strong>分享</strong> 图标（方框向上箭头）。
                  </span>
                </li>
                <li>
                  <PlusSquare size={16} color="#92E82A" />
                  <span>
                    向上滑动菜单，选择 <strong>添加到主屏幕</strong>，确认名称为“碳循环代谢舱”。
                  </span>
                </li>
                <li>
                  <DeviceMobile size={16} color="#FA114F" />
                  <span>
                    从桌面点击三环图标启动，即可隐藏 Safari 地址栏，享受原生的底部 Dock 与刘海安全区全屏体验（数据本地自动保存）。
                  </span>
                </li>
              </ol>
            </div>

            <div className="modal-section">
              <h4>想在户外 5G 随时打开？免费部署到公网</h4>
              <p>
                项目已生成静态构建包（运行 <code>npm run build</code> 输出在{' '}
                <code>dist/</code> 目录）。将 <code>dist</code> 文件夹直接拖入{' '}
                <strong>Cloudflare Pages</strong>、<strong>Vercel</strong> 或{' '}
                <strong>Netlify Drop</strong>，30 秒即可获得永久 HTTPS 域名，在任何网络下都能用 iPhone 打开。
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
