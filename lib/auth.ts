import { cookies } from 'next/headers'

const ADMIN_ID = process.env.ADMIN_ID || 'samuelhyun'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '123jesus'
const COOKIE_NAME = 'bbs_admin_session'
const COOKIE_VALUE = 'authenticated'

export async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies()
  const sessionCookie = cookieStore.get(COOKIE_NAME)
  return sessionCookie?.value === COOKIE_VALUE
}

export async function setAdminCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(COOKIE_NAME, COOKIE_VALUE, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24, // 24 hours
    path: '/',
  })
}

export async function clearAdminCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
}

export function validateAdminCredentials(id: string, password: string): boolean {
  return id === ADMIN_ID && password === ADMIN_PASSWORD
}
