'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

export default function DeletePostPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [postTitle, setPostTitle] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const fetchPost = useCallback(async () => {
    try {
      const res = await fetch(`/api/posts/${id}`)
      if (!res.ok) { setError('게시글을 찾을 수 없습니다.'); return }
      const data = await res.json()
      setPostTitle(data.post.title)
      setIsAdmin(data.isAdmin)
    } catch {
      setError('오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { fetchPost() }, [fetchPost])

  const handleDelete = async () => {
    if (!isAdmin && !password) {
      setError('비밀번호를 입력해주세요.')
      return
    }
    setDeleting(true)
    setError('')
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '삭제 실패'); setDeleting(false); return }
      router.push('/')
    } catch {
      setError('오류가 발생했습니다.')
      setDeleting(false)
    }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">로딩 중...</div>

  return (
    <div className="max-w-md mx-auto mt-16">
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h1 className="text-lg font-bold text-gray-800 mb-2">게시글 삭제</h1>
        <p className="text-sm text-gray-500 mb-4">
          다음 게시글을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
        </p>
        <div className="p-3 bg-gray-50 border border-gray-200 rounded mb-4">
          <p className="text-sm text-gray-700 font-medium">{postTitle}</p>
        </div>

        {error && (
          <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-600">
            {error}
          </div>
        )}

        {isAdmin ? (
          <div className="mb-4 p-2 bg-orange-50 border border-orange-200 rounded text-sm text-orange-600">
            🔑 관리자 권한으로 삭제합니다
          </div>
        ) : (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">비밀번호</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="작성 시 입력한 비밀번호"
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
              onKeyDown={e => e.key === 'Enter' && handleDelete()}
            />
          </div>
        )}

        <div className="flex gap-3">
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="flex-1 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600 disabled:opacity-50"
          >
            {deleting ? '삭제 중...' : '삭제'}
          </button>
          <Link
            href={`/post/${id}`}
            className="flex-1 py-2 text-center border border-gray-300 text-sm rounded hover:bg-gray-50"
          >
            취소
          </Link>
        </div>
      </div>
    </div>
  )
}
