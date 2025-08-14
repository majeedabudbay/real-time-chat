<template>
  <div class="chat-container">
    <div class="chat-header">
      <div class="header-content">
        <h1>Real-Time Chat</h1>
        <div class="user-info">
          <span class="user-avatar">👤</span>
          <span class="username">{{ currentUser?.displayName || currentUser?.username }}</span>
          <button @click="logout" class="btn btn-secondary logout-btn">Logout</button>
        </div>
      </div>
    </div>

    <div class="chat-main">
      <div class="chat-messages" ref="messagesContainer">
        <div v-if="loading" class="loading">
          <p>Loading messages...</p>
        </div>
        
        <div v-else-if="messages.length === 0" class="no-messages">
          <p>No messages yet. Start the conversation!</p>
        </div>
        
        <div v-else class="message-list">
          <div
            v-for="message in sortedMessages"
            :key="message.id || message._id"
            :class="['message', { 'own-message': message.senderId === (currentUser?.id || currentUser?._id), 'is-deleted': message.deletedAt }]"
          >
            <div class="message-header">
              <span class="message-author">{{ formatName(message.senderUsername) }}</span>
              <div v-if="message.senderId === (currentUser?.id || currentUser?._id) && !message.deletedAt" class="message-actions">
                <button class="icon-btn edit-btn" @click="startEditing(message)" aria-label="Edit message">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 20h9"/>
                    <path d="M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4 12.5-12.5z"/>
                  </svg>
                </button>
                <button class="icon-btn delete-btn" @click="confirmDelete(message)" aria-label="Delete message">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
                    <path d="M10 11v6"/>
                    <path d="M14 11v6"/>
                    <path d="M9 6V4a2 2 0 012-2h2a2 2 0 012 2v2"/>
                  </svg>
                </button>
              </div>
            </div>

            <div v-if="isEditing(message)" class="edit-row">
              <input v-model="editText" class="edit-input" @keyup.enter="saveEdit(message)" @keyup.esc="cancelEdit" />
              <button class="btn btn-primary small" @click="saveEdit(message)">Save</button>
              <button class="btn btn-secondary small" @click="cancelEdit">Cancel</button>
            </div>
            <div v-else class="message-content">
              <span v-if="message.deletedAt" class="deleted-text">Message deleted</span>
              <span v-else>{{ message.content }}</span>
              <span v-if="message.editedAt && !message.deletedAt" class="edited-badge">(edited)</span>
            </div>
            <div class="message-time">{{ formatTime(message.timestamp) }}</div>
          </div>
          <div ref="bottomRef" style="height: 1px;"></div>
        </div>

        <div v-if="typingUsers.size > 0" class="typing-indicator">
          <span class="typing-text">
            {{ Array.from(typingUsers).join(', ') }} {{ typingUsers.size === 1 ? 'is' : 'are' }} typing...
          </span>
        </div>
      </div>

      <div class="chat-input-container">
        <form @submit.prevent="sendMessage" class="chat-input-form">
          <input
            v-model="newMessage"
            type="text"
            class="chat-input"
            placeholder="Type your message..."
            @input="handleTyping"
            @blur="stopTyping"
            :disabled="!isConnected"
          >
          <button 
            type="submit" 
            class="btn btn-primary send-btn"
            :disabled="!newMessage.trim() || !isConnected"
          >
            Send
          </button>
        </form>
        
        <div v-if="!isConnected" class="connection-status">
          <span class="status-indicator offline"></span>
          Disconnected from chat server
        </div>
        <div v-else class="connection-status">
          <span class="status-indicator online"></span>
          Connected
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useChatStore } from '../stores/chat'

const router = useRouter()
const authStore = useAuthStore()
const chatStore = useChatStore()

const newMessage = ref('')
const messagesContainer = ref(null)
const bottomRef = ref(null)
const typingTimeout = ref(null)

const currentUser = computed(() => authStore.currentUser)
const messages = computed(() => chatStore.messages)
const sortedMessages = computed(() => chatStore.sortedMessages)
const isConnected = computed(() => chatStore.isConnected)
const typingUsers = computed(() => chatStore.typingUsers)
const loading = computed(() => chatStore.loading)

const editingId = ref(null)
const editText = ref('')

const isEditing = (message) => (message.id || message._id) === editingId.value
const startEditing = (message) => {
  editingId.value = message.id || message._id
  editText.value = message.content
}
const cancelEdit = () => {
  editingId.value = null
  editText.value = ''
}
const saveEdit = (message) => {
  if (!editText.value.trim()) return
  chatStore.editMessage(message.id || message._id, editText.value)
  cancelEdit()
}
const confirmDelete = (message) => {
  chatStore.deleteMessage(message.id || message._id)
}

watch(
  () => {
    if (!editingId.value) return null
    return chatStore.messages.find(m => (m.id || m._id) === editingId.value) || null
  },
  (msg) => {
    if (msg && msg.deletedAt) {
      cancelEdit()
    }
  }
)

onMounted(async () => {
  await chatStore.fetchMessages()
  
  if (authStore.token) {
    chatStore.connectSocket(authStore.token)
  }
  
  await nextTick()
  scrollToBottom()
})

onUnmounted(() => {
  chatStore.disconnectSocket()
  if (typingTimeout.value) {
    clearTimeout(typingTimeout.value)
  }
})

const sendMessage = () => {
  if (newMessage.value.trim() && isConnected.value) {
    chatStore.sendMessage(newMessage.value)
    newMessage.value = ''
    scrollToBottom()
  }
}

const handleTyping = () => {
  chatStore.startTyping()
  
  if (typingTimeout.value) {
    clearTimeout(typingTimeout.value)
  }
  
  typingTimeout.value = setTimeout(() => {
    chatStore.stopTyping()
  }, 1000)
}

const stopTyping = () => {
  chatStore.stopTyping()
  if (typingTimeout.value) {
    clearTimeout(typingTimeout.value)
  }
}

const scrollToBottom = () => {
  if (bottomRef.value) {
    bottomRef.value.scrollIntoView({ behavior: 'auto', block: 'end' })
  } else if (messagesContainer.value) {
    const el = messagesContainer.value
    el.scrollTop = el.scrollHeight
  }
}

const formatTime = (timestamp) => {
  const date = new Date(timestamp)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const logout = () => {
  authStore.logout()
  chatStore.disconnectSocket()
  router.push('/login')
}

const formatName = (name) => {
  if (!name || typeof name !== 'string') return ''
  return name.charAt(0).toUpperCase() + name.slice(1)
}

const lastMessageKey = computed(() => {
  const list = sortedMessages.value
  if (!list || list.length === 0) return null
  const last = list[list.length - 1]
  return last?.id || last?._id || last?.timestamp
})

watch(lastMessageKey, async () => {
  await nextTick()
  scrollToBottom()
})

watch(
  () => newMessage.value,
  async (val, oldVal) => {
    if (oldVal && !val) {
      await nextTick()
      scrollToBottom()
    }
  }
)
</script>

<style scoped>
.chat-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f8f9fa;
}

.chat-header {
  background: white;
  border-bottom: 1px solid #e9ecef;
  padding: 18px 24px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1200px;
  margin: 0 auto;
}

.chat-header h1 {
  margin: 0;
  color: #333;
  font-size: 24px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.user-avatar {
  font-size: 20px;
}

.username {
  font-weight: 500;
  color: #333;
}

.logout-btn {
  padding: 10px 18px;
  font-size: 12px;
  margin-left: 10px;
}

.chat-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  max-width: 1200px;
  margin: 0 auto;
  width: 100%;
  padding: 20px;
}

.chat-messages {
  flex: 1;
  background: white;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 20px;
  overflow-y: auto;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  min-height: 400px;
}

.loading, .no-messages {
  text-align: center;
  color: #666;
  padding: 40px;
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.message {
  padding: 12px 16px;
  background-color: #f8f9fa;
  border-radius: 18px;
  max-width: 65%;
  position: relative;
}

.own-message {
  align-self: flex-end;
  background-color: #007bff;
  color: white;
}

.message.is-deleted {
  background-color: #f1f3f5;
  color: #6b7280;
}

.message-header {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  margin-bottom: 6px;
  font-size: 12px;
}

.message-author {
  font-weight: 500;
}

.message-time {
  opacity: 0.6;
  font-size: 11px;
  margin-top: 6px;
}

.message-content {
  line-height: 1.4;
  word-wrap: break-word;
}

@media (hover: hover) and (pointer: fine) {
  .message-actions { opacity: 0; pointer-events: none; }
  .message:hover .message-actions { opacity: 1; pointer-events: auto; }
}

.message-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.icon-btn {
  background: transparent;
  border: none;
  cursor: pointer;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 6px;
  transition: transform 0.1s ease, background-color 0.15s ease;
}

.icon-btn svg {
  width: 14px;
  height: 14px;
}

.icon-btn:hover {
  transform: scale(1.08);
}

.edit-btn:hover {
  background-color: rgba(0, 123, 255, 0.12);
}

.delete-btn:hover {
  background-color: rgba(220, 53, 69, 0.12);
}

.edit-row {
  display: flex;
  gap: 8px;
  align-items: center;
}

.edit-input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #ddd;
  border-radius: 6px;
}

.btn.small {
  padding: 6px 10px;
  font-size: 12px;
}

.edited-badge {
  margin-left: 6px;
  font-size: 11px;
  opacity: 0.6;
}

.deleted-text {
  opacity: 0.6;
  font-style: italic;
}

.is-deleted {
  background-color: #f1f3f5;
}

.typing-indicator {
  padding: 10px 16px;
  color: #666;
  font-style: italic;
  font-size: 14px;
}

.typing-text {
  opacity: 0.7;
}

.chat-input-container {
  background: white;
  border-radius: 8px;
  padding: 16px 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  position: sticky;
  bottom: 0;
  z-index: 5;
}

.chat-input-form {
  display: flex;
  gap: 10px;
  margin-bottom: 15px;
}

.chat-input {
  flex: 1;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 6px;
  font-size: 14px;
}

.chat-input:focus {
  outline: none;
  border-color: #007bff;
  box-shadow: 0 0 0 2px rgba(0, 123, 255, 0.25);
}

.send-btn {
  padding: 12px 28px;
  white-space: nowrap;
}

.connection-status {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: #666;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.status-indicator.online {
  background-color: #28a745;
}

.status-indicator.offline {
  background-color: #dc3545;
}

@media (max-width: 768px) {
  .header-content {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  
  .chat-main {
    padding: 10px;
  }
  
  .message {
    max-width: 80%;
  }
  
  .chat-input-form {
    flex-direction: column;
  }
  
  .send-btn {
    width: 100%;
  }
}
</style>