function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

const adminEmail = normalizeEmail(import.meta.env.VITE_ADMIN_EMAIL || 'jupiterthunder1996@gmail.com')

const approvedEmailSet = new Set(
  String(import.meta.env.VITE_APPROVED_EMAILS || '')
    .split(',')
    .map(normalizeEmail)
    .filter(Boolean)
)

export function getAdminEmail() {
  return adminEmail
}

export function isAdminEmail(email) {
  return normalizeEmail(email) === adminEmail
}

export function isApprovedByEnv(email) {
  const normalized = normalizeEmail(email)
  if (!normalized) return false
  if (!approvedEmailSet.size) return false
  return approvedEmailSet.has(normalized)
}

export function hasEnvApprovedEmailList() {
  return approvedEmailSet.size > 0
}
