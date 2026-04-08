import { defineStore } from 'pinia'

type FontSize = 'normal' | 'large' | 'xlarge'

export const useAccessibilityStore = defineStore('accessibility', {
  state: () => ({
    fontSize: 'normal' as FontSize,
    highContrast: false,
    reduceMotion: false,
  }),
  actions: {
    init() {
      const saved = uni.getStorageSync('accessibility')
      if (saved) Object.assign(this, typeof saved === 'string' ? JSON.parse(saved) : saved)
      this.applySettings()
    },
    setFontSize(size: FontSize) {
      this.fontSize = size
      this.save()
      this.applySettings()
    },
    toggleHighContrast() {
      this.highContrast = !this.highContrast
      this.save()
    },
    toggleReduceMotion() {
      this.reduceMotion = !this.reduceMotion
      this.save()
    },
    applySettings() {
      // Inject CSS variables - uni-app uses px to rpx
      const fontMap: Record<FontSize, string> = {
        normal: '28rpx',
        large: '32rpx',
        xlarge: '36rpx',
      }
      // Note: in a real mini program, this would use uni.setPageStyle or conditional classes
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
