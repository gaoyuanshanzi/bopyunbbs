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

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const postId = parsePositiveId(id)
    if (!postId) {
      return NextResponse.json({ error: '잘못된 게시글 ID입니다.' }, { status: 400 })
    }

    const updated = await sql`
      UPDATE posts
      SET view_count = view_count + 1
      WHERE id = ${postId}
      RETURNING id, title, content, author, view_count, created_at, updated_at
    `
    if (updated.length === 0) {
      return NextResponse.json({ error: '존재하지 않는 게시글입니다.' }, { status: 404 })
    }

    const comments = await sql`
      SELECT id, post_id, parent_id, author, content, created_at
      FROM comments
      WHERE post_id = ${postId}
      ORDER BY created_at ASC, id ASC
    `

    const adminStatus = await isAdmin()

    return NextResponse.json({ post: updated[0], comments, isAdmin: adminStatus })
  } catch (error) {
    return dbErrorResponse(error, 'GET /api/posts/[id]')
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const postId = parsePositiveId(id)
    if (!postId) {
      return NextResponse.json({ error: '잘못된 게시글 ID입니다.' }, { status: 400 })
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    const { title, content, password } = body as Record<string, unknown>
    const trimmedTitle = typeof title === 'string' ? title.trim() : ''
    const trimmedContent = typeof content === 'string' ? content.trim() : ''
    const rawPassword = typeof password === 'string' ? password : ''

    if (!trimmedTitle) return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 })
    if (trimmedTitle.length > 200) {
      return NextResponse.json({ error: '제목은 200자 이하로 입력해주세요.' }, { status: 400 })
    }
    if (!trimmedContent) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })
    if (trimmedContent.length > 20000) {
      return NextResponse.json({ error: '본문은 20,000자 이하로 입력해주세요.' }, { status: 400 })
    }

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      if (!rawPassword) {
        return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
      }

      const posts = await sql`SELECT password_hash FROM posts WHERE id = ${postId}`
      if (posts.length === 0) {
        return NextResponse.json({ error: '존재하지 않는 게시글입니다.' }, { status: 404 })
      }

      const valid = await bcrypt.compare(rawPassword, posts[0].password_hash as string)
      if (!valid) {
        return NextResponse.json({ error: '비밀번호가 일치하지 않습니다.' }, { status: 403 })
      }
    }

    const result = await sql`
      UPDATE posts
      SET title = ${trimmedTitle}, content = ${trimmedContent}, updated_at = NOW()
      WHERE id = ${postId}
      RETURNING id
    `
    if (result.length === 0) {
      return NextResponse.json({ error: '존재하지 않는 게시글입니다.' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return dbErrorResponse(error, 'PUT /api/posts/[id]')
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const postId = parsePositiveId(id)
    if (!postId) {
      return NextResponse.json({ error: '잘못된 게시글 ID입니다.' }, { status: 400 })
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

      const posts = await sql`SELECT password_hash FROM posts WHERE id = ${postId}`
      if (posts.length === 0) {
        return NextResponse.json({ error: '존재하지 않는 게시글입니다.' }, { status: 404 })
      }

      const valid = await bcrypt.compare(rawPassword, posts[0].password_hash as string)
      if (!valid) {
        return NextResponse.json({ error: '비밀번호가 일치하지 않습니다.' }, { status: 403 })
      }
    }

    const result = await sql`DELETE FROM posts WHERE id = ${postId} RETURNING id`
    if (result.length === 0) {
      return NextResponse.json({ error: '존재하지 않는 게시글입니다.' }, { status: 404 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return dbErrorResponse(error, 'DELETE /api/posts/[id]')
  }
}
