'use client'

import { useEffect, useState, useCallback, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

type SearchType = 'all' | 'title_content' | 'author'
type SortOption = 'latest' | 'oldest' | 'comments' | 'views'

interface Post {
  id: number
  title: string
  author: string
  comment_count: number
  view_count: number
  created_at: string
}

interface PostsResponse {
  posts: Post[]
  total: number
  page: number
  limit: number
  totalPages: number
}

const SEARCH_TYPE_LABELS: Record<SearchType, string> = {
  all: '전체',
  title_content: '제목+본문',
  author: '작성자',
}

const SORT_LABELS: Record<SortOption, string> = {
  latest: '최신순',
  oldest: '오래된순',
  comments: '댓글 많은순',
  views: '조회순',
}

function normalizeSearchType(val: string | null): SearchType {
  if (val === 'title_content' || val === 'author') return val
  return 'all'
}

function normalizeSort(val: string | null): SortOption {
  if (val === 'oldest' || val === 'comments' || val === 'views') return val
  return 'latest'
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const hours = diff / (1000 * 60 * 60)

  if (hours < 24 && hours >= 0) {
    return date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
  }
  return date.toLocaleDateString('ko-KR', { month: '2-digit', day: '2-digit' })
}

function PostListContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const rawPage = parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
  const q = (searchParams.get('q') || '').trim()
  const searchType = normalizeSearchType(searchParams.get('searchType'))
  const sort = normalizeSort(searchParams.get('sort'))

  const [data, setData] = useState<PostsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState('')
  const [searchInput, setSearchInput] = useState(q)
  const [selectedSearchType, setSelectedSearchType] = useState<SearchType>(searchType)

  useEffect(() => {
    setSearchInput(q)
    setSelectedSearchType(searchType)
  }, [q, searchType])

  const buildUrlParams = useCallback(
    (overrides: { q?: string; searchType?: SearchType; sort?: SortOption; page?: number }) => {
      const nextQ = (overrides.q ?? q).trim()
      const nextSearchType = overrides.searchType ?? searchType
      const nextSort = overrides.sort ?? sort
      const nextPage = overrides.page ?? page

      const params = new URLSearchParams()
      if (nextQ) {
        params.set('q', nextQ)
        if (nextSearchType !== 'all') params.set('searchType', nextSearchType)
      }
      if (nextSort !== 'latest') params.set('sort', nextSort)
      if (nextPage > 1) params.set('page', String(nextPage))
      return params
    },
    [q, searchType, sort, page]
  )

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
        searchType,
        sort,
      })
      if (q) params.set('q', q)

      const res = await fetch(`/api/posts?${params.toString()}`)
      const json = await res.json()
      if (!res.ok) {
        setErrorMsg(json.error || '게시글을 불러오지 못했습니다.')
        setData(null)
        return
      }
      setData(json)
    } catch {
      setErrorMsg('네트워크 연결에 문제가 발생했습니다. 잠시 후 다시 시도해주세요.')
      setData(null)
    } finally {
      setLoading(false)
    }
  }, [page, q, searchType, sort])

  useEffect(() => {
    fetchPosts()
  }, [fetchPosts])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchInput.trim()
    setSearchInput(trimmed)
    const params = buildUrlParams({
      q: trimmed,
      searchType: selectedSearchType,
      page: 1,
    })
    const queryStr = params.toString()
    router.push(queryStr ? `/?${queryStr}` : '/')
  }

  const handleSortChange = (nextSort: SortOption) => {
    const params = buildUrlParams({ sort: nextSort, page: 1 })
    const queryStr = params.toString()
    router.push(queryStr ? `/?${queryStr}` : '/')
  }

  const handleResetSearch = () => {
    setSearchInput('')
    setSelectedSearchType('all')
    const params = buildUrlParams({ q: '', searchType: 'all', page: 1 })
    const queryStr = params.toString()
    router.push(queryStr ? `/?${queryStr}` : '/')
  }

  const goToPage = (p: number) => {
    const params = buildUrlParams({ page: p })
    const queryStr = params.toString()
    router.push(queryStr ? `/?${queryStr}` : '/')
  }

  return (
    <div>
      {/* Search & Sort bar */}
      <div className="mb-4 flex flex-col sm:flex-row gap-2">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <select
            value={selectedSearchType}
            onChange={(e) => setSelectedSearchType(e.target.value as SearchType)}
            aria-label="검색 대상"
            className="border border-gray-300 rounded px-2.5 py-2 text-sm bg-white text-gray-700 focus:outline-none focus:border-blue-400"
          >
            {(Object.keys(SEARCH_TYPE_LABELS) as SearchType[]).map((key) => (
              <option key={key} value={key}>
                {SEARCH_TYPE_LABELS[key]}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="검색어를 입력하세요..."
            maxLength={100}
            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-gray-100 border border-gray-300 rounded text-sm hover:bg-gray-200 transition-colors shrink-0"
          >
            검색
          </button>
          {q && (
            <button
              type="button"
              onClick={handleResetSearch}
              title="검색 초기화"
              className="px-3 py-2 text-sm text-gray-500 border border-gray-200 rounded hover:text-gray-700 hover:bg-gray-50 shrink-0"
            >
              초기화
            </button>
          )}
        </form>

        <div className="flex items-center justify-end gap-2">
          <select
            value={sort}
            onChange={(e) => handleSortChange(e.target.value as SortOption)}
            aria-label="정렬 기준"
            className="border border-gray-300 rounded px-3 py-2 text-sm bg-white text-gray-700 focus:outline-none focus:border-blue-400"
          >
            {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {q && (
        <p className="mb-3 text-sm text-gray-500">
          [{SEARCH_TYPE_LABELS[searchType]}] &quot;{q}&quot; 검색 결과 {data?.total ?? 0}건
        </p>
      )}

      {/* Post table */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="text-center py-2.5 px-3 w-14 font-medium text-gray-600">번호</th>
              <th className="text-left py-2.5 px-3 font-medium text-gray-600">제목</th>
              <th className="text-center py-2.5 px-3 w-24 font-medium text-gray-600">작성자</th>
              <th className="text-center py-2.5 px-3 w-14 font-medium text-gray-600">조회</th>
              <th className="text-center py-2.5 px-3 w-20 font-medium text-gray-600">날짜</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  로딩 중...
                </td>
              </tr>
            ) : errorMsg ? (
              <tr>
                <td colSpan={5} className="text-center py-12">
                  <p className="text-sm text-red-500 mb-3">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={fetchPosts}
                    className="px-4 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-50 text-gray-700"
                  >
                    다시 시도
                  </button>
                </td>
              </tr>
            ) : !data || data.posts.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400">
                  {q ? '검색 조건에 맞는 게시글이 없습니다.' : '게시글이 없습니다.'}
                </td>
              </tr>
            ) : (
              data.posts.map((post, idx) => {
                const num = sort === 'oldest'
                  ? (page - 1) * 15 + idx + 1
                  : data.total - (page - 1) * 15 - idx
                return (
                  <tr key={post.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="text-center py-2.5 px-3 text-gray-400">{num}</td>
                    <td className="py-2.5 px-3">
                      <Link
                        href={`/post/${post.id}`}
                        className="text-gray-800 hover:text-blue-600 font-medium"
                      >
                        {post.title}
                        {post.comment_count > 0 && (
                          <span className="ml-1.5 text-blue-500 text-xs font-normal">
                            [{post.comment_count}]
                          </span>
                        )}
                      </Link>
                    </td>
                    <td className="text-center py-2.5 px-3 text-gray-500">{post.author}</td>
                    <td className="text-center py-2.5 px-3 text-gray-400">{post.view_count}</td>
                    <td className="text-center py-2.5 px-3 text-gray-400">{formatDate(post.created_at)}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="mt-4 flex justify-center gap-1 flex-wrap">
          <button
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            이전
          </button>
          {Array.from({ length: data.totalPages }, (_, i) => i + 1)
            .filter((p) => Math.abs(p - page) <= 3 || p === 1 || p === data.totalPages)
            .map((p, i, arr) => (
              <span key={p}>
                {i > 0 && arr[i - 1] !== p - 1 && (
                  <span className="px-2 py-1.5 text-sm text-gray-400">...</span>
                )}
                <button
                  onClick={() => goToPage(p)}
                  className={`px-3 py-1.5 text-sm border rounded ${
                    p === page
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {p}
                </button>
              </span>
            ))}
          <button
            onClick={() => goToPage(page + 1)}
            disabled={page >= data.totalPages}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            다음
          </button>
        </div>
      )}

      {data && (
        <div className="mt-3 text-right text-xs text-gray-400">
          총 {data.total}개 게시글 · 정렬: {SORT_LABELS[sort]}
        </div>
      )}
    </div>
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="text-center py-12 text-gray-400">로딩 중...</div>}>
      <PostListContent />
    </Suspense>
  )
}
