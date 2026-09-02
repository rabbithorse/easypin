import { defineStore } from 'pinia'

type FontSize = 'normal' | 'large' | 'xlarge'

export const useAccessibilityStore = defineStore('accessibility', {
  state: () => ({
    fontSize: 'normal' as FontSize,
    highContrast: false,
    reduceMotion: false,
  }),
  getters: {
    // Multiplier applied to rpx font-sizes via the `--font-scale` CSS variable.
    fontScale: (state): number => {
      if (state.fontSize === 'xlarge') return 1.3
      if (state.fontSize === 'large') return 1.15
      return 1
    },
    // Inline style to bind on a page root view so descendants can scale.
    rootStyle: (state): Record<string, string> => {
      const scale = state.fontScale
      return { '--font-scale': String(scale) }
    },
  },
  actions: {
    init() {
      const saved = uni.getStorageSync('accessibility')
      if (saved) Object.assign(this, typeof saved === 'string' ? JSON.parse(saved) : saved)
    },
    setFontSize(size: FontSize) {
      this.fontSize = size
      this.save()
    },
    toggleHighContrast() {
      this.highContrast = !this.highContrast
      this.save()
    },
    toggleReduceMotion() {
      this.reduceMotion = !this.reduceMotion
      this.save()
    },
    save() {
      uni.setStorageSync('accessibility', JSON.stringify({
        fontSize: this.fontSize,
        highContrast: this.highContrast,
        reduceMotion: this.reduceMotion,
      }))
    },
  },
})
