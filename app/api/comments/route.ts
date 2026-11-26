import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { post_id, parent_id, author, password, content } = body

    if (!post_id || isNaN(parseInt(post_id))) {
      return NextResponse.json({ error: '잘못된 게시글 ID' }, { status: 400 })
    }
    if (!author?.trim()) return NextResponse.json({ error: '작성자를 입력해주세요.' }, { status: 400 })
    if (author.length > 60) return NextResponse.json({ error: '작성자명이 너무 깁니다.' }, { status: 400 })
    if (!password) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
    if (!content?.trim()) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })

    // Check post exists
    const posts = await sql`SELECT id FROM posts WHERE id = ${parseInt(post_id)}`
    if (posts.length === 0) return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 })

    // Validate parent_id if provided
    if (parent_id) {
      const parentComments = await sql`SELECT id FROM comments WHERE id = ${parseInt(parent_id)} AND post_id = ${parseInt(post_id)}`
      if (parentComments.length === 0) return NextResponse.json({ error: '부모 댓글을 찾을 수 없습니다.' }, { status: 404 })
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const result = await sql`
      INSERT INTO comments (post_id, parent_id, author, password_hash, content)
      VALUES (
        ${parseInt(post_id)},
        ${parent_id ? parseInt(parent_id) : null},
        ${author.trim()},
        ${passwordHash},
        ${content.trim()}
      )
      RETURNING id, post_id, parent_id, author, content, created_at
    `

    return NextResponse.json(result[0], { status: 201 })
  } catch (error) {
    console.error('POST /api/comments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
