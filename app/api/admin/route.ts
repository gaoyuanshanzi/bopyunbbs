import { NextRequest, NextResponse } from 'next/server'
import { isAdmin, setAdminCookie, clearAdminCookie, validateAdminCredentials } from '@/lib/auth'

export async function GET() {
  const adminStatus = await isAdmin()
  return NextResponse.json({ isAdmin: adminStatus })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, id, password } = body

    if (action === 'logout') {
      await clearAdminCookie()
      return NextResponse.json({ success: true, message: '로그아웃 되었습니다.' })
    }

    if (action === 'login') {
      if (!id || !password) {
        return NextResponse.json({ error: 'ID와 비밀번호를 입력해주세요.' }, { status: 400 })
      }

      const valid = validateAdminCredentials(id, password)
      if (!valid) {
        return NextResponse.json({ error: 'ID 또는 비밀번호가 틀렸습니다.' }, { status: 401 })
      }

      await setAdminCookie()
      return NextResponse.json({ success: true, message: '관리자로 로그인되었습니다.' })
    }

    return NextResponse.json({ error: '알 수 없는 작업입니다.' }, { status: 400 })
  } catch (error) {
    console.error('POST /api/admin error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
