import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/theme.css'

declare global {
  interface Window {
    __KAI_MOUNTED__?: boolean
  }
}

window.__KAI_MOUNTED__ = true

interface ErrorBoundaryState {
  hasError: boolean
  message: string
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '界面渲染遇到异常',
    }
  }

  handleResetAndReload = () => {
    try {
      localStorage.removeItem('kai_carb_cycle_state_v2')
      localStorage.removeItem('kai_carb_cycle_state_v1')
    } catch {
      // ignore storage errors
    }
    window.location.reload()
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            backgroundColor: '#050507',
            color: '#f5f5f7',
            textAlign: 'center',
            gap: '12px',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '18px' }}>碳循环代谢舱恢复模式</h2>
          <p
            style={{
              margin: 0,
              fontSize: '13px',
              color: '#98989d',
              maxWidth: '320px',
              lineHeight: 1.6,
            }}
          >
            检测到异常状态（{this.state.message}），可清除本地缓存后恢复初始设置。
          </p>
          <button
            type="button"
            onClick={this.handleResetAndReload}
            style={{
              padding: '10px 18px',
              borderRadius: '999px',
              border: '1px solid rgba(255,255,255,0.18)',
              backgroundColor: '#fa114f',
              color: '#ffffff',
              fontSize: '14px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            重置缓存并重新打开
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // ignore registration error in unsupported contexts
    })
  })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>
)
