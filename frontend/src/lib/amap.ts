// 高德 JS SDK 动态加载：单例 + 失败降级，避免页面因地图不可用而白屏。
// JS Key 属于 B 级变量（VITE_ 前缀），域名白名单由高德控制台约束。
import { supabase } from './supabase'

let loadPromise: Promise<AMapLike> | null = null

/** 最小 AMap 类型：脚本加载完成后 window.AMap 的存在性即表示可用。 */
type AMapLike = {
  Map: new (el: HTMLElement, opts: Record<string, unknown>) => unknown
  Pixel: new (x: number, y: number) => unknown
  Marker: new (opts: Record<string, unknown>) => unknown
  InfoWindow: new (opts: Record<string, unknown>) => unknown
  Geolocation: new (opts: Record<string, unknown>) => GeolocationInstance
}

interface GeolocationInstance {
  getCurrentPosition(cb: (status: string, result: any) => void): void
}

interface GeocodeResult {
  lng: number
  lat: number
  province?: string
  city?: string
  district?: string
  address?: string
}

export function loadAMap(): Promise<AMapLike> {
  const securityJsCode = import.meta.env.VITE_AMAP_SECURITY_JS_CODE as string | undefined
  if (securityJsCode) {
    window._AMapSecurityConfig = { securityJsCode }
  }

  if (window.AMap) return Promise.resolve(window.AMap as AMapLike)
  if (loadPromise) return loadPromise

  const key = import.meta.env.VITE_AMAP_JS_KEY as string | undefined
  if (!key) {
    return Promise.reject(new Error('AMAP_JS_KEY_MISSING'))
  }

  // 高德控制台启用了 JS 安全密钥后，底图瓦片、覆盖物和 Map 实例初始化同样会校验
  // securityJsCode；只在加载前注入 `_AMapSecurityConfig` 才能拿到可用瓦片。
  // POI 检索 / 地址解析仍走服务端 Web 服务 Key，不经过前端 AMap.PlaceSearch。
  loadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    // 只加载 Geolocation：PlaceSearch / Geocoder 已改走服务端 Edge Function，
    // 前端不再需要它们，也就不需要 JS Key 的安全密钥。
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}&plugin=AMap.Geolocation`
    script.async = true
    script.onload = () => {
      if (window.AMap) resolve(window.AMap as AMapLike)
      else reject(new Error('AMAP_LOAD_FAILED'))
    }
    script.onerror = () => {
      loadPromise = null
      reject(new Error('AMAP_LOAD_FAILED'))
    }
    document.head.appendChild(script)
    // 15s 超时：网络挂起时 script.onload/onerror 均不触发，保证调用方不永久卡死。
    // 超时后置空 loadPromise 允许重试（用户手动刷新地图或切换页面后再进入）。
    const timeout = setTimeout(() => {
      loadPromise = null
      reject(new Error('AMAP_LOAD_TIMEOUT'))
    }, 15_000)
    const origResolve = resolve
    const origReject = reject
    resolve = ((v: AMapLike) => { clearTimeout(timeout); origResolve(v) }) as typeof resolve
    reject = ((err: unknown) => { clearTimeout(timeout); origReject(err) }) as typeof reject
  })
  return loadPromise
}

export interface AMapStatus {
  ok: boolean
  error?: string
}

export interface AmapPlaceResult {
  name: string
  address?: string
  province?: string
  city?: string
  district?: string
  district_code?: string
  location: { lng: number; lat: number }
}

export async function amapStatus(): Promise<AMapStatus> {
  try {
    await loadAMap()
    return { ok: true }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'AMAP_LOAD_FAILED',
    }
  }
}

/** 地址转坐标：通过 Edge Function 调用高德 Web Key，服务端密钥不进入前端。 */
export async function geocodeAddress(address: string): Promise<GeocodeResult | null> {
  const query = address.trim()
  if (!query) return null

  try {
    const { data, error } = await supabase.functions.invoke<{
      geocodes?: Array<{
        location?: string
        province?: string
        city?: string
        district?: string
        formatted_address?: string
      }>
    }>('amap_geocode', { body: { address: query } })

    if (error || !data?.geocodes?.[0]?.location) return null

    const [lngText, latText] = data.geocodes[0].location.split(',')
    const lng = Number(lngText)
    const lat = Number(latText)
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null

    const hit = data.geocodes[0]
    return {
      lng,
      lat,
      province: hit.province,
      city: hit.city,
      district: hit.district,
      address: hit.formatted_address || query,
    }
  } catch {
    return null
  }
}

/**
 * POI 搜索：供地图搜索框使用。
 * 走 Edge Function `amap-place`（服务端 Web服务 Key），不再用前端 AMap.PlaceSearch ——
 * 后者要求 JS Key 的安全密钥，会把密钥暴露到构建产物。签名与返回结构保持原样，
 * 调用方无需改动。
 */
export async function searchPlaces(
  keyword: string,
  center?: { lng: number; lat: number },
): Promise<AmapPlaceResult[]> {
  const query = keyword.trim()
  if (!query) return []
  const { data, error } = await supabase.functions.invoke<{
    results?: AmapPlaceResult[]
  }>('amap-place', { body: { keywords: query, center, radius: 5000, limit: 10 } })
  if (error || !data?.results) return []
  return data.results
}
