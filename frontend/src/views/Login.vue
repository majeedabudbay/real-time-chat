<template>
  <div class="login-container">
    <div class="login-card">
      <h1>Real-Time Chat</h1>
      <p class="subtitle">Choose a user to login</p>
      
      <form @submit.prevent="handleLogin" class="login-form">
        <div class="form-group user-group">
          <label>Select User:</label>
          <div class="user-selection">
            <label class="user-option" :class="{ selected: selectedUser === 'alice' }">
              <input 
                type="radio" 
                v-model="selectedUser" 
                value="alice"
                name="user"
              >
              <span class="user-avatar">👩</span>
              <span class="user-name">Alice</span>
            </label>
            
            <label class="user-option" :class="{ selected: selectedUser === 'bob' }">
              <input 
                type="radio" 
                v-model="selectedUser" 
                value="bob"
                name="user"
              >
              <span class="user-avatar">👨</span>
              <span class="user-name">Bob</span>
            </label>
          </div>
        </div>

        <div class="form-group">
          <label for="password">Password:</label>
          <div class="password-wrapper" :class="{ enabled: !!selectedUser }">
            <div 
              v-if="!selectedUser" 
              class="disabled-overlay" 
              @mousedown.prevent="showPasswordTooltipFn"
              @mouseenter="showTooltipIfNeeded"
              @mouseleave="hideTooltip"
              @focus="showTooltipIfNeeded"
              @blur="hideTooltip"
              tabindex="0"
            />
            <input
              id="password"
              :type="showPassword ? 'text' : 'password'"
              v-model="password"
              class="form-control"
              placeholder="Enter password"
              :disabled="!selectedUser"
              :title="!selectedUser ? 'Select a user first' : ''"
              required
            >
            <button 
              type="button" 
              class="toggle-visibility" 
              :aria-pressed="showPassword ? 'true' : 'false'"
              :disabled="!selectedUser"
              :title="showPassword ? 'Hide password' : 'Show password'"
              @click.prevent="toggleShowPassword"
            >
              <svg v-if="showPassword" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 3l18 18"/>
                <path d="M17.94 17.94A10.94 10.94 0 0112 20C7 20 3 16 1 12c.72-1.42 1.74-2.72 2.98-3.82"/>
                <path d="M20.02 15.02C21.26 13.92 22.28 12.62 23 11c-2-4-6-8-11-8-1.17 0-2.3.17-3.36.49"/>
                <path d="M9.88 9.88A3 3 0 0012 15a3 3 0 002.12-.88"/>
              </svg>
              <svg v-else xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            </button>
            <div v-show="!selectedUser && showPasswordTooltip" class="tooltip" role="tooltip">Select a user first</div>
          </div>
          <div v-if="!selectedUser" class="hint">Select a user to enable password</div>
          <div v-if="error" class="error" style="margin-top: 8px;">{{ error }}</div>
        </div>

        <button 
          type="submit" 
          class="btn btn-primary login-btn" 
          :disabled="loading || !selectedUser"
          :title="!selectedUser ? 'Select a user first' : ''"
        >
          {{ loading ? 'Logging in...' : 'Login' }}
        </button>
        <div v-if="success" class="success">{{ success }}</div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const selectedUser = ref('')
const password = ref('')
const showPasswordTooltip = ref(false)
const showPassword = ref(false)
const loading = ref(false)
const error = ref('')
const success = ref('')

const handleLogin = async () => {
  if (!selectedUser.value) {
    error.value = 'Please select a user'
    return
  }

  loading.value = true
  error.value = ''
  success.value = ''

  try {
    const result = await authStore.login(selectedUser.value, password.value)
    
    if (result.success) {
      success.value = 'Login successful! Redirecting...'
      setTimeout(() => {
        router.push('/chat')
      }, 1000)
    } else {
      error.value = result.message
    }
  } catch (err) {
    error.value = 'An unexpected error occurred'
  } finally {
    loading.value = false
  }
}

const showPasswordTooltipFn = () => {
  showTooltipIfNeeded()
}

const showTooltipIfNeeded = () => {
  if (!selectedUser.value) {
    showPasswordTooltip.value = true
  }
}

const hideTooltip = () => {
  showPasswordTooltip.value = false
}

const toggleShowPassword = () => {
  if (!selectedUser.value) return
  showPassword.value = !showPassword.value
}
</script>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 20px;
}

.login-card {
  background: white;
  padding: 40px;
  border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.login-card h1 {
  text-align: center;
  color: #333;
  margin-bottom: 10px;
  font-size: 28px;
}

.subtitle {
  text-align: center;
  color: #666;
  margin-bottom: 30px;
  font-size: 16px;
}

.login-form {
  margin-bottom: 30px;
}

.user-selection {
  display: flex;
  gap: 15px;
  margin-top: 10px;
  margin-bottom: 24px;
}

.user-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  padding: 15px;
  border: 2px solid #e9ecef;
  border-radius: 8px;
  transition: all 0.2s;
  flex: 1;
}

.user-option:hover {
  border-color: #007bff;
  background-color: #f8f9fa;
}

.user-option input[type="radio"] {
  display: none;
}

.user-option.selected {
  border-color: #007bff;
  background-color: #eef5ff;
  box-shadow: 0 0 0 3px rgba(0, 123, 255, 0.15);
}

.user-avatar {
  font-size: 32px;
  margin-bottom: 8px;
}

.user-name {
  font-weight: 500;
  font-size: 14px;
}

.login-btn {
  width: 100%;
  padding: 14px;
  font-size: 16px;
  margin-top: 10px;
}

.form-control:disabled {
  background-color: #f1f3f5;
  cursor: not-allowed;
}

.btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}

.password-wrapper {
  position: relative;
}

.disabled-overlay {
  position: absolute;
  inset: 0;
  z-index: 2;
  background: transparent;
}

.tooltip {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 6px;
  background: #111827;
  color: #fff;
  padding: 6px 10px;
  border-radius: 4px;
  font-size: 12px;
  white-space: nowrap;
  box-shadow: 0 8px 20px rgba(0,0,0,0.25);
  z-index: 3;
  opacity: 0.95;
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.tooltip::after {
  content: '';
  position: absolute;
  top: -6px;
  left: 12px;
  border-width: 6px;
  border-style: solid;
  border-color: transparent transparent #111827 transparent;
}

.hint {
  margin-top: 6px;
  font-size: 12px;
  color: #6b7280;
}

.toggle-visibility {
  position: absolute;
  top: 50%;
  right: 10px;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 18px;
  line-height: 1;
}

.toggle-visibility:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
</style>