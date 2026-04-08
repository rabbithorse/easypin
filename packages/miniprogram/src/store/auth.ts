import { defineStore } from "pinia";
import { ref, computed } from "vue";

export interface UserInfo {
  id: string;
  nickname: string;
  phone: string;
  avatar: string;
  realName: string;
  gender: number; // 0未知 1男 2女
  age: number;
  education: string;
  disabilityTypes: string[];
  disabilityLevel: string;
  reviewStatus: "pending" | "approved" | "rejected" | "none";
  profileCompleteness: number; // 0-100
}

export const useAuthStore = defineStore("auth", () => {
  const token = ref<string>("");
  const userInfo = ref<UserInfo | null>(null);
  const isLoading = ref(false);

  const isLoggedIn = computed(() => !!token.value);
  const isApproved = computed(() => userInfo.value?.reviewStatus === "approved");
  const isPending = computed(() => userInfo.value?.reviewStatus === "pending");

  /** 从本地存储恢复登录状态 */
  function initFromStorage() {
    try {
      const savedToken = uni.getStorageSync("token");
      const savedUser = uni.getStorageSync("userInfo");
      if (savedToken) {
        token.value = savedToken;
      }
      if (savedUser) {
        userInfo.value = JSON.parse(savedUser);
      }
    } catch (e) {
      console.error("读取本地存储失败", e);
    }
  }

  /** 登录成功后设置状态 */
  function setAuth(newToken: string, newUserInfo: UserInfo) {
    token.value = newToken;
    userInfo.value = newUserInfo;
    uni.setStorageSync("token", newToken);
    uni.setStorageSync("userInfo", JSON.stringify(newUserInfo));
  }

  /** 更新用户信息 */
  function updateUserInfo(partial: Partial<UserInfo>) {
    if (userInfo.value) {
      userInfo.value = { ...userInfo.value, ...partial };
      uni.setStorageSync("userInfo", JSON.stringify(userInfo.value));
    }
  }

  /** 登出 */
  function logout() {
    token.value = "";
    userInfo.value = null;
    uni.removeStorageSync("token");
    uni.removeStorageSync("userInfo");
    uni.reLaunch({ url: "/pages/login/index" });
  }

  return {
    token,
    userInfo,
    isLoading,
    isLoggedIn,
    isApproved,
    isPending,
    initFromStorage,
    setAuth,
    updateUserInfo,
    logout,
  };
});
