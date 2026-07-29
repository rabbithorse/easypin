// Canonical English enum values are stored in the DB; these map them to
// Chinese for display. Keep in sync with web-b eduMap / disabilityTypes.

export const DISABILITY_LABELS: Record<string, string> = {
  LIMB: '肢体',
  VISUAL: '视力',
  HEARING: '听力',
  SPEECH: '言语',
  INTELLECTUAL: '智力',
  MENTAL: '精神',
}

export const EDUCATION_LABELS: Record<string, string> = {
  ANY: '不限',
  JUNIOR_HIGH: '初中',
  HIGH_SCHOOL: '高中/中专',
  COLLEGE: '大专',
  BACHELOR: '本科',
  MASTER: '研究生及以上',
}

export function disabilityLabel(v: string): string {
  return DISABILITY_LABELS[v] || v || ''
}

export function educationLabel(v?: string | null): string {
  if (!v) return '不限'
  return EDUCATION_LABELS[v] || v
}

export const DISABILITY_OPTIONS = Object.entries(DISABILITY_LABELS).map(
  ([value, label]) => ({ value, label }),
)

export const EDUCATION_OPTIONS = [
  { value: '', label: '不限' },
  { value: 'JUNIOR_HIGH', label: '初中' },
  { value: 'HIGH_SCHOOL', label: '高中/中专' },
  { value: 'COLLEGE', label: '大专' },
  { value: 'BACHELOR', label: '本科' },
  { value: 'MASTER', label: '研究生及以上' },
]
