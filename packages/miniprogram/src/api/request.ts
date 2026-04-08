import { useAuthStore } from "@/store/auth";

const BASE_URL = "https://api.easypin.com/v1"; // 替换为实际后端地址

interface RequestOptions {
  url: string;
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  data?: Record<string, unknown>;
  header?: Record<string, string>;
  showLoading?: boolean;
  loadingText?: string;
}

interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

function request<T = unknown>(options: RequestOptions): Promise<T> {
  const {
    url,
    method = "GET",
    data,
    header = {},
    showLoading = false,
    loadingText = "加载中...",
  } = options;

  if (showLoading) {
    uni.showLoading({ title: loadingText, mask: true });
  }

  // 获取 token
  const token = uni.getStorageSync("token");
  if (token) {
    header["Authorization"] = `Bearer ${token}`;
  }
  header["Content-Type"] = "application/json";

  return new Promise((resolve, reject) => {
    uni.request({
      url: `${BASE_URL}${url}`,
      method,
      data,
      header,
      success: (res) => {
        if (showLoading) uni.hideLoading();

        const response = res.data as ApiResponse<T>;

        if (res.statusCode === 401) {
          // Token 过期，跳转登录
          uni.showToast({ title: "登录已过期，请重新登录", icon: "none" });
          const authStore = useAuthStore();
          authStore.logout();
          reject(new Error("Unauthorized"));
          return;
        }

        if (res.statusCode >= 200 && res.statusCode < 300) {
          if (response.code === 0 || response.code === 200) {
            resolve(response.data);
          } else {
            uni.showToast({
              title: response.message || "请求失败",
              icon: "none",
            });
            reject(new Error(response.message));
          }
        } else {
          uni.showToast({
            title: `服务器错误 (${res.statusCode})`,
            icon: "none",
          });
          reject(new Error(`HTTP ${res.statusCode}`));
        }
      },
      fail: (err) => {
        if (showLoading) uni.hideLoading();
        uni.showToast({ title: "网络异常，请检查连接", icon: "none" });
        reject(err);
      },
    });
  });
}

export const http = {
  get<T = unknown>(url: string, data?: Record<string, unknown>, opts?: Partial<RequestOptions>) {
    return request<T>({ ...opts, url, method: "GET", data });
  },
  post<T = unknown>(url: string, data?: Record<string, unknown>, opts?: Partial<RequestOptions>) {
    return request<T>({ ...opts, url, method: "POST", data });
  },
  put<T = unknown>(url: string, data?: Record<string, unknown>, opts?: Partial<RequestOptions>) {
    return request<T>({ ...opts, url, method: "PUT", data });
  },
  delete<T = unknown>(url: string, data?: Record<string, unknown>, opts?: Partial<RequestOptions>) {
    return request<T>({ ...opts, url, method: "DELETE", data });
  },
  patch<T = unknown>(url: string, data?: Record<string, unknown>, opts?: Partial<RequestOptions>) {
    return request<T>({ ...opts, url, method: "PATCH", data });
  },
};

export default http;
