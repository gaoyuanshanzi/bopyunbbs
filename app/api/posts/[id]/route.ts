import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { isAdmin } from '@/lib/auth'
import bcrypt from 'bcryptjs'

interface RouteContext {
  params: Promise<{ id: string }>
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const postId = parseInt(id)
    if (isNaN(postId)) return NextResponse.json({ error: '잘못된 ID' }, { status: 400 })

    // Increment view count
    await sql`UPDATE posts SET view_count = view_count + 1 WHERE id = ${postId}`

    const posts = await sql`SELECT * FROM posts WHERE id = ${postId}`
    if (posts.length === 0) return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 })

    const comments = await sql`
      SELECT id, post_id, parent_id, author, content, created_at
      FROM comments
      WHERE post_id = ${postId}
      ORDER BY created_at ASC
    `

    const adminStatus = await isAdmin()
    const post = posts[0]
    // Don't expose password_hash
    const { password_hash: _, ...safePost } = post as typeof post & { password_hash: string }

    return NextResponse.json({ post: safePost, comments, isAdmin: adminStatus })
  } catch (error) {
    console.error('GET /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const postId = parseInt(id)
    if (isNaN(postId)) return NextResponse.json({ error: '잘못된 ID' }, { status: 400 })

    const body = await request.json()
    const { title, content, password } = body

    if (!title?.trim()) return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 })
    if (!content?.trim()) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      if (!password) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })

      const posts = await sql`SELECT password_hash FROM posts WHERE id = ${postId}`
      if (posts.length === 0) return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 })

      const valid = await bcrypt.compare(password, posts[0].password_hash as string)
      if (!valid) return NextResponse.json({ error: '비밀번호가 틀렸습니다.' }, { status: 403 })
    }

    await sql`
      UPDATE posts
      SET title = ${title.trim()}, content = ${content.trim()}, updated_at = NOW()
      WHERE id = ${postId}
    `

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('PUT /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params
    const postId = parseInt(id)
    if (isNaN(postId)) return NextResponse.json({ error: '잘못된 ID' }, { status: 400 })

    const adminStatus = await isAdmin()

    if (!adminStatus) {
      const body = await request.json()
      const { password } = body
      if (!password) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })

      const posts = await sql`SELECT password_hash FROM posts WHERE id = ${postId}`
      if (posts.length === 0) return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 })

      const valid = await bcrypt.compare(password, posts[0].password_hash as string)
      if (!valid) return NextResponse.json({ error: '비밀번호가 틀렸습니다.' }, { status: 403 })
    }

    const result = await sql`DELETE FROM posts WHERE id = ${postId} RETURNING id`
    if (result.length === 0) return NextResponse.json({ error: '게시글을 찾을 수 없습니다.' }, { status: 404 })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
