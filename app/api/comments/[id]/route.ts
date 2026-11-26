import { NextRequest, NextResponse } from 'next/server'
import { sql, dbErrorResponse } from '@/lib/db'
import { isAdmin } from '@/lib/auth'
import bcrypt from 'bcryptjs'

interface RouteContext {
  params: Promise<{ id: string }>
}

function parsePositiveId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null
  const num = Number(raw)
  return Number.isSafeInteger(num) && num > 0 ? num : null
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const commentId = parsePositiveId(id)
    if (!commentId) {
      return NextResponse.json({ error: '잘못된 댓글 ID입니다.' }, { status: 400 })
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    const { content, password } = body as Record<string, unknown>
    const trimmedContent = typeof content === 'string' ? content.trim() : ''
    const rawPassword = typeof password === 'string' ? password : ''

    if (!trimmedContent) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })
    if (trimmedContent.length > 2000) {
      return NextResponse.json({ error: '댓글은 2,000자 이하로 입력해주세요.' }, { status: 400 })
    }

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      if (!rawPassword) {
        return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
      }

      const comments = await sql`SELECT password_hash FROM comments WHERE id = ${commentId}`
      if (comments.length === 0) {
        return NextResponse.json({ error: '존재하지 않는 댓글입니다.' }, { status: 404 })
      }

      const valid = await bcrypt.compare(rawPassword, comments[0].password_hash as string)
      if (!valid) {
        return NextResponse.json({ error: '비밀번호가 일치하지 않습니다.' }, { status: 403 })
      }
    }

    const result = await sql`
      UPDATE comments
      SET content = ${trimmedContent}
      WHERE id = ${commentId}
      RETURNING id, post_id, parent_id, author, content, created_at
    `
    if (result.length === 0) {
      return NextResponse.json({ error: '존재하지 않는 댓글입니다.' }, { status: 404 })
    }

    return NextResponse.json(result[0], { status: 200 })
  } catch (error) {
    return dbErrorResponse(error, 'PUT /api/comments/[id]')
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const commentId = parsePositiveId(id)
    if (!commentId) {
      return NextResponse.json({ error: '잘못된 댓글 ID입니다.' }, { status: 400 })
    }

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      const body = await request.json().catch(() => null)
      const rawPassword =
        body && typeof body === 'object' && typeof (body as Record<string, unknown>).password === 'string'
          ? ((body as Record<string, unknown>).password as string)
          : ''

      if (!rawPassword) {
        return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
      }

      const comments = await sql`SELECT password_hash FROM comments WHERE id = ${commentId}`
      if (comments.length === 0) {
        return NextResponse.json({ error: '존재하지 않는 댓글입니다.' }, { status: 404 })
      }

      const valid = await bcrypt.compare(rawPassword, comments[0].password_hash as string)
      if (!valid) {
        return NextResponse.json({ error: '비밀번호가 일치하지 않습니다.' }, { status: 403 })
      }
    }

    const result = await sql`DELETE FROM comments WHERE id = ${commentId} RETURNING id`
    if (result.length === 0) {
      return NextResponse.json({ error: '존재하지 않는 댓글입니다.' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return dbErrorResponse(error, 'DELETE /api/comments/[id]')
  }
}
