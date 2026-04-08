import { defineStore } from "pinia";
import { ref, computed } from "vue";

export interface JobPreference {
  jobTypes: string[];       // 期望职位类型
  cities: string[];         // 期望城市
  salaryMin: number;        // 最低薪资（元/月）
  salaryMax: number;        // 最高薪资
  workTypes: string[];      // 工作性质: 全职/兼职/实习/远程
  accessibilityNeeds: string[]; // 无障碍需求
  industries: string[];     // 期望行业
}

export const useJobPreferenceStore = defineStore("jobPreference", () => {
  const preference = ref<JobPreference>({
    jobTypes: [],
    cities: [],
    salaryMin: 0,
    salaryMax: 0,
    workTypes: [],
    accessibilityNeeds: [],
    industries: [],
  });

  const hasPreference = computed(() => {
    const p = preference.value;
    return (
      p.jobTypes.length > 0 ||
      p.cities.length > 0 ||
      p.workTypes.length > 0
    );
  });

  function setPreference(newPref: Partial<JobPreference>) {
    preference.value = { ...preference.value, ...newPref };
    uni.setStorageSync("jobPreference", JSON.stringify(preference.value));
  }

  function loadFromStorage() {
    try {
      const saved = uni.getStorageSync("jobPreference");
      if (saved) {
        preference.value = JSON.parse(saved);
      }
    } catch (e) {
      console.error("加载求职偏好失败", e);
    }
  }

  function reset() {
    preference.value = {
      jobTypes: [],
      cities: [],
      salaryMin: 0,
      salaryMax: 0,
      workTypes: [],
      accessibilityNeeds: [],
      industries: [],
    };
    uni.removeStorageSync("jobPreference");
  }

  return {
    preference,
    hasPreference,
    setPreference,
    loadFromStorage,
    reset,
  };
});
