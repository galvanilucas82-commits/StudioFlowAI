import { supabase, supabaseConfigured } from './supabase.js'

export async function signIn(email, password) {
  if (!supabaseConfigured) throw new Error('Configure o arquivo .env antes de usar o login online.')
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data
}
export async function signOut(){ if (supabase) await supabase.auth.signOut() }
export async function getSession(){ if (!supabase) return null; return (await supabase.auth.getSession()).data.session }
export async function getProfile(userId){
  const { data, error } = await supabase.from('profiles').select('*, salons(*)').eq('id', userId).single()
  if (error) throw error
  return data
}
