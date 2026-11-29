/**
 * useStreetImagery — Free Multi-Source Street & Aerial Imagery Resolver
 *
 * Combines all free, no-credit-card imagery sources for Dhaka parking facilities:
 * 1. Google Street View Static API (if VITE_GOOGLE_MAPS_API_KEY is set)
 * 2. Mapillary Graph API (if VITE_MAPILLARY_TOKEN is set — free, no card required)
 * 3. KartaView / OpenStreetCam public API (100% keyless & free)
 * 4. Wikimedia Commons Geosearch API (100% keyless & free)
 * 5. Exact Zoom-18 Esri World Imagery aerial tile fallback (100% keyless & instant)
 */
import { ref } from 'vue'
import { getFacilityPreviewImageUrl } from '../data/dhakaFacilities'

// Shared in-memory cache keyed by rounded coordinates
const imageryCache = new Map()
const pendingRequests = new Map()

function cacheKey(lat, lng) {
  return `${Number(lat).toFixed(4)},${Number(lng).toFixed(4)}`
}

async function fetchWithTimeout(url, timeoutMs = 4500) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

async function fetchMapillaryPhotos(lat, lng) {
  const token = import.meta.env?.VITE_MAPILLARY_TOKEN
  if (!token) return []

  const delta = 0.003 // ~300m bbox
  const bbox = `${lng - delta},${lat - delta},${lng + delta},${lat + delta}`
  const url = `https://graph.mapillary.com/images?access_token=${encodeURIComponent(token)}&fields=id,thumb_1024_url,captured_at&bbox=${bbox}&limit=4`
  const json = await fetchWithTimeout(url)
  if (!json?.data?.length) return []

  return json.data
    .filter((img) => img.thumb_1024_url)
    .map((img) => ({
      url: img.thumb_1024_url,
      source: 'Mapillary',
      caption: 'Street-level photo (Mapillary)',
    }))
}

async function fetchKartaViewPhotos(lat, lng) {
  const url = `https://api.openstreetcam.org/2.0/photo/?lat=${lat}&lng=${lng}&radius=500&ipp=4&page=1`
  const json = await fetchWithTimeout(url)
  const items = json?.result?.data || []
  if (!Array.isArray(items) || items.length === 0) return []

  return items
    .map((item) => {
      const thumb = item.fileurlLTh || item.fileurlTh || item.lth_name
      if (!thumb) return null
      const fullUrl = thumb.startsWith('http')
        ? thumb
        : `https://api.openstreetcam.org/${thumb.replace(/^\/+/, '')}`
      return {
        url: fullUrl,
        source: 'KartaView',
        caption: 'Street-level photo (KartaView)',
      }
    })
    .filter(Boolean)
}

async function fetchWikimediaPhotos(lat, lng) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=geosearch&ggsprimary=all&ggsnamespace=6&ggsradius=700&ggscoord=${lat}|${lng}&ggslimit=4&prop=imageinfo&iiprop=url|mime&iiurlwidth=640&format=json&origin=*`
  const json = await fetchWithTimeout(url)
  const pages = json?.query?.pages
  if (!pages) return []

  return Object.values(pages)
    .map((page) => {
      const info = page?.imageinfo?.[0]
      if (!info) return null
      if (info.mime && !info.mime.startsWith('image/')) return null
      const imgUrl = info.thumburl || info.url
      if (!imgUrl || imgUrl.endsWith('.svg')) return null
      return {
        url: imgUrl,
        source: 'Wikimedia',
        caption: page.title?.replace(/^File:/, '') || 'Nearby landmark photo',
      }
    })
    .filter(Boolean)
}

/**
 * Resolves free real-world photos for a given (lat, lng) and caches them.
 * Always includes the instant aerial tile as fallback.
 */
export async function resolveFacilityPhotos(lat, lng) {
  const fLat = Number(lat)
  const fLng = Number(lng)
  if (isNaN(fLat) || isNaN(fLng)) {
    return { primaryUrl: '', source: 'Aerial', gallery: [] }
  }

  const key = cacheKey(fLat, fLng)
  if (imageryCache.has(key)) {
    return imageryCache.get(key)
  }

  if (pendingRequests.has(key)) {
    return pendingRequests.get(key)
  }

  const task = (async () => {
    const aerialUrl = getFacilityPreviewImageUrl(fLat, fLng)
    const hasGoogleKey = Boolean(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY)

    if (hasGoogleKey) {
      const result = {
        primaryUrl: aerialUrl,
        source: 'Google Street View',
        gallery: [{ url: aerialUrl, source: 'Google Street View', caption: 'Google Street View' }],
      }
      imageryCache.set(key, result)
      return result
    }

    // Query free keyless/open street-level sources in parallel
    const [mapillary, kartaview, wikimedia] = await Promise.all([
      fetchMapillaryPhotos(fLat, fLng),
      fetchKartaViewPhotos(fLat, fLng),
      fetchWikimediaPhotos(fLat, fLng),
    ])

    const gallery = [...mapillary, ...kartaview, ...wikimedia]
    if (aerialUrl) {
      gallery.push({
        url: aerialUrl,
        source: 'Satellite',
        caption: 'High-res aerial view',
      })
    }

    const best = gallery[0]
    const result = {
      primaryUrl: best?.url || aerialUrl,
      source: best?.source || 'Satellite',
      gallery,
    }

    imageryCache.set(key, result)
    return result
  })()

  pendingRequests.set(key, task)
  try {
    return await task
  } finally {
    pendingRequests.delete(key)
  }
}

export function useStreetImagery() {
  const resolvedPhotos = ref({})

  async function loadPhotosForFacilities(facilities) {
    if (!Array.isArray(facilities)) return
    await Promise.all(
      facilities.slice(0, 12).map(async (f) => {
        const lat = parseFloat(f.latitude)
        const lng = parseFloat(f.longitude)
        if (isNaN(lat) || isNaN(lng)) return
        const res = await resolveFacilityPhotos(lat, lng)
        resolvedPhotos.value = {
          ...resolvedPhotos.value,
          [f.id]: res,
        }
      })
    )
  }

  function getPhotoForFacility(facility) {
    if (!facility) return ''
    return (
      resolvedPhotos.value[facility.id]?.primaryUrl ||
      getFacilityPreviewImageUrl(facility.latitude, facility.longitude)
    )
  }

  function getSourceForFacility(facility) {
    if (!facility) return 'Satellite'
    return resolvedPhotos.value[facility.id]?.source || 'Satellite'
  }

  return {
    resolvedPhotos,
    loadPhotosForFacilities,
    getPhotoForFacility,
    getSourceForFacility,
    resolveFacilityPhotos,
  }
}

