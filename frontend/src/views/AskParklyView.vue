<script setup>
/**
 * AskParklyView — Dedicated Multi-Language & Voice-Enabled AI Parking Chatbot
 * Supports Bangla, English, Banglish, Voice Input (Web Speech API),
 * and direct Map Preview / Facility Details links.
 */
import { ref, nextTick, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { sendAskParklyMessage } from '../services/parklyAiService'
import { useSearchFiltersStore } from '../stores/searchFilters'
import { useParkingStore } from '../stores/parking'

const router = useRouter()
const searchFilters = useSearchFiltersStore()
const parkingStore = useParkingStore()

const chatBodyRef = ref(null)
const inputText = ref('')
const isSending = ref(false)
const isListening = ref(false)
const voiceEnabled = ref(false)
const voiceLang = ref('bn-BD')
const voiceError = ref('')

let recognition = null

const messages = ref([
  {
    id: 1,
    role: 'assistant',
    content:
      'আসসালামু আলাইকুম! আলতু-ফালতু পিরিতের আলাপ না করে দরকারি কথা বলেন — ঢাকার কোন এলাকায়, কোন গাড়ির জন্য পার্কিং খুঁজছেন বা কী জানতে চান?',
    facilities: [],
  },
])

function scrollToBottom() {
  nextTick(() => {
    if (chatBodyRef.value) {
      chatBodyRef.value.scrollTop = chatBodyRef.value.scrollHeight
    }
  })
}

function speakText(text) {
  if (!voiceEnabled.value || typeof window === 'undefined' || !('speechSynthesis' in window)) return
  try {
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.lang = /[\u0980-\u09FF]/.test(text) ? 'bn-BD' : 'en-US'
    window.speechSynthesis.speak(utter)
  } catch {
    // Ignore speech synthesis errors
  }
}

async function handleSend() {
  const text = inputText.value.trim()
  if (!text || isSending.value) return

  voiceError.value = ''
  messages.value.push({
    id: Date.now(),
    role: 'user',
    content: text,
    facilities: [],
  })
  inputText.value = ''
  isSending.value = true
  scrollToBottom()

  try {
    const history = messages.value.map((m) => ({ role: m.role, content: m.content }))
    const { reply, facilities } = await sendAskParklyMessage(history)

    messages.value.push({
      id: Date.now() + 1,
      role: 'assistant',
      content: reply,
      facilities: facilities || [],
    })
    speakText(reply)
  } finally {
    isSending.value = false
    scrollToBottom()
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
  recognition.lang = voiceLang.value
  recognition.interimResults = false
  recognition.maxAlternatives = 1

  recognition.onstart = () => {
    isListening.value = true
  }
  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript || ''
    if (transcript) {
      inputText.value = transcript
      handleSend()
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

function previewOnMap(facility) {
  if (facility.thana) {
    searchFilters.setThana(facility.thana)
  }
  parkingStore.selectFacility(facility.id)
  router.push({ path: '/find-parking', query: { facility: facility.id } })
}

function openDetails(facility) {
  router.push(`/parking/${facility.id}`)
}

onBeforeUnmount(() => {
  try {
    if (recognition) recognition.stop()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  } catch {
    // Ignore cleanup
  }
})
</script>

<template>
  <div class="ask-parkly-page">
    <div class="chat-shell">
      <!-- Chat Header -->
      <header class="chat-header">
        <div class="chat-brand">
          <img src="/logo.png" alt="Parkly" class="chat-logo" />
          <div>
            <h1 class="chat-title">Ask Parkly AI</h1>
            <p class="chat-sub">Multi-language & Voice Assistant · 108 Dhaka Hubs</p>
          </div>
        </div>

        <div class="chat-header-controls">
          <select v-model="voiceLang" class="lang-select" aria-label="Voice Language">
            <option value="bn-BD">বাংলা (Voice)</option>
            <option value="en-US">English (Voice)</option>
          </select>

          <button
            type="button"
            class="voice-toggle-btn"
            :class="{ 'is-on': voiceEnabled }"
            @click="voiceEnabled = !voiceEnabled"
          >
            {{ voiceEnabled ? 'Speaker: ON' : 'Speaker: OFF' }}
          </button>
        </div>
      </header>

      <!-- Messages Body -->
      <div ref="chatBodyRef" class="chat-messages">
        <div
          v-for="msg in messages"
          :key="msg.id"
          class="msg-row"
          :class="msg.role === 'user' ? 'is-user' : 'is-ai'"
        >
          <div class="msg-bubble">
            <p class="msg-text">{{ msg.content }}</p>

            <!-- Clickable Facility Links -->
            <div v-if="msg.facilities && msg.facilities.length > 0" class="msg-facilities">
              <div v-for="fac in msg.facilities" :key="fac.id" class="fac-chat-card">
                <div class="fac-chat-info">
                  <strong>{{ fac.name }}</strong>
                  <span>{{ fac.address_text }}</span>
                  <span class="fac-meta">
                    ৳{{ fac.vehicle_rates?.[0]?.rate_amount || 50 }}/hr ·
                    {{ fac.availabilities?.[0]?.available_slots ?? 10 }} slots
                  </span>
                </div>
                <div class="fac-chat-actions">
                  <button type="button" class="btn-map-preview" @click="previewOnMap(fac)">
                    Preview on Map
                  </button>
                  <button type="button" class="btn-view-details" @click="openDetails(fac)">
                    View Details →
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="isSending" class="msg-row is-ai">
          <div class="msg-bubble is-typing">Thinking...</div>
        </div>
      </div>

      <p v-if="voiceError" class="voice-error-bar">{{ voiceError }}</p>

      <!-- Input Bar -->
      <form class="chat-input-bar" @submit.prevent="handleSend">
        <button
          type="button"
          class="mic-btn"
          :class="{ 'is-listening': isListening }"
          :title="isListening ? 'Stop listening' : 'Speak in Bangla or English'"
          @click="toggleVoiceInput"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line x1="12" y1="19" x2="12" y2="22" />
          </svg>
        </button>

        <input
          v-model="inputText"
          type="text"
          class="chat-text-input"
          placeholder="যেকোনো ভাষায় লিখুন বা মাইকে বলুন (যেমন: গুলশান রোড ১১ এর কাছে পার্কিং)..."
        />

        <button type="submit" class="send-btn" :disabled="!inputText.trim() || isSending">
          Send
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.ask-parkly-page {
  min-height: calc(100vh - var(--nav-h, 72px));
  padding: calc(var(--nav-h, 72px) + 24px) 16px 40px;
  background-color: var(--color-bg);
  display: flex;
  justify-content: center;
}

.chat-shell {
  width: 100%;
  max-width: 860px;
  height: 76vh;
  min-height: 520px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--color-border);
  background-color: var(--color-surface);
  flex-wrap: wrap;
}

.chat-brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.chat-logo {
  width: 34px;
  height: 34px;
  object-fit: contain;
}

.chat-title {
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--color-text);
  margin: 0;
}

.chat-sub {
  font-size: 0.75rem;
  color: var(--color-text-muted);
  margin: 0;
}

.chat-header-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}

.lang-select,
.voice-toggle-btn {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.voice-toggle-btn.is-on {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: #FFFFFF;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.msg-row {
  display: flex;
}

.msg-row.is-user {
  justify-content: flex-end;
}

.msg-row.is-ai {
  justify-content: flex-start;
}

.msg-bubble {
  max-width: 82%;
  padding: 12px 16px;
  border-radius: 14px;
  font-size: 0.9rem;
  line-height: 1.55;
}

.msg-row.is-user .msg-bubble {
  background-color: var(--color-primary);
  color: #FFFFFF;
  border-bottom-right-radius: 4px;
}

.msg-row.is-ai .msg-bubble {
  background-color: var(--color-bg);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-bottom-left-radius: 4px;
}

.msg-text {
  margin: 0;
  white-space: pre-wrap;
}

.msg-facilities {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fac-chat-card {
  padding: 10px 12px;
  border-radius: 10px;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fac-chat-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 0.8rem;
}

.fac-meta {
  color: var(--color-primary);
  font-weight: 700;
}

.fac-chat-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.btn-map-preview,
.btn-view-details {
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-map-preview {
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  color: var(--color-text);
}

.btn-view-details {
  background-color: var(--color-primary);
  border: none;
  color: #FFFFFF;
}

.voice-error-bar {
  margin: 0;
  padding: 6px 16px;
  font-size: 0.75rem;
  color: #DC2626;
  background-color: rgba(220, 38, 38, 0.08);
}

.chat-input-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  border-top: 1px solid var(--color-border);
  background-color: var(--color-surface);
}

.mic-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.mic-btn.is-listening {
  background-color: #DC2626;
  border-color: #DC2626;
  color: #FFFFFF;
  animation: mic-pulse 1.2s infinite;
}

@keyframes mic-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
}

.chat-text-input {
  flex: 1;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background-color: var(--color-bg);
  color: var(--color-text);
  font-size: 0.875rem;
  outline: none;
}

.chat-text-input:focus {
  border-color: var(--color-primary);
}

.send-btn {
  padding: 10px 20px;
  border-radius: 999px;
  border: none;
  background-color: var(--color-primary);
  color: #FFFFFF;
  font-size: 0.875rem;
  font-weight: 600;
  cursor: pointer;
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>

