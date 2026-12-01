<script setup>
import { computed, onMounted, ref } from 'vue'

const repo = 'MANOJ231121/Key-Chain-Password-Manager'
const stars = ref(null)
const loading = ref(true)

const label = computed(() => {
  if (loading.value) return '...'
  if (stars.value === null) return 'Star'
  if (stars.value >= 1000) return `${(stars.value / 1000).toFixed(1)}k`
  return String(stars.value)
})

onMounted(async () => {
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: { Accept: 'application/vnd.github+json' }
    })
    if (response.ok) {
      const data = await response.json()
      stars.value = data.stargazers_count
    }
  } catch {
    stars.value = null
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <a
    class="gh-stars"
    :href="`https://github.com/${repo}`"
    target="_blank"
    rel="noopener"
    :aria-label="`Star Key-Chain on GitHub, ${label} stars`"
  >
    <span class="gh-stars__logo" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.69c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.53 2.34 1.09 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
      </svg>
    </span>
    <span class="gh-stars__pill">
      <span class="gh-stars__count">{{ label }}</span>
      <span class="gh-stars__particles" aria-hidden="true">
        <i v-for="n in 5" :key="n" :style="{ '--i': n }">
          <svg viewBox="0 0 24 24" fill="currentColor">
            <path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.6Z" />
          </svg>
        </i>
      </span>
    </span>
  </a>
</template>

<style scoped>
.gh-stars {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  color: var(--vp-c-text-2);
  text-decoration: none;
}

.gh-stars__logo {
  display: inline-flex;
  width: 24px;
  height: 24px;
  transition: transform 0.3s ease, color 0.3s ease;
}

.gh-stars__logo svg {
  width: 100%;
  height: 100%;
}

.gh-stars__pill {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-width: 54px;
  justify-content: center;
  padding: 0.25rem 0.55rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  background: var(--vp-c-bg-soft);
  transition: border-color 0.3s ease, background 0.3s ease;
}

.gh-stars__count {
  font-size: 0.82rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.gh-stars__particles {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.gh-stars__particles i {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 11px;
  height: 11px;
  margin: -5px;
  color: #f59e0b;
  opacity: 0;
}

.gh-stars__particles svg {
  width: 100%;
  height: 100%;
}

.gh-stars:hover .gh-stars__logo {
  color: var(--vp-c-brand-1);
  transform: translateY(-2px) rotate(-6deg);
}

.gh-stars:hover .gh-stars__pill {
  border-color: var(--vp-c-brand-1);
}

.gh-stars:hover .gh-stars__particles i {
  animation: star-burst 0.85s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  animation-delay: calc(var(--i) * 45ms);
}

@keyframes star-burst {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.3) rotate(0deg);
  }
  35% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform:
      translate(calc((var(--i) - 3) * 9px), -18px)
      scale(1)
      rotate(140deg);
  }
}

@media (max-width: 720px) {
  .gh-stars__pill {
    display: none;
  }
}
</style>
