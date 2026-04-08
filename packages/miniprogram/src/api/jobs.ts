import http from "./request";

export interface Job {
  id: string;
  title: string;
  company: string;
  companyLogo: string;
  salary: string;          // 如 "5000-8000"
  salaryUnit: string;      // "元/月"
  city: string;
  district: string;
  workType: string;        // 全职/兼职/实习
  education: string;
  experience: string;
  accessibility: string[]; // 无障碍设施标签
  industry: string;
  publishedAt: string;
  isFavorited: boolean;
  tags: string[];
}

export interface JobDetail extends Job {
  description: string;
  requirements: string;
  benefits: string;
  companyIntro: string;
  companySize: string;
  companyType: string;
  hrName: string;
  hrTitle: string;
  address: string;
  longitude: number;
  latitude: number;
  accessibilityDetail: string; // 无障碍设施详细描述
  disabilityTypes: string[];   // 接受的残疾类型
}

export interface JobListParams {
  page?: number;
  pageSize?: number;
  keyword?: string;
  city?: string;
  jobType?: string;
  salaryMin?: number;
  salaryMax?: number;
  workType?: string;
  accessibility?: string;
  industry?: string;
}

export interface PageResult<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

/** 获取推荐职位列表 */
export function getRecommendedJobs(page = 1, pageSize = 20) {
  return http.get<PageResult<Job>>("/jobs/recommended", { page, pageSize });
}

/** 搜索职位 */
export function searchJobs(params: JobListParams) {
  return http.get<PageResult<Job>>("/jobs/search", params as Record<string, unknown>);
}

/** 获取职位详情 */
export function getJobDetail(jobId: string) {
  return http.get<JobDetail>(`/jobs/${jobId}`);
}

/** 收藏职位 */
export function favoriteJob(jobId: string) {
  return http.post<void>(`/jobs/${jobId}/favorite`);
}

/** 取消收藏 */
export function unfavoriteJob(jobId: string) {
  return http.delete<void>(`/jobs/${jobId}/favorite`);
}

/** 获取收藏职位列表 */
export function getFavoriteJobs(page = 1, pageSize = 20) {
  return http.get<PageResult<Job>>("/jobs/favorites", { page, pageSize });
}

/** 获取职位筛选选项 */
export function getFilterOptions() {
  return http.get<{
    cities: string[];
    industries: string[];
    jobTypes: string[];
    accessibility: string[];
  }>("/jobs/filter-options");
}
