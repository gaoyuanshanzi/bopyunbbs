'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null)
  const [form, setForm] = useState({ id: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Check current admin status on load
  useEffect(() => {
    fetch('/api/admin', { method: 'GET' })
      .then(res => res.json())
      .then(data => setLoggedIn(data.isAdmin))
      .catch(() => setLoggedIn(false))
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.id || !form.password) { setError('ID와 비밀번호를 입력해주세요.'); return }
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', id: form.id, password: form.password }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error || '로그인 실패'); return }
      setLoggedIn(true)
      setForm({ id: '', password: '' })
    } catch {
      setError('오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = async () => {
    try {
      await fetch('/api/admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      })
      setLoggedIn(false)
    } catch {
      setError('로그아웃 오류')
    }
  }

  if (loggedIn === null) return <div className="text-center py-16 text-gray-400">로딩 중...</div>

  return (
    <div className="max-w-md mx-auto mt-8">
      <div className="mb-4">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">← 게시판으로</Link>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-6">
        {loggedIn ? (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <span className="text-2xl">🔑</span>
              <div>
                <h1 className="text-lg font-bold text-gray-800">관리자 로그인됨</h1>
                <p className="text-sm text-gray-500">모든 게시글과 댓글을 비밀번호 없이 삭제/수정할 수 있습니다.</p>
              </div>
            </div>

            <div className="p-4 bg-orange-50 border border-orange-200 rounded mb-4">
              <ul className="text-sm text-orange-700 space-y-1">
                <li>✓ 모든 게시글 수정/삭제 권한</li>
                <li>✓ 모든 댓글 삭제 권한</li>
                <li>✓ 비밀번호 확인 없이 작업 가능</li>
              </ul>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleLogout}
                className="flex-1 py-2 border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors"
              >
                로그아웃
              </button>
              <Link
                href="/"
                className="flex-1 py-2 text-center bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
              >
                게시판으로
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <h1 className="text-lg font-bold text-gray-800 mb-6">관리자 로그인</h1>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">관리자 ID</label>
                <input
                  type="text"
                  value={form.id}
                  onChange={e => setForm(prev => ({ ...prev, id: e.target.value }))}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
                  placeholder="ID 입력"
                  autoComplete="username"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">비밀번호</label>
                <input
                  type="password"
                  value={form.password}
                  onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400"
                  placeholder="비밀번호 입력"
                  autoComplete="current-password"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2 bg-gray-800 text-white text-sm rounded hover:bg-gray-700 disabled:opacity-50 transition-colors"
              >
                {submitting ? '로그인 중...' : '로그인'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
