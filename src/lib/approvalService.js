import { supabase } from './supabase'
import { isAdminEmail, isApprovedByEnv, hasEnvApprovedEmailList } from './authAccess'

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

function toPlainError(error) {
  return new Error(error?.message || 'Unknown Supabase error')
}

export async function listApprovedEmails() {
  const { data, error } = await supabase
    .from('approved_emails')
    .select('email,created_at')
    .order('email', { ascending: true })

  if (error) throw toPlainError(error)
  return (data || []).map(row => ({
    email: normalizeEmail(row.email),
    createdAt: row.created_at || null,
  }))
}

export async function addApprovedEmail(email) {
  const normalized = normalizeEmail(email)
  if (!normalized) throw new Error('Email is required.')

  const { error } = await supabase
    .from('approved_emails')
    .upsert({ email: normalized }, { onConflict: 'email' })

  if (error) throw toPlainError(error)
}

export async function removeApprovedEmail(email) {
  const normalized = normalizeEmail(email)
  if (!normalized) throw new Error('Email is required.')

  const { error } = await supabase
    .from('approved_emails')
    .delete()
    .eq('email', normalized)

  if (error) throw toPlainError(error)
}

export async function isEmailApproved(email) {
  const normalized = normalizeEmail(email)
  if (!normalized) return false
  if (isAdminEmail(normalized)) return true

  const { data, error } = await supabase
    .from('approved_emails')
    .select('email')
    .eq('email', normalized)
    .maybeSingle()

  if (error) {
    if (hasEnvApprovedEmailList()) {
      return isApprovedByEnv(normalized)
    }
    throw toPlainError(error)
  }

  return !!data?.email
}
