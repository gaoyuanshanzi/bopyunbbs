import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import bcrypt from 'bcryptjs'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '15')))
    const q = searchParams.get('q') || ''
    const offset = (page - 1) * limit

    let posts, countResult

    if (q) {
      const pattern = `%${q}%`
      posts = await sql`
        SELECT p.id, p.title, p.author, p.view_count, p.created_at,
               COUNT(c.id)::int AS comment_count
        FROM posts p
        LEFT JOIN comments c ON c.post_id = p.id
        WHERE p.title ILIKE ${pattern}
           OR p.content ILIKE ${pattern}
           OR p.author ILIKE ${pattern}
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      countResult = await sql`
        SELECT COUNT(*)::int AS total FROM posts
        WHERE title ILIKE ${`%${q}%`}
           OR content ILIKE ${`%${q}%`}
           OR author ILIKE ${`%${q}%`}
      `
    } else {
      posts = await sql`
        SELECT p.id, p.title, p.author, p.view_count, p.created_at,
               COUNT(c.id)::int AS comment_count
        FROM posts p
        LEFT JOIN comments c ON c.post_id = p.id
        GROUP BY p.id
        ORDER BY p.created_at DESC
        LIMIT ${limit} OFFSET ${offset}
      `
      countResult = await sql`SELECT COUNT(*)::int AS total FROM posts`
    }

    const total = countResult[0]?.total ?? 0
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({ posts, total, page, limit, totalPages })
  } catch (error) {
    console.error('GET /api/posts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { title, author, password, content } = body

    if (!title?.trim()) return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 })
    if (title.length > 200) return NextResponse.json({ error: '제목이 너무 깁니다.' }, { status: 400 })
    if (!author?.trim()) return NextResponse.json({ error: '작성자를 입력해주세요.' }, { status: 400 })
    if (author.length > 60) return NextResponse.json({ error: '작성자명이 너무 깁니다.' }, { status: 400 })
    if (!password) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
    if (password.length < 4) return NextResponse.json({ error: '비밀번호는 4자 이상이어야 합니다.' }, { status: 400 })
    if (!content?.trim()) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })

    const passwordHash = await bcrypt.hash(password, 10)

    const result = await sql`
      INSERT INTO posts (title, content, author, password_hash)
      VALUES (${title.trim()}, ${content.trim()}, ${author.trim()}, ${passwordHash})
      RETURNING id
    `

    return NextResponse.json({ id: result[0].id }, { status: 201 })
  } catch (error) {
    console.error('POST /api/posts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
