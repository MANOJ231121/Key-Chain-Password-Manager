<script setup>
const props = defineProps({
  src: {
    type: String,
    default: ''
  },
  caption: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: 'docs/public/screenshots/your-image.png'
  },
  ratio: {
    type: String,
    default: '16 / 9'
  }
})
</script>

<template>
  <figure class="screenshot-frame">
    <div class="screenshot-frame__surface" :style="{ aspectRatio: props.ratio }">
      <img
        v-if="props.src"
        :src="props.src"
        :alt="props.caption || 'Key-Chain screenshot'"
        loading="lazy"
      />
      <div v-else class="screenshot-frame__placeholder">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="4" width="18" height="14" rx="2" />
          <path d="M8 21h8M12 18v3M7 11l2.5-2.5L12 11l3-3 2 2" />
        </svg>
        <strong>Screenshot placeholder</strong>
        <span>Add the image file, then pass its public path to this component.</span>
        <code>{{ props.hint }}</code>
      </div>
    </div>
    <figcaption v-if="props.caption">{{ props.caption }}</figcaption>
  </figure>
</template>

<style scoped>
.screenshot-frame {
  margin: 1.75rem 0;
}

.screenshot-frame__surface {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px dashed var(--vp-c-divider);
  border-radius: 14px;
  background:
    linear-gradient(135deg, rgba(37, 99, 235, 0.06), transparent 55%),
    var(--vp-c-bg-soft);
}

.screenshot-frame__surface img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.screenshot-frame__placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.55rem;
  padding: 2rem;
  text-align: center;
  color: var(--vp-c-text-2);
}

.screenshot-frame__placeholder svg {
  width: 44px;
  height: 44px;
  fill: none;
  stroke: var(--vp-c-brand-1);
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
  opacity: 0.85;
}

.screenshot-frame__placeholder strong {
  color: var(--vp-c-text-1);
  font-size: 0.95rem;
}

.screenshot-frame__placeholder span {
  max-width: 34rem;
  font-size: 0.85rem;
  line-height: 1.5;
}

.screenshot-frame__placeholder code {
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 0.78rem;
}

.screenshot-frame figcaption {
  margin-top: 0.7rem;
  color: var(--vp-c-text-3);
  font-size: 0.82rem;
  text-align: center;
}
</style>
