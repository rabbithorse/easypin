import { defineStore } from 'pinia'

export const useJobPreferenceStore = defineStore('jobPreference', {
  state: () => ({
    industries: [] as string[],
    salary_min: null as number | null,
    salary_max: null as number | null,
    work_type: '' as string,
    city: '' as string,
    remote_ok: false,
    accessibility_needs: [] as string[],
  }),
  getters: {
    hasPreference: (state) => !!(state.industries.length || state.city || state.accessibility_needs.length),
  },
  actions: {
    setPreference(pref: any) {
      Object.assign(this, pref)
    },
  },
})
