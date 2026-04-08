import http from "./request";

export type ApplicationStatus =
  | "submitted"    // 已投递
  | "viewed"       // 已查看
  | "interviewing" // 面试中
  | "offered"      // 已录用
  | "rejected"     // 未通过
  | "withdrawn";   // 已撤回

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  companyLogo: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  salary: string;
  city: string;
}

export interface Interview {
  id: string;
  applicationId: string;
  jobTitle: string;
  company: string;
  companyLogo: string;
  interviewType: "online" | "offline" | "phone";
  scheduledAt: string;
  address?: string;
  meetingLink?: string;
  interviewerName: string;
  interviewerTitle: string;
  status: "pending" | "confirmed" | "negotiating" | "declined" | "completed";
  notes?: string;
}

/** 投递职位 */
export function applyJob(jobId: string, coverLetter?: string) {
  return http.post<{ applicationId: string }>("/applications", {
    jobId,
    coverLetter,
  });
}

/** 获取投递记录列表 */
export function getApplications(
  status?: ApplicationStatus | "all",
  page = 1,
  pageSize = 20
) {
  return http.get<{
    list: Application[];
    total: number;
  }>("/applications", { status: status === "all" ? undefined : status, page, pageSize });
}

/** 撤回投递 */
export function withdrawApplication(applicationId: string) {
  return http.patch<void>(`/applications/${applicationId}/withdraw`);
}

/** 获取面试列表 */
export function getInterviews(page = 1, pageSize = 20) {
  return http.get<{ list: Interview[]; total: number }>("/interviews", {
    page,
    pageSize,
  });
}

/** 获取面试详情 */
export function getInterviewDetail(interviewId: string) {
  return http.get<Interview>(`/interviews/${interviewId}`);
}

/** 确认面试 */
export function confirmInterview(interviewId: string) {
  return http.patch<void>(`/interviews/${interviewId}/confirm`);
}

/** 协商面试时间 */
export function negotiateInterview(
  interviewId: string,
  proposedTime: string,
  message?: string
) {
  return http.patch<void>(`/interviews/${interviewId}/negotiate`, {
    proposedTime,
    message,
  });
}

/** 婉拒面试 */
export function declineInterview(interviewId: string, reason?: string) {
  return http.patch<void>(`/interviews/${interviewId}/decline`, { reason });
}
