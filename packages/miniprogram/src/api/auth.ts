import http from "./request";
import type { UserInfo } from "@/store/auth";

export interface LoginByPasswordParams {
  phone: string;
  password: string;
}

export interface LoginByWechatParams {
  code: string; // wx.login 返回的 code
}

export interface LoginResult {
  token: string;
  userInfo: UserInfo;
}

export interface RegisterBasicInfoParams {
  realName: string;
  gender: number;
  age: number;
  education: string;
  school: string;
  disabilityTypes: string[];
  disabilityLevel: string;
  disabilityCertImages: string[]; // 残疾证照片 URL 列表
  phone: string;
  password: string;
}

export interface RegisterResumeParams {
  uploadMode: "file" | "manual";
  resumeFileUrl?: string;
  jobFields: string[];         // 工作领域
  workExperiences?: WorkExperience[];
}

export interface WorkExperience {
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description: string;
}

export interface RegisterExtraInfoParams {
  skills: string[];          // 特殊技能
  certImages: string[];      // 资格证书图片
  highlights: string;        // 能力亮点
}

/** 手机号+密码登录 */
export function loginByPassword(params: LoginByPasswordParams) {
  return http.post<LoginResult>("/auth/login/password", params, {
    showLoading: true,
    loadingText: "登录中...",
  });
}

/** 微信授权登录 */
export function loginByWechat(params: LoginByWechatParams) {
  return http.post<LoginResult>("/auth/login/wechat", params, {
    showLoading: true,
    loadingText: "登录中...",
  });
}

/** 发送短信验证码 */
export function sendSmsCode(phone: string) {
  return http.post<void>("/auth/sms/send", { phone });
}

/** 验证码登录/注册 */
export function loginBySms(phone: string, code: string) {
  return http.post<LoginResult>("/auth/login/sms", { phone, code });
}

/** 注册 - 基本信息 */
export function registerBasicInfo(params: RegisterBasicInfoParams) {
  return http.post<{ userId: string }>("/auth/register/basic", params, {
    showLoading: true,
    loadingText: "提交中...",
  });
}

/** 注册 - 简历信息 */
export function registerResume(params: RegisterResumeParams) {
  return http.post<void>("/auth/register/resume", params, {
    showLoading: true,
    loadingText: "保存中...",
  });
}

/** 注册 - 补充资料 */
export function registerExtraInfo(params: RegisterExtraInfoParams) {
  return http.post<void>("/auth/register/extra", params, {
    showLoading: true,
    loadingText: "提交审核...",
  });
}

/** 获取当前用户信息 */
export function getUserInfo() {
  return http.get<UserInfo>("/user/me");
}

/** 修改密码 */
export function changePassword(oldPassword: string, newPassword: string) {
  return http.post<void>("/user/password", { oldPassword, newPassword });
}

/** 上传文件（图片/简历）*/
export function uploadFile(filePath: string, type: "image" | "resume"): Promise<string> {
  const token = uni.getStorageSync("token");
  return new Promise((resolve, reject) => {
    uni.uploadFile({
      url: `https://api.easypin.com/v1/upload/${type}`,
      filePath,
      name: "file",
      header: { Authorization: `Bearer ${token}` },
      success: (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.code === 0 || data.code === 200) {
            resolve(data.data.url as string);
          } else {
            uni.showToast({ title: data.message || "上传失败", icon: "none" });
            reject(new Error(data.message));
          }
        } catch {
          reject(new Error("上传响应解析失败"));
        }
      },
      fail: reject,
    });
  });
}
