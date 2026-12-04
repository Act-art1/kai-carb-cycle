import type { AppleHealthSnapshot } from './types'

function extractSafeNumber(
  raw: string | number | null | undefined,
  min: number,
  max: number
): number | undefined {
  if (raw === null || raw === undefined) return undefined
  const num =
    typeof raw === 'number'
      ? raw
      : Number.parseFloat(String(raw).replace(/,/g, '').trim())
  if (!Number.isFinite(num) || num < min || num > max) return undefined
  return Math.round(num * 10) / 10
}

/**
 * 解析来自 iPhone「快捷指令 (Shortcuts)」的 URL 查询参数
 * 示例：?healthSync=1&weight=70.5&active=540&basal=1690&steps=9850&bodyFat=17.5&rhr=58
 */
export function parseHealthFromUrl(search: string): AppleHealthSnapshot | null {
  if (!search || search === '?') return null
  const params = new URLSearchParams(search)

  const hasFlag =
    params.has('healthSync') ||
    params.has('weight') ||
    params.has('active') ||
    params.has('basal') ||
    params.has('steps')
  if (!hasFlag) return null

  const weightKg = extractSafeNumber(
    params.get('weight') ?? params.get('weightKg'),
    35,
    160
  )
  const activeEnergyKcal = extractSafeNumber(
    params.get('active') ?? params.get('activeEnergy'),
    0,
    4500
  )
  const basalEnergyKcal = extractSafeNumber(
    params.get('basal') ?? params.get('basalEnergy'),
    800,
    3500
  )
  const stepsRaw = extractSafeNumber(params.get('steps'), 0, 100000)
  const steps = stepsRaw !== undefined ? Math.round(stepsRaw) : undefined
  const bodyFatPct = extractSafeNumber(
    params.get('bodyFat') ?? params.get('bf'),
    4,
    60
  )
  const restingHrRaw = extractSafeNumber(
    params.get('rhr') ?? params.get('restingHr'),
    32,
    130
  )
  const restingHr = restingHrRaw !== undefined ? Math.round(restingHrRaw) : undefined

  if (
    weightKg === undefined &&
    activeEnergyKcal === undefined &&
    basalEnergyKcal === undefined &&
    steps === undefined &&
    bodyFatPct === undefined &&
    restingHr === undefined
  ) {
    return null
  }

  return {
    syncedAt: new Date().toISOString(),
    weightKg,
    activeEnergyKcal,
    basalEnergyKcal,
    steps,
    bodyFatPct,
    restingHr,
    source: 'shortcut_url',
  }
}

/**
 * 解析从剪贴板导入的 JSON 或中文键值对文本
 */
export function parseHealthFromText(rawText: string): AppleHealthSnapshot | null {
  const trimmed = rawText.trim()
  if (!trimmed) return null

  // 1. 尝试 JSON 格式
  if (trimmed.startsWith('{')) {
    try {
      const obj = JSON.parse(trimmed) as Record<string, unknown>
      const weightKg = extractSafeNumber(
        (obj.weight ?? obj.weightKg ?? obj.体重) as string | number,
        35,
        160
      )
      const activeEnergyKcal = extractSafeNumber(
        (obj.active ?? obj.activeEnergy ?? obj.activeEnergyKcal ?? obj.活动能量) as
          | string
          | number,
        0,
        4500
      )
      const basalEnergyKcal = extractSafeNumber(
        (obj.basal ?? obj.basalEnergy ?? obj.basalEnergyKcal ?? obj.静息能量) as
          | string
          | number,
        800,
        3500
      )
      const stepsRaw = extractSafeNumber(
        (obj.steps ?? obj.步数) as string | number,
        0,
        100000
      )
      const steps = stepsRaw !== undefined ? Math.round(stepsRaw) : undefined
      const bodyFatPct = extractSafeNumber(
        (obj.bodyFat ?? obj.bodyFatPct ?? obj.体脂率) as string | number,
        4,
        60
      )
      const restingHrRaw = extractSafeNumber(
        (obj.rhr ?? obj.restingHr ?? obj.静息心率) as string | number,
        32,
        130
      )
      const restingHr =
        restingHrRaw !== undefined ? Math.round(restingHrRaw) : undefined

      if (
        weightKg === undefined &&
        activeEnergyKcal === undefined &&
        basalEnergyKcal === undefined &&
        steps === undefined
      ) {
        return null
      }

      return {
        syncedAt: new Date().toISOString(),
        weightKg,
        activeEnergyKcal,
        basalEnergyKcal,
        steps,
        bodyFatPct,
        restingHr,
        source: 'clipboard_json',
      }
    } catch {
      // fall through to key-value line parser
    }
  }

  // 2. 尝试多行键值对（兼容快捷指令纯文本分享）
  const pickLine = (pattern: RegExp): string | undefined => {
    const m = trimmed.match(pattern)
    return m?.[1]
  }

  const weightKg = extractSafeNumber(
    pickLine(/(?:weight|体重)\s*[:：=]\s*([\d.,]+)/i),
    35,
    160
  )
  const activeEnergyKcal = extractSafeNumber(
    pickLine(/(?:active|活动能量|活动消耗)\s*[:：=]\s*([\d.,]+)/i),
    0,
    4500
  )
  const basalEnergyKcal = extractSafeNumber(
    pickLine(/(?:basal|静息能量|基础代谢)\s*[:：=]\s*([\d.,]+)/i),
    800,
    3500
  )
  const stepsRaw = extractSafeNumber(
    pickLine(/(?:steps|步数)\s*[:：=]\s*([\d.,]+)/i),
    0,
    100000
  )
  const steps = stepsRaw !== undefined ? Math.round(stepsRaw) : undefined

  if (
    weightKg === undefined &&
    activeEnergyKcal === undefined &&
    basalEnergyKcal === undefined &&
    steps === undefined
  ) {
    return null
  }

  return {
    syncedAt: new Date().toISOString(),
    weightKg,
    activeEnergyKcal,
    basalEnergyKcal,
    steps,
    source: 'clipboard_json',
  }
}

export function buildShortcutUrlTemplate(originUrl: string): string {
  const base = originUrl.replace(/\/$/, '')
  return `${base}/?healthSync=1&weight=[体重]&active=[活动能量]&basal=[静息能量]&steps=[步数]`
}

export function buildSimulatedHealthSnapshot(
  currentWeight: number,
  formulaBmr: number
): AppleHealthSnapshot {
  return {
    syncedAt: new Date().toISOString(),
    weightKg: Math.round((currentWeight - 0.3) * 10) / 10,
    activeEnergyKcal: 540,
    basalEnergyKcal: formulaBmr,
    steps: 9640,
    restingHr: 57,
    source: 'simulated',
  }
}
