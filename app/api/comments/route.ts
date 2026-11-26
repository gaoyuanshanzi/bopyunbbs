import { NextRequest, NextResponse } from 'next/server'
import { sql, dbErrorResponse } from '@/lib/db'
import bcrypt from 'bcryptjs'

function parsePositiveId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null
  }
  if (typeof raw === 'string' && /^\d+$/.test(raw)) {
    const num = Number(raw)
    return Number.isSafeInteger(num) && num > 0 ? num : null
  }
  return null
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    const { post_id, parent_id, author, password, content } = body as Record<string, unknown>

    const postId = parsePositiveId(post_id)
    if (!postId) {
      return NextResponse.json({ error: '잘못된 게시글 ID입니다.' }, { status: 400 })
    }

    let parentId: number | null = null
    if (parent_id !== undefined && parent_id !== null && parent_id !== '') {
      parentId = parsePositiveId(parent_id)
      if (!parentId) {
        return NextResponse.json({ error: '잘못된 부모 댓글 ID입니다.' }, { status: 400 })
      }
    }

    const trimmedAuthor = typeof author === 'string' ? author.trim() : ''
    const trimmedContent = typeof content === 'string' ? content.trim() : ''
    const rawPassword = typeof password === 'string' ? password : ''

    if (!trimmedAuthor) return NextResponse.json({ error: '작성자를 입력해주세요.' }, { status: 400 })
    if (trimmedAuthor.length > 60) {
      return NextResponse.json({ error: '작성자명은 60자 이하로 입력해주세요.' }, { status: 400 })
    }
    if (!rawPassword) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
    if (!trimmedContent) return NextResponse.json({ error: '댓글 내용을 입력해주세요.' }, { status: 400 })
    if (trimmedContent.length > 2000) {
      return NextResponse.json({ error: '댓글은 2,000자 이하로 입력해주세요.' }, { status: 400 })
    }

    const posts = await sql`SELECT id FROM posts WHERE id = ${postId}`
    if (posts.length === 0) {
      return NextResponse.json({ error: '존재하지 않는 게시글입니다.' }, { status: 404 })
    }

    if (parentId !== null) {
      const parentComments = await sql`
        SELECT id FROM comments WHERE id = ${parentId} AND post_id = ${postId}
      `
      if (parentComments.length === 0) {
        return NextResponse.json({ error: '답글을 달 부모 댓글을 찾을 수 없습니다.' }, { status: 404 })
      }
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10)

    const result = await sql`
      INSERT INTO comments (post_id, parent_id, author, password_hash, content)
      VALUES (${postId}, ${parentId}, ${trimmedAuthor}, ${passwordHash}, ${trimmedContent})
      RETURNING id, post_id, parent_id, author, content, created_at
    `

    return NextResponse.json(result[0], { status: 201 })
  } catch (error) {
    return dbErrorResponse(error, 'POST /api/comments')
  }
}
