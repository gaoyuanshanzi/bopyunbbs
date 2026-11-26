import { NextRequest, NextResponse } from 'next/server'
import { sql, dbErrorResponse } from '@/lib/db'
import bcrypt from 'bcryptjs'

type SearchType = 'all' | 'title_content' | 'author'
type SortOption = 'latest' | 'oldest' | 'comments' | 'views'

const VALID_SEARCH_TYPES = new Set<SearchType>(['all', 'title_content', 'author'])
const VALID_SORTS = new Set<SortOption>(['latest', 'oldest', 'comments', 'views'])

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const rawPage = parseInt(searchParams.get('page') || '1', 10)
    const rawLimit = parseInt(searchParams.get('limit') || '15', 10)
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
    const limit = Number.isFinite(rawLimit) ? Math.min(50, Math.max(1, rawLimit)) : 15

    const rawQ = (searchParams.get('q') || '').trim()
    const rawSearchType = (searchParams.get('searchType') || 'all') as SearchType
    const searchType: SearchType = VALID_SEARCH_TYPES.has(rawSearchType) ? rawSearchType : 'all'

    const rawSort = (searchParams.get('sort') || 'latest') as SortOption
    const sort: SortOption = VALID_SORTS.has(rawSort) ? rawSort : 'latest'

    const offset = (page - 1) * limit
    const hasQuery = rawQ.length > 0
    const pattern = hasQuery ? `%${escapeLikePattern(rawQ)}%` : ''

    const countResult = await sql`
      SELECT COUNT(*)::int AS total
      FROM posts p
      WHERE (
        ${!hasQuery}
        OR (
          (${searchType === 'all'} AND (
            p.title ILIKE ${pattern} ESCAPE '\'
            OR p.content ILIKE ${pattern} ESCAPE '\'
            OR p.author ILIKE ${pattern} ESCAPE '\'
          ))
          OR (${searchType === 'title_content'} AND (
            p.title ILIKE ${pattern} ESCAPE '\'
            OR p.content ILIKE ${pattern} ESCAPE '\'
          ))
          OR (${searchType === 'author'} AND (
            p.author ILIKE ${pattern} ESCAPE '\'
          ))
        )
      )
    `

    let posts
    if (sort === 'oldest') {
      posts = await sql`
        SELECT p.id, p.title, p.author, p.view_count, p.created_at,
               COUNT(c.id)::int AS comment_count
        FROM posts p
        LEFT JOIN comments c ON c.post_id = p.id
        WHERE (
          ${!hasQuery}
          OR (
            (${searchType === 'all'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
              OR p.author ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'title_content'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'author'} AND (
              p.author ILIKE ${pattern} ESCAPE '\'
            ))
          )
        )
        GROUP BY p.id
        ORDER BY p.created_at ASC, p.id ASC
        LIMIT ${limit} OFFSET ${offset}
      `
    } else if (sort === 'comments') {
      posts = await sql`
        SELECT p.id, p.title, p.author, p.view_count, p.created_at,
               COUNT(c.id)::int AS comment_count
        FROM posts p
        LEFT JOIN comments c ON c.post_id = p.id
        WHERE (
          ${!hasQuery}
          OR (
            (${searchType === 'all'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
              OR p.author ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'title_content'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'author'} AND (
              p.author ILIKE ${pattern} ESCAPE '\'
            ))
          )
        )
        GROUP BY p.id
        ORDER BY COUNT(c.id) DESC, p.created_at DESC, p.id DESC
        LIMIT ${limit} OFFSET ${offset}
      `
    } else if (sort === 'views') {
      posts = await sql`
        SELECT p.id, p.title, p.author, p.view_count, p.created_at,
               COUNT(c.id)::int AS comment_count
        FROM posts p
        LEFT JOIN comments c ON c.post_id = p.id
        WHERE (
          ${!hasQuery}
          OR (
            (${searchType === 'all'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
              OR p.author ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'title_content'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'author'} AND (
              p.author ILIKE ${pattern} ESCAPE '\'
            ))
          )
        )
        GROUP BY p.id
        ORDER BY p.view_count DESC, p.created_at DESC, p.id DESC
        LIMIT ${limit} OFFSET ${offset}
      `
    } else {
      posts = await sql`
        SELECT p.id, p.title, p.author, p.view_count, p.created_at,
               COUNT(c.id)::int AS comment_count
        FROM posts p
        LEFT JOIN comments c ON c.post_id = p.id
        WHERE (
          ${!hasQuery}
          OR (
            (${searchType === 'all'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
              OR p.author ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'title_content'} AND (
              p.title ILIKE ${pattern} ESCAPE '\'
              OR p.content ILIKE ${pattern} ESCAPE '\'
            ))
            OR (${searchType === 'author'} AND (
              p.author ILIKE ${pattern} ESCAPE '\'
            ))
          )
        )
        GROUP BY p.id
        ORDER BY p.created_at DESC, p.id DESC
        LIMIT ${limit} OFFSET ${offset}
      `
    }

    const total = Number(countResult[0]?.total ?? 0)
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      posts,
      total,
      page,
      limit,
      totalPages,
      q: rawQ,
      searchType,
      sort,
    })
  } catch (error) {
    return dbErrorResponse(error, 'GET /api/posts')
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '잘못된 요청 형식입니다.' }, { status: 400 })
    }

    const { title, author, password, content } = body as Record<string, unknown>

    const trimmedTitle = typeof title === 'string' ? title.trim() : ''
    const trimmedAuthor = typeof author === 'string' ? author.trim() : ''
    const trimmedContent = typeof content === 'string' ? content.trim() : ''
    const rawPassword = typeof password === 'string' ? password : ''

    if (!trimmedTitle) return NextResponse.json({ error: '제목을 입력해주세요.' }, { status: 400 })
    if (trimmedTitle.length > 200) {
      return NextResponse.json({ error: '제목은 200자 이하로 입력해주세요.' }, { status: 400 })
    }
    if (!trimmedAuthor) return NextResponse.json({ error: '작성자를 입력해주세요.' }, { status: 400 })
    if (trimmedAuthor.length > 60) {
      return NextResponse.json({ error: '작성자명은 60자 이하로 입력해주세요.' }, { status: 400 })
    }
    if (!rawPassword) return NextResponse.json({ error: '비밀번호를 입력해주세요.' }, { status: 400 })
    if (rawPassword.length < 4) {
      return NextResponse.json({ error: '비밀번호는 4자 이상이어야 합니다.' }, { status: 400 })
    }
    if (!trimmedContent) return NextResponse.json({ error: '내용을 입력해주세요.' }, { status: 400 })
    if (trimmedContent.length > 20000) {
      return NextResponse.json({ error: '본문은 20,000자 이하로 입력해주세요.' }, { status: 400 })
    }

    const passwordHash = await bcrypt.hash(rawPassword, 10)

    const result = await sql`
      INSERT INTO posts (title, content, author, password_hash)
      VALUES (${trimmedTitle}, ${trimmedContent}, ${trimmedAuthor}, ${passwordHash})
      RETURNING id
    `

    return NextResponse.json({ id: result[0].id }, { status: 201 })
  } catch (error) {
    return dbErrorResponse(error, 'POST /api/posts')
  }
}
