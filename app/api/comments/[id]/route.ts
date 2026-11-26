import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { isAdmin } from '@/lib/auth'
import bcrypt from 'bcryptjs'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const commentId = parseInt(id)
    if (isNaN(commentId)) return NextResponse.json({ error: '잘못된 ID' }, { status: 400 })

    const body = await request.json()
    const { content, password } = body

    if (!content?.trim()) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })
    if (content.trim().length > 2000) {
      return NextResponse.json({ error: '댓글은 2000자 이하로 입력해주세요.' }, { status: 400 })
    }

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      if (!password) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })

      const comments = await sql`SELECT password_hash FROM comments WHERE id = ${commentId}`
      if (comments.length === 0) return NextResponse.json({ error: '댓글을 찾을 수 없습니다.' }, { status: 404 })

      const valid = await bcrypt.compare(password, comments[0].password_hash as string)
      if (!valid) return NextResponse.json({ error: '비밀번호가 틀렸습니다.' }, { status: 403 })
    }

    const result = await sql`
      UPDATE comments
      SET content = ${content.trim()}
      WHERE id = ${commentId}
      RETURNING id, post_id, parent_id, author, content, created_at
    `
    if (result.length === 0) return NextResponse.json({ error: '댓글을 찾을 수 없습니다.' }, { status: 404 })

    return NextResponse.json(result[0], { status: 200 })
  } catch (error) {
    console.error('PUT /api/comments/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const commentId = parseInt(id)
    if (isNaN(commentId)) return NextResponse.json({ error: '잘못된 ID' }, { status: 400 })

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      const body = await request.json()
      const { password } = body
      if (!password) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })

      const comments = await sql`SELECT password_hash FROM comments WHERE id = ${commentId}`
      if (comments.length === 0) return NextResponse.json({ error: '댓글을 찾을 수 없습니다.' }, { status: 404 })

      const valid = await bcrypt.compare(password, comments[0].password_hash as string)
      if (!valid) return NextResponse.json({ error: '비밀번호가 틀렸습니다.' }, { status: 403 })
    }

    const result = await sql`DELETE FROM comments WHERE id = ${commentId} RETURNING id`
    if (result.length === 0) return NextResponse.json({ error: '댓글을 찾을 수 없습니다.' }, { status: 404 })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/comments/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
