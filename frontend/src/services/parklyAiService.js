/**
 * Parkly Real-Time AI Service
 *
 * Combines high-quota free LLM APIs:
 * 1. Groq API (llama-3.3-70b-versatile — 14,400 req/day free) if VITE_GROQ_API_KEY is set
 * 2. Google Gemini API (gemini-2.0-flash — 1,500 req/day free) if VITE_GEMINI_API_KEY is set
 * 3. Pollinations OpenAI-compatible endpoint (100% free, zero API key required) as automatic real-LLM fallback
 *
 * Grounded strictly in Parkly's 108 real Dhaka parking facilities.
 */
import { dhakaFacilities } from '../data/dhakaFacilities'

const ZONE_KEYWORDS = {
  gulshan: ['gulshan', 'গুলশান', 'police plaza', 'পুলিশ প্লাজা', 'westin', 'ওয়েস্টিন', 'pink city', 'navana'],
  banani: ['banani', 'বনানী', 'mohakhali', 'মহাখালী', 'kemal ataturk', 'কামাল আতাতুর্ক', 'sks'],
  dhanmondi: ['dhanmondi', 'ধানমন্ডি', 'satmasjid', 'সাতমসজিদ', 'rapa', 'রাপা', 'shimanto', 'সীমান্ত', 'new market', 'নিউমার্কেট', 'labaid', 'ল্যাবএইড', 'nilkhet'],
  tejgaon: ['tejgaon', 'তেজগাঁও', 'panthapath', 'পান্থপথ', 'farmgate', 'ফার্মগেট', 'kawran', 'কারওয়ান', 'কাওরান', 'bashundhara city', 'বসুন্ধরা সিটি', 'square hospital'],
  motijheel: ['motijheel', 'মতিঝিল', 'dilkusha', 'দিলকুশা', 'paltan', 'পল্টন', 'gulistan', 'গুলিস্তান', 'sadarghat', 'সদরঘাট', 'old dhaka', 'পুরান ঢাকা', 'kamalapur'],
  uttara: ['uttara', 'উত্তরা', 'airport', 'এয়ারপোর্ট', 'বিমানবন্দর', 'nikunja', 'নিকুঞ্জ', 'diabari', 'দিয়াবাড়ি', 'mascot', 'rajlaxmi'],
  mirpur: ['mirpur', 'মিরপুর', 'dohs', 'ডিওএইচএস', 'sony', 'সনি', 'zoo', 'চিড়িয়াখানা', 'agargaon', 'আগারগাঁও', 'shewrapara', 'kazipara', 'pallabi'],
  badda: ['badda', 'বাড্ডা', 'kuril', 'কুড়িল', 'jamuna', 'যমুনা', 'bashundhara r/a', 'বসুন্ধরা', 'evercare', 'এভারকেয়ার', 'baridhara', 'বারিধারা'],
  shahbagh: ['shahbag', 'shahbagh', 'শাহবাগ', 'ramna', 'রমনা', 'tsc', 'টিএসসি', 'birdem', 'বারডেম', 'bsmmu', 'dmc'],
  mohammadpur: ['mohammadpur', 'মোহাম্মদপুর', 'shyamoli', 'শ্যামলী', 'tokyo square', 'টোকিও স্কয়ার', 'tajmahal', 'সংসদ'],
  khilgaon: ['khilgaon', 'খিলগাঁও', 'malibagh', 'মালিবাগ', 'mouchak', 'মৌচাক', 'rampura', 'রামপুরা', 'taltola'],
}

const BN_TO_EN_DIGITS = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' }

export function normalizeBanglaText(text) {
  return (text || '').replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] || d)
}

const GREETING_OR_SMALLTALK_REGEX = /^(hi+|hello+|hey+|hlo+|yo+|assalamu\s*alaikum|salam|nomoshkar|kemon\s*ach[eo]|ki\s*obostha|how\s*are\s*you|who\s*are\s*you|thanks?|thank\s*you|ok+|okay|bye+|হাই+|হ্যালো+|হেলো+|সালাম|আসসালামু\s*আলাইকুম|কেমন\s*আছেন?|কেমন\s*আছো|কি\s*অবস্থা|ধন্যবাদ|তুমি\s*কে|আপনি\s*কে|আচ্ছা|ওকে)[!?.।\s]*$/i

export function findMatchingFacilities(userText) {
  const q = normalizeBanglaText(userText).trim().toLowerCase()
  if (!q || GREETING_OR_SMALLTALK_REGEX.test(q)) {
    return { matched: [], matchedZone: null, isBroadAreaOnly: false, isGeneralChat: true }
  }

  let matchedZone = null
  for (const [zone, words] of Object.entries(ZONE_KEYWORDS)) {
    if (words.some((w) => q.includes(w))) {
      matchedZone = zone
      break
    }
  }

  const isParkingIntent =
    Boolean(matchedZone) ||
    /park|parking|garage|spot|slot|rate|price|fee|taka|bdt|near|পার্কিং|গ্যারেজ|ভাড়া|দাম|কত|কাছে|কোথায়/i.test(q)

  if (!isParkingIntent) {
    return { matched: [], matchedZone: null, isBroadAreaOnly: false, isGeneralChat: true }
  }

  // Score every facility using meaningful tokens (length >= 3) to avoid false substring hits
  const tokens = q.split(/[\s,?.!।]+/).filter((t) => t.length >= 3)
  const scored = dhakaFacilities
    .map((f) => {
      let score = 0
      const hay = `${f.name} ${f.address_text} ${f.thana} ${f.area} ${f.category || ''}`.toLowerCase()
      if (matchedZone && f.thana === matchedZone) score += 3
      for (const t of tokens) {
        if (hay.includes(t)) score += 4
      }
      return { facility: f, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)

  const matched = scored.slice(0, 4).map((x) => x.facility)

  // Check if user only mentioned a broad zone without a specific road/landmark/number
  const hasSpecificHint =
    /\d+/.test(q) ||
    /road|rd|রোড|নম্বর|lane|লিন|tower|টাওয়ার|mall|মল|hospital|হাসপাতাল|plaza|প্লাজা|metro|মেট্রো|station|স্টেশন|gate|গেট|circle|সার্কেল|airport|এয়ারপোর্ট/i.test(q)

  const isBroadAreaOnly = Boolean(matchedZone && !hasSpecificHint && matched.length > 1)

  return { matched, matchedZone, isBroadAreaOnly, isGeneralChat: false }
}

function buildSystemPrompt(matched, matchedZone, isBroadAreaOnly) {
  const facilityContext = matched.length
    ? matched
        .map(
          (f) =>
            `- [ID:${f.id}] ${f.name} | Address: ${f.address_text} | Car Rate: ৳${f.vehicle_rates?.[0]?.rate_amount || 50}/hr | Reported Available Slots: ${f.availabilities?.[0]?.available_slots ?? 'N/A'}`
        )
        .join('\n')
    : 'No specific facility matched yet; Parkly covers 108 real Dhaka hubs across Gulshan, Banani, Dhanmondi, Mirpur, Uttara, Motijheel, Tejgaon, Badda, Shahbagh, Mohammadpur, and Khilgaon.'

  return `You are "Ask Parkly", a friendly, natural, smart AI parking assistant in Dhaka (like ChatGPT/Gemini).
Rules:
1. Talk naturally in the exact same language/tone the user uses (natural Bangla, Banglish, or English).
2. Avoid raw Markdown symbols such as **, ###, ---, decorative stars, or excessive bullet points. Never use dashes between sentences or phrases. Prefer clean paragraphs and simple numbered lists only when necessary.
3. Understand Bangla numbers (১, ২, ১১, ২৭) and English numbers equally.
3. Ground your parking facts strictly in Parkly's 108 real Dhaka hubs below. Never invent fake prices or garages.
4. ${
    isBroadAreaOnly
      ? `The user mentioned a broad area ("${matchedZone}") where multiple parking hubs exist. Naturally ask them which specific road number or landmark they are near so you can give the closest spot.`
      : 'Recommend the best 1-3 matching options naturally with their address and hourly rate, and mention they can click the Preview on Map or View Details buttons below.'
  }

Grounded Dhaka Facilities Context:
${facilityContext}`
}

const keyCooldownMap = new Map()
const RATE_LIMIT_COOLDOWN_MS = 60 * 1000
const AUTH_QUOTA_COOLDOWN_MS = 5 * 60 * 1000

export function clearKeyCooldowns() {
  keyCooldownMap.clear()
}

function isKeyOnCooldown(provider, key) {
  const cacheKey = `${provider}:${key}`
  const until = keyCooldownMap.get(cacheKey)
  if (!until) return false
  if (Date.now() >= until) {
    keyCooldownMap.delete(cacheKey)
    return false
  }
  return true
}

function markKeyCooldown(provider, key, status) {
  const duration = status === 429 ? RATE_LIMIT_COOLDOWN_MS : AUTH_QUOTA_COOLDOWN_MS
  keyCooldownMap.set(`${provider}:${key}`, Date.now() + duration)
}

function isQuotaOrAuthError(status) {
  return status === 401 || status === 402 || status === 403 || status === 429
}

export function getKeysForProvider(singleKeyVar, multiKeyVar, env = import.meta.env || {}) {
  const rawList = []
  if (env[multiKeyVar]) {
    rawList.push(...String(env[multiKeyVar]).split(','))
  }
  if (env[singleKeyVar]) {
    rawList.push(String(env[singleKeyVar]))
  }
  return [...new Set(rawList.map((k) => k.trim()).filter(Boolean))]
}

export function selectCostOptimalPlan(query = '', isGeneralChat = false) {
  const isSimple = isGeneralChat || String(query).trim().length < 40
  if (isSimple) {
    return [
      { provider: 'groq', model: 'openai/gpt-oss-20b' },
      { provider: 'gemini', model: 'gemini-2.0-flash-lite' },
      { provider: 'openai', model: 'gpt-4o-mini' },
      { provider: 'groq', model: 'openai/gpt-oss-120b' },
      { provider: 'pollinations', model: 'openai' },
    ]
  }
  return [
    { provider: 'openai', model: 'gpt-4o-mini' },
    { provider: 'groq', model: 'openai/gpt-oss-120b' },
    { provider: 'gemini', model: 'gemini-2.0-flash' },
    { provider: 'groq', model: 'openai/gpt-oss-20b' },
    { provider: 'pollinations', model: 'openai' },
  ]
}

async function callOpenAI(messages, key, model = 'gpt-4o-mini') {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      max_tokens: 1200,
    }),
  })
  if (!res.ok) {
    if (isQuotaOrAuthError(res.status)) markKeyCooldown('openai', key, res.status)
    return null
  }
  const json = await res.json()
  return json?.choices?.[0]?.message?.content || null
}

async function callGroq(messages, key, model = 'openai/gpt-oss-20b') {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.5,
      max_tokens: 1200,
    }),
  })
  if (!res.ok) {
    if (isQuotaOrAuthError(res.status)) markKeyCooldown('groq', key, res.status)
    return null
  }
  const json = await res.json()
  return json?.choices?.[0]?.message?.content || null
}

async function callGemini(systemPrompt, history, key, model = 'gemini-2.0-flash') {
  const contents = history.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }))

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
      }),
    }
  )
  if (!res.ok) {
    if (isQuotaOrAuthError(res.status)) markKeyCooldown('gemini', key, res.status)
    return null
  }
  const json = await res.json()
  return json?.candidates?.[0]?.content?.parts?.[0]?.text || null
}

async function callPollinationsFree(messages) {
  const res = await fetch('https://text.pollinations.ai/openai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai',
      messages,
    }),
  })
  if (!res.ok) return null
  const json = await res.json()
  return json?.choices?.[0]?.message?.content || null
}

async function executeCostOptimalFailover({ apiMessages, systemPrompt, history, query, isGeneralChat }) {
  const plan = selectCostOptimalPlan(query, isGeneralChat)
  const providerKeys = {
    groq: getKeysForProvider('VITE_GROQ_API_KEY', 'VITE_GROQ_API_KEYS'),
    openai: getKeysForProvider('VITE_OPENAI_API_KEY', 'VITE_OPENAI_API_KEYS'),
    gemini: getKeysForProvider('VITE_GEMINI_API_KEY', 'VITE_GEMINI_API_KEYS'),
  }

  for (const step of plan) {
    if (step.provider === 'pollinations') {
      try {
        const reply = await callPollinationsFree(apiMessages)
        if (reply) return reply
      } catch {
        // Continue to deterministic fallback
      }
      continue
    }

    const keys = providerKeys[step.provider] || []
    for (const key of keys) {
      if (isKeyOnCooldown(step.provider, key)) continue
      try {
        let reply = null
        if (step.provider === 'openai') {
          reply = await callOpenAI(apiMessages, key, step.model)
        } else if (step.provider === 'groq') {
          reply = await callGroq(apiMessages, key, step.model)
        } else if (step.provider === 'gemini') {
          reply = await callGemini(systemPrompt, history.slice(-8), key, step.model)
        }
        if (reply) return reply
      } catch {
        // Try next key or provider
      }
    }
  }

  return null
}

export async function sendAskParklyMessage(history) {
  const lastUserMsg = [...history].reverse().find((m) => m.role === 'user')?.content || ''
  const combinedContextText = history
    .filter((m) => m.role === 'user')
    .slice(-3)
    .map((m) => m.content)
    .join(' ')

  const { matched, matchedZone, isBroadAreaOnly, isGeneralChat } = findMatchingFacilities(
    lastUserMsg.length > 12 ? lastUserMsg : combinedContextText || lastUserMsg
  )
  const systemPrompt = buildSystemPrompt(matched, matchedZone, isBroadAreaOnly)

  const apiMessages = [
    { role: 'system', content: systemPrompt },
    ...history.slice(-8).map((m) => ({ role: m.role, content: m.content })),
  ]

  let reply = null
  try {
    reply = await executeCostOptimalFailover({
      apiMessages,
      systemPrompt,
      history,
      query: lastUserMsg,
      isGeneralChat,
    })
  } catch {
    reply = null
  }

  // Deterministic grounded fallback if network/LLM is unreachable
  if (!reply) {
    if (isGeneralChat) {
      reply = 'হাই! আমি ভালো আছি। বলুন, ঢাকার কোন এলাকায় পার্কিং খুঁজছেন বা কীভাবে সাহায্য করতে পারি?'
    } else if (isBroadAreaOnly) {
      reply = `${matchedZone.toUpperCase()} এলাকায় আমাদের একাধিক পার্কিং হাব রয়েছে। আপনি কি একটু নির্দিষ্ট করে বলতে পারবেন কত নম্বর রোড বা কোন ল্যান্ডমার্কের আশেপাশে আছেন? তাহলে সবচেয়ে কাছের পার্কিংয়ের লিংক দিতে পারবো।`
    } else if (matched.length > 0) {
      reply = `আপনার লোকেশনের কাছাকাছি ${matched.length}টি যাচাইকৃত পার্কিং পাওয়া গেছে। নিচের বাটন থেকে সরাসরি ম্যাপে প্রিভিউ অথবা বিস্তারিত দেখে বুক করতে পারেন।`
    } else {
      reply = 'ঢাকার কোন এলাকায় (যেমন: গুলশান, বনানী, ধানমন্ডি, মিরপুর, উত্তরা বা মতিঝিল) পার্কিং খুঁজছেন? একটু নির্দিষ্ট করে বললে আমি কাছের গ্যারেজের লিংক দিয়ে দিচ্ছি।'
    }
  }

  return {
    reply,
    facilities: isGeneralChat || isBroadAreaOnly ? [] : matched,
  }
}

