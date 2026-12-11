<script setup>
/**
 * ParklyChatInterface — Redesigned Ask Parkly AI Chat Interface
 * Matches the reference visual specification with Direct Search / Ask Parkly AI tabs,
 * assistant & user bubbles with timestamps, quick-action chips, voice input,
 * language selector, image attachment, and real browser geolocation (Send My Location).
 */
import { ref, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { sendAskParklyMessage } from '../../services/parklyAiService'
import { dhakaFacilities } from '../../data/dhakaFacilities'
import { useSearchFiltersStore } from '../../stores/searchFilters'
import { useParkingStore } from '../../stores/parking'

const props = defineProps({
  showTabs: {
    type: Boolean,
    default: true,
  },
  activeTab: {
    type: String,
    default: 'ai',
  },
  directTabLabel: {
    type: String,
    default: 'Direct Search',
  },
  transparentShell: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['switchTab', 'aiSearch'])

const router = useRouter()
const searchFilters = useSearchFiltersStore()
const parkingStore = useParkingStore()

const chatBodyRef = ref(null)
const fileInputRef = ref(null)
const inputText = ref('')
const isSending = ref(false)
const isListening = ref(false)
const isLocating = ref(false)
const selectedLang = ref('bn')
const voiceError = ref('')
const locationError = ref('')
const attachedImage = ref(null) // { name, dataUrl }

let recognition = null

function formatTime(date = new Date()) {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

const messages = ref([
  {
    id: 1,
    role: 'assistant',
    content:
      'হ্যালো! ঢাকার পার্কিং নিয়ে আপনার কী জানতে ইচ্ছা করছে? কোন এলাকায়, কখন বা কী ধরনের গাড়ির জন্য পার্কিং খুঁজছেন? আমি আপনাকে সাহায্য করতে প্রস্তুত!\n\nএছাড়াও, আপনি চাইলে Send My Location বাটনে ক্লিক করে আপনার বর্তমান অবস্থান শেয়ার করতে পারেন। আমি আপনার কাছাকাছি থাকা Parkly-তে নিবন্ধিত পার্কিং সুবিধাগুলো খুঁজে পেতে সাহায্য করব, যাতে সহজেই আপনার জন্য উপযুক্ত পার্কিং স্পট খুঁজে নিতে পারেন।',
    timestamp: formatTime(),
    facilities: [],
  },
])

const quickActions = [
  { id: 'rates', label: 'পার্কিং রেট', icon: 'rate', query: 'ঢাকার বিভিন্ন এলাকায় পার্কিং রেট কেমন?' },
  { id: 'availability', label: 'পার্কিং উপলব্ধতা', icon: 'clock', query: 'এখন কোন কোন এলাকায় পার্কিং স্লট খালি আছে?' },
  { id: 'booking', label: 'বুকিং সম্পর্কে সাহায্য', icon: 'help', query: 'Parkly থেকে পার্কিং বুকিং করার নিয়ম কী?' },
  { id: 'facilities', label: 'পার্কিং সুবিধা সম্পর্কে জানুন', icon: 'shield', query: 'Parkly পার্কিং হাবগুলোতে কী কী নিরাপত্তা ও সুবিধা থাকে?' },
]

function scrollToBottom() {
  nextTick(() => {
    if (chatBodyRef.value) {
      chatBodyRef.value.scrollTop = chatBodyRef.value.scrollHeight
    }
  })
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function renderFormattedText(text) {
  const cleaned = String(text || '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^[-*_]{3,}$/gm, '')
    .replace(/\s+—\s+/g, ', ')
  const escaped = escapeHtml(cleaned)
  return escaped.replace(/\n/g, '<br />')
}

function getLangInstruction() {
  if (selectedLang.value === 'en') return 'Please reply in English.'
  if (selectedLang.value === 'banglish') return 'Please reply in natural Banglish (Bengali in Latin script).'
  return 'দয়া করে বাংলায় উত্তর দিন।'
}

function getVoiceLangCode() {
  return selectedLang.value === 'en' ? 'en-US' : 'bn-BD'
}

async function submitMessage(customText = null, extraMeta = {}) {
  const text = (customText ?? inputText.value).trim()
  if ((!text && !attachedImage.value) || isSending.value) return

  voiceError.value = ''
  locationError.value = ''

  const currentImage = attachedImage.value
  const userContent = text || (currentImage ? `[Attached Image: ${currentImage.name}]` : '')

  messages.value.push({
    id: Date.now(),
    role: 'user',
    content: userContent,
    timestamp: formatTime(),
    image: currentImage ? currentImage.dataUrl : null,
    location: extraMeta.location || null,
    facilities: [],
  })

  if (customText === null) {
    inputText.value = ''
  }
  attachedImage.value = null
  isSending.value = true
  emit('aiSearch', userContent)
  scrollToBottom()

  try {
    const history = messages.value.map((m) => ({
      role: m.role,
      content: m.content,
    }))
    // Append language preference hint to the latest user message for the AI backend
    if (history.length > 0) {
      history[history.length - 1] = {
        ...history[history.length - 1],
        content: `${history[history.length - 1].content}\n[Language Preference: ${getLangInstruction()}]`,
      }
    }

    const { reply, facilities } = await sendAskParklyMessage(history)

    messages.value.push({
      id: Date.now() + 1,
      role: 'assistant',
      content: reply,
      timestamp: formatTime(),
      facilities: extraMeta.nearbyFacilities?.length ? extraMeta.nearbyFacilities : facilities || [],
    })
  } catch {
    messages.value.push({
      id: Date.now() + 1,
      role: 'assistant',
      content: 'দুঃখিত, এই মুহূর্তে উত্তর দিতে সমস্যা হচ্ছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
      timestamp: formatTime(),
      facilities: [],
    })
  } finally {
    isSending.value = false
    scrollToBottom()
  }
}

function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    submitMessage()
  }
}

function handleQuickAction(chip) {
  if (isSending.value || isLocating.value) return
  if (chip.action === 'location') {
    handleSendLocation()
  } else if (chip.query) {
    submitMessage(chip.query)
  }
}

function toggleVoiceInput() {
  voiceError.value = ''
  if (isListening.value && recognition) {
    recognition.stop()
    isListening.value = false
    return
  }

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechRecognition) {
    voiceError.value = 'Voice input is not supported in this browser. Please use Chrome or Edge.'
    return
  }

  recognition = new SpeechRecognition()
  recognition.lang = getVoiceLangCode()
  recognition.interimResults = false
  recognition.maxAlternatives = 1

  recognition.onstart = () => {
    isListening.value = true
  }
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || ''
    if (transcript) {
      inputText.value = transcript
      submitMessage()
    }
  }
  recognition.onerror = () => {
    isListening.value = false
    voiceError.value = 'Could not capture voice. Please check microphone permission.'
  }
  recognition.onend = () => {
    isListening.value = false
  }
  recognition.start()
}

function triggerImagePicker() {
  fileInputRef.value?.click()
}

function handleImageSelected(e) {
  const file = e.target.files?.[0]
  if (!file) return
  if (!file.type.startsWith('image/')) return

  const reader = new FileReader()
  reader.onload = () => {
    attachedImage.value = {
      name: file.name,
      dataUrl: reader.result,
    }
  }
  reader.readAsDataURL(file)
  e.target.value = ''
}

function removeAttachedImage() {
  attachedImage.value = null
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function handleSendLocation() {
  if (isLocating.value || isSending.value) return
  locationError.value = ''

  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    locationError.value = 'আপনার ব্রাউজারে লোকেশন সার্ভিস (GPS) সাপোর্ট করছে না।'
    return
  }

  isLocating.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      isLocating.value = false
      const lat = Number(pos.coords.latitude.toFixed(5))
      const lng = Number(pos.coords.longitude.toFixed(5))

      const nearest = [...dhakaFacilities]
        .map((f) => ({
          ...f,
          distanceKm: haversineKm(lat, lng, parseFloat(f.latitude), parseFloat(f.longitude)),
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm)
        .slice(0, 3)

      const nearestNames = nearest.map((f) => `${f.name} (${f.distanceKm.toFixed(1)} km)`).join(', ')
      const locationPrompt = `আমার বর্তমান লোকেশন (${lat}, ${lng}) শেয়ার করেছি। এই লোকেশনের কাছাকাছি পার্কিং খুঁজছি। নিকটতম নিবন্ধিত হাব: ${nearestNames}`

      submitMessage(locationPrompt, {
        location: { lat, lng },
        nearbyFacilities: nearest,
      })
    },
    (err) => {
      isLocating.value = false
      if (err.code === 1) {
        locationError.value = 'লোকেশন পারমিশন দেওয়া হয়নি। অনুগ্রহ করে ব্রাউজার থেকে Location Allow করুন।'
      } else if (err.code === 3) {
        locationError.value = 'লোকেশন পেতে সময় বেশি লাগছে (Timeout)। আবার চেষ্টা করুন।'
      } else {
        locationError.value = 'এই মুহূর্তে আপনার লোকেশন পাওয়া যায়নি।'
      }
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  )
}

function handlePreviewOnMap(facility) {
  if (facility.thana) {
    searchFilters.setThana(facility.thana)
  }
  parkingStore.selectFacility(facility.id)
  router.push({ path: '/find-parking', query: { facility: facility.id } })
}

function handleViewDetails(facility) {
  router.push(`/parking/${facility.id}`)
}

onBeforeUnmount(() => {
  try {
    if (recognition) recognition.stop()
  } catch {
    // Ignore cleanup errors
  }
})
</script>

<template>
  <div class="parkly-chat-shell" :class="{ 'is-transparent-shell': transparentShell }">
    <!-- Top Tabs -->
    <div v-if="showTabs" class="chat-top-tabs" role="tablist" aria-label="Search Mode">
      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'direct'"
        class="chat-tab-btn"
        :class="{ 'is-active': activeTab === 'direct' }"
        @click="emit('switchTab', 'direct')"
      >
        <svg v-if="directTabLabel === 'Back to Home'" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m15 18-6-6 6-6" />
        </svg>
        <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <span>{{ directTabLabel }}</span>
      </button>

      <button
        type="button"
        role="tab"
        :aria-selected="activeTab === 'ai'"
        class="chat-tab-btn"
        :class="{ 'is-active': activeTab === 'ai' }"
        @click="emit('switchTab', 'ai')"
      >
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
        </svg>
        <span>Ask Parkly AI</span>
        <span class="ai-badge">AI</span>
      </button>
    </div>

    <!-- Chat Messages Area -->
    <div ref="chatBodyRef" class="chat-messages-area">
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="chat-msg-row"
        :class="msg.role === 'user' ? 'is-user' : 'is-assistant'"
      >
        <!-- Assistant Avatar -->
        <div v-if="msg.role === 'assistant'" class="avatar-circle is-ai-avatar" aria-hidden="true">
          <img src="/logo.png" alt="Parkly" class="ai-avatar-logo" />
        </div>

        <div class="msg-bubble">
          <img v-if="msg.image" :src="msg.image" alt="Attached" class="msg-attached-img" />

          <div v-if="msg.location" class="msg-location-tag">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
            <span>Shared Location: {{ msg.location.lat }}, {{ msg.location.lng }}</span>
          </div>

          <p class="msg-content" v-html="renderFormattedText(msg.content)"></p>

          <!-- Matched Parking Facilities -->
          <div v-if="msg.facilities && msg.facilities.length > 0" class="msg-facilities-list">
            <div v-for="fac in msg.facilities" :key="fac.id" class="fac-mini-card">
              <div class="fac-mini-info">
                <strong>{{ fac.name }}</strong>
                <span>{{ fac.address_text }}</span>
                <span class="fac-mini-meta">
                  ৳{{ fac.vehicle_rates?.[0]?.rate_amount || 50 }}/hr ·
                  {{ fac.availabilities?.[0]?.available_slots ?? 10 }} slots
                  <template v-if="fac.distanceKm !== undefined"> · {{ fac.distanceKm.toFixed(1) }} km</template>
                </span>
              </div>
              <div class="fac-mini-actions">
                <button type="button" class="btn-mini-map" @click="handlePreviewOnMap(fac)">Map</button>
                <button type="button" class="btn-mini-details" @click="handleViewDetails(fac)">Details →</button>
              </div>
            </div>
          </div>

          <div class="msg-footer">
            <span class="msg-time">{{ msg.timestamp }}</span>
            <span v-if="msg.role === 'user'" class="msg-ticks" aria-label="Delivered">✓✓</span>
          </div>
        </div>

        <!-- User Avatar -->
        <div v-if="msg.role === 'user'" class="avatar-circle is-user-avatar" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
          </svg>
        </div>
      </div>

      <!-- Typing Indicator -->
      <div v-if="isSending" class="chat-msg-row is-assistant">
        <div class="avatar-circle is-ai-avatar" aria-hidden="true">
          <img src="/logo.png" alt="Parkly" class="ai-avatar-logo" />
        </div>
        <div class="msg-bubble is-typing">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
      </div>
    </div>

    <!-- Quick Action Chips -->
    <div class="quick-actions-row">
      <button
        v-for="chip in quickActions"
        :key="chip.id"
        type="button"
        class="quick-chip-btn"
        :disabled="isSending || isLocating"
        @click="handleQuickAction(chip)"
      >
        <svg v-if="chip.icon === 'rate'" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
          <path d="M12 18V6" />
        </svg>
        <svg v-else-if="chip.icon === 'clock'" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
        <svg v-else-if="chip.icon === 'help'" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <svg v-else width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
        </svg>
        <span>{{ chip.label }}</span>
      </button>
    </div>

    <!-- Error / Attachment Preview Banners -->
    <p v-if="voiceError || locationError" class="composer-error-bar">
      {{ voiceError || locationError }}
    </p>

    <div v-if="attachedImage" class="attachment-preview-bar">
      <img :src="attachedImage.dataUrl" alt="Preview" class="attachment-thumb" />
      <span class="attachment-name">{{ attachedImage.name }}</span>
      <button type="button" class="attachment-remove" @click="removeAttachedImage" aria-label="Remove attachment">×</button>
    </div>

    <!-- Bottom Message Composer -->
    <form class="chat-composer" @submit.prevent="submitMessage()">
      <button
        type="button"
        class="composer-icon-btn"
        :class="{ 'is-listening': isListening }"
        :title="isListening ? 'Stop listening' : 'Voice input'"
        @click="toggleVoiceInput"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
          <line x1="12" y1="19" x2="12" y2="22" />
        </svg>
      </button>

      <select v-model="selectedLang" class="composer-lang-select" aria-label="Language">
        <option value="bn">বাংলা</option>
        <option value="en">English</option>
        <option value="banglish">Banglish</option>
      </select>

      <div class="composer-input-pill">
        <textarea
          v-model="inputText"
          rows="1"
          class="composer-textarea"
          placeholder="যেকোনো প্রশ্ন লিখুন..."
          :disabled="isSending"
          @keydown="handleKeydown"
        ></textarea>

        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          class="hidden-file-input"
          @change="handleImageSelected"
        />

        <button
          type="button"
          class="composer-attach-btn"
          title="Attach image"
          :disabled="isSending"
          @click="triggerImagePicker"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <rect width="18" height="18" x="3" y="3" rx="2" ry="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
          </svg>
        </button>

        <button
          type="button"
          class="send-location-btn"
          :disabled="isLocating || isSending"
          @click="handleSendLocation"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
            <circle cx="12" cy="10" r="3" />
          </svg>
          <span>{{ isLocating ? 'Locating...' : 'Send My Location' }}</span>
        </button>
      </div>

      <button
        type="submit"
        class="composer-send-btn"
        :disabled="isSending || (!inputText.trim() && !attachedImage)"
        aria-label="Send message"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
          <path d="m22 2-7 20-4-9-9-4Z" />
          <path d="M22 2 11 13" />
        </svg>
      </button>
    </form>
  </div>
</template>

<style scoped>
.parkly-chat-shell,
.parkly-chat-shell * {
  box-sizing: border-box;
}

.parkly-chat-shell {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #dce8e3);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  font-family: 'Plus Jakarta Sans', 'Hind Siliguri', sans-serif;
}

.parkly-chat-shell.is-transparent-shell {
  background: transparent;
  backdrop-filter: none;
  border: 1.5px solid var(--color-border, #bfe4d5);
  box-shadow: 0 8px 28px rgba(11, 135, 91, 0.06);
  border-radius: 22px;
  padding: 12px;
}

.parkly-chat-shell.is-transparent-shell .chat-top-tabs {
  background: var(--color-surface, rgba(255, 255, 255, 0.85));
  border-radius: 16px;
  border: 1px solid var(--color-border, #dce8e3);
}

.parkly-chat-shell.is-transparent-shell .chat-composer {
  background: var(--color-surface, rgba(255, 255, 255, 0.9));
  border-radius: 18px;
  border: 1px solid var(--color-border, #dce8e3);
}

.chat-top-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  padding: 12px 16px;
  background: var(--color-surface, #ffffff);
  border-bottom: 1px solid var(--color-border, #e6efeb);
}

.chat-tab-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  border-radius: 12px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--color-text-muted, #475569);
  font-size: 0.94rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.chat-tab-btn:hover {
  background: var(--color-surface-subtle, #f1f7f5);
  color: var(--color-text, #0f172a);
}

.chat-tab-btn.is-active {
  background: var(--color-primary-light, #e7f6f0);
  border-color: var(--color-primary, #0b6e4f);
  color: var(--color-primary, #0b6e4f);
  box-shadow: 0 2px 8px rgba(11, 110, 79, 0.08);
}

.ai-badge {
  background: #0b6e4f;
  color: #ffffff;
  font-size: 0.7rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 6px;
  letter-spacing: 0.02em;
}

.chat-messages-area {
  height: 460px;
  overflow-y: auto;
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
  scroll-behavior: smooth;
}

.chat-msg-row {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.chat-msg-row.is-assistant {
  justify-content: flex-start;
}

.chat-msg-row.is-user {
  justify-content: flex-end;
}

.avatar-circle {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-top: 2px;
}

.is-ai-avatar {
  background: #ffffff;
  border: 1px solid #d5ebe1;
  padding: 4px;
  overflow: hidden;
}

.ai-avatar-logo {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}

.is-user-avatar {
  background: #e2f2ec;
  color: #0b6e4f;
}

.msg-bubble {
  max-width: min(74%, 100% - 48px);
  padding: 12px 16px 8px;
  border-radius: 16px;
  font-size: 0.93rem;
  line-height: 1.55;
  word-break: break-word;
  overflow-wrap: anywhere;
}

.is-assistant .msg-bubble {
  background: var(--color-surface-subtle, #f5f7f6);
  border: 1px solid var(--color-border, #e3ebe7);
  color: var(--color-text, #1e293b);
  border-top-left-radius: 6px;
}

.is-user .msg-bubble {
  background: #0b6e4f;
  color: #ffffff;
  border-top-right-radius: 6px;
}

.msg-content {
  margin: 0;
}

.msg-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
  margin-top: 6px;
  font-size: 0.72rem;
}

.is-assistant .msg-footer {
  justify-content: flex-start;
  color: #64748b;
}

.is-user .msg-footer {
  color: rgba(255, 255, 255, 0.78);
}

.msg-ticks {
  font-size: 0.72rem;
  letter-spacing: -1px;
}

.msg-attached-img {
  max-width: 220px;
  border-radius: 10px;
  margin-bottom: 8px;
  display: block;
}

.msg-location-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.76rem;
  background: rgba(255, 255, 255, 0.16);
  padding: 3px 8px;
  border-radius: 6px;
  margin-bottom: 6px;
}

.msg-facilities-list {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fac-mini-card {
  background: #ffffff;
  border: 1px solid #dce8e3;
  border-radius: 10px;
  padding: 8px 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  border-inline-start-width: 3px;
  transition: background-color var(--transition-fast), border-color var(--transition-fast), box-shadow var(--transition-fast);
}

.fac-mini-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.78rem;
  color: #475569;
}

.fac-mini-info strong {
  color: #0f172a;
  font-size: 0.84rem;
}

.fac-mini-meta {
  color: #0b6e4f;
  font-weight: 600;
}

.fac-mini-actions {
  display: flex;
  gap: 6px;
  flex-shrink: 0;
}

.btn-mini-map,
.btn-mini-details {
  padding: 5px 10px;
  border-radius: 7px;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-mini-map {
  background: #ffffff;
  border: 1px solid #cbd5e1;
  color: #334155;
}

.btn-mini-details {
  background: #0b6e4f;
  border: 1px solid #0b6e4f;
  color: #ffffff;
}

.msg-bubble.is-typing {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 14px 18px;
}

.typing-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #64748b;
  animation: bounceDot 1.2s infinite ease-in-out;
}

.typing-dot:nth-child(2) {
  animation-delay: 0.2s;
}

.typing-dot:nth-child(3) {
  animation-delay: 0.4s;
}

@keyframes bounceDot {
  0%, 80%, 100% { transform: translateY(0); opacity: 0.5; }
  40% { transform: translateY(-4px); opacity: 1; }
}

.quick-actions-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px 12px;
  max-width: 100%;
}

.quick-actions-row::-webkit-scrollbar {
  display: none;
}

.quick-chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  white-space: nowrap;
  padding: 8px 14px;
  border-radius: 999px;
  background: var(--color-primary-light, #f2f9f6);
  border: 1px solid var(--color-border, #d5ebe1);
  color: var(--color-text, #0f172a);
  font-size: 0.84rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s ease;
}

.quick-chip-btn svg {
  color: #0b6e4f;
}

.quick-chip-btn:hover:not(:disabled) {
  background: #e3f4ec;
  border-color: #9fd4be;
}

.quick-chip-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.composer-error-bar {
  margin: 0 20px 8px;
  padding: 7px 12px;
  border-radius: 8px;
  background: #fef2f2;
  color: #b91c1c;
  font-size: 0.8rem;
}

.attachment-preview-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 20px 8px;
  padding: 6px 12px;
  border-radius: 10px;
  background: #f1f5f9;
  font-size: 0.82rem;
}

.attachment-thumb {
  width: 32px;
  height: 32px;
  object-fit: cover;
  border-radius: 6px;
}

.attachment-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.attachment-remove {
  border: none;
  background: transparent;
  font-size: 1.1rem;
  cursor: pointer;
  color: #64748b;
}

.chat-composer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px 16px;
  border-top: 1px solid var(--color-border, #eef2f0);
  background: var(--color-surface, #ffffff);
  min-width: 0;
  max-width: 100%;
}

.composer-icon-btn {
  width: 36px;
  height: 36px;
  border-radius: 999px;
  border: 1px solid var(--color-border, #e2e8f0);
  background: var(--color-surface-subtle, #f8fafc);
  color: var(--color-text-muted, #334155);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: all 0.18s ease;
}

.composer-icon-btn.is-listening {
  background: #dc2626;
  border-color: #dc2626;
  color: #ffffff;
}

.composer-lang-select {
  height: 36px;
  padding: 0 8px;
  max-width: 82px;
  border-radius: 999px;
  border: 1px solid var(--color-border, #e2e8f0);
  background: var(--color-surface-subtle, #f8fafc);
  color: var(--color-text, #0f172a);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  flex-shrink: 0;
}

.composer-input-pill {
  flex: 1 1 0%;
  min-width: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  gap: 4px;
  background: var(--color-surface, #ffffff);
  border: 1px solid var(--color-border, #d5e0dc);
  border-radius: 999px;
  padding: 4px 5px 4px 12px;
  min-height: 42px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.composer-input-pill:focus-within {
  border-color: var(--color-primary, #0b6e4f);
  box-shadow: 0 0 0 3px var(--color-ring, rgba(11, 110, 79, 0.1));
}

.composer-textarea {
  flex: 1 1 0%;
  min-width: 60px;
  border: none;
  outline: none;
  resize: none;
  background: transparent;
  font-size: 0.88rem;
  font-family: inherit;
  color: var(--color-text, #0f172a);
  line-height: 1.4;
  max-height: 90px;
}

.hidden-file-input {
  display: none;
}

.composer-attach-btn {
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: #475569;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.composer-attach-btn:hover:not(:disabled) {
  background: #f1f5f9;
  color: #0f172a;
}

.send-location-btn {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  padding: 0 7px;
  border-radius: 999px;
  border: none;
  background: #0b6e4f;
  color: #ffffff;
  font-size: 0.68rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.18s ease;
}

.send-location-btn:hover:not(:disabled) {
  background: #095940;
}

.send-location-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.composer-send-btn {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  border: none;
  background: #0b875b;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.18s ease;
}

.composer-send-btn:hover:not(:disabled) {
  background: #096e4a;
}

.composer-send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .chat-messages-area {
    height: 400px;
    padding: 16px 14px;
  }

  .msg-bubble {
    max-width: 84%;
  }

  .quick-actions-row {
    flex-wrap: nowrap;
    justify-content: flex-start;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 8px 14px 10px;
  }

  .chat-composer {
    flex-wrap: wrap;
    padding: 10px 12px 14px;
  }

  .composer-input-pill {
    order: -1;
    width: 100%;
    flex: none;
  }

  .send-location-btn span {
    font-size: 0.78rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .chat-messages-area {
    scroll-behavior: auto;
  }
  .typing-dot {
    animation: none;
  }
}
</style>

