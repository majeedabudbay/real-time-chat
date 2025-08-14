import { defineStore } from 'pinia'
import { io } from 'socket.io-client'
import axios from 'axios'

export const useChatStore = defineStore('chat', {
  state: () => ({
    messages: [],
    socket: null,
    isConnected: false,
    typingUsers: new Set(),
    loading: false
  }),

  getters: {
    sortedMessages: (state) => {
      return [...state.messages].sort((a, b) => new Date(a.timestamp || a.createdAt) - new Date(b.timestamp || b.createdAt))
    }
  },

  actions: {
    async fetchMessages() {
      this.loading = true
      try {
        const response = await axios.get(`${import.meta.env.VITE_API_URL}/messages`)
        this.messages = response.data
      } catch (error) {
        console.error('Failed to fetch messages:', error)
      } finally {
        this.loading = false
      }
    },

    connectSocket(token) {
      if (this.socket) {
        this.socket.disconnect()
      }

      this.socket = io(import.meta.env.VITE_WS_URL, {
        auth: { token }
      })

      this.socket.on('connect', () => {
        console.log('Connected to chat server')
        this.isConnected = true
      })

      this.socket.on('disconnect', () => {
        console.log('Disconnected from chat server')
        this.isConnected = false
      })

      this.socket.on('connected', (data) => {
        console.log('Welcome message:', data.message)
      })

      this.socket.on('new_message', (message) => {
        this.messages.push(message)
      })

      this.socket.on('message_updated', ({ id, content, editedAt }) => {
        const idx = this.messages.findIndex(m => (m.id || m._id) === id)
        if (idx !== -1) {
          this.messages[idx].content = content
          this.messages[idx].editedAt = editedAt
        }
      })

      this.socket.on('message_deleted', ({ id, deletedAt }) => {
        const idx = this.messages.findIndex(m => (m.id || m._id) === id)
        if (idx !== -1) {
          this.messages[idx].deletedAt = deletedAt
        }
      })

      this.socket.on('user_typing', (user) => {
        this.typingUsers.add(user.username)
      })

      this.socket.on('user_stopped_typing', (user) => {
        this.typingUsers.delete(user.username)
      })

      this.socket.on('user_left', (user) => {
        console.log(`${user.username} left the chat`)
      })

      this.socket.on('error', (error) => {
        console.error('Socket error:', error)
      })
    },

    disconnectSocket() {
      if (this.socket) {
        this.socket.disconnect()
        this.socket = null
        this.isConnected = false
      }
    },

    sendMessage(content) {
      if (this.socket && this.isConnected && content.trim()) {
        this.socket.emit('send_message', { content: content.trim() })
      }
    },

    editMessage(messageId, content) {
      if (!content || !content.trim()) return
      const idx = this.messages.findIndex(m => (m.id || m._id) === messageId)
      if (idx !== -1) {
        this.messages[idx].content = content.trim()
        this.messages[idx].editedAt = new Date().toISOString()
      }
      if (this.socket && this.isConnected) {
        this.socket.emit('edit_message', { messageId, content: content.trim() })
      }
    },

    deleteMessage(messageId) {
      const idx = this.messages.findIndex(m => (m.id || m._id) === messageId)
      if (idx !== -1) {
        this.messages[idx].deletedAt = new Date().toISOString()
      }
      if (this.socket && this.isConnected) {
        this.socket.emit('delete_message', { messageId })
      }
    },

    startTyping() {
      if (this.socket && this.isConnected) {
        this.socket.emit('typing_start')
      }
    },

    stopTyping() {
      if (this.socket && this.isConnected) {
        this.socket.emit('typing_stop')
      }
    },

    clearMessages() {
      this.messages = []
    }
  }
})