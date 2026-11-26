'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

export default function EditPostPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [form, setForm] = useState({ title: '', content: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchPost = useCallback(async () => {
    try {
      const res = await fetch(`/api/posts/${id}`)
      if (!res.ok) { setServerError('게시글을 찾을 수 없습니다.'); return }
      const data = await res.json()
      setForm(prev => ({
        ...prev,
        title: data.post.title,
        content: data.post.content,
      }))
      setIsAdmin(data.isAdmin)
    } catch {
      setServerError('오류가 발생했습니다.')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { fetchPost() }, [fetchPost])

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.title.trim()) errs.title = '제목을 입력해주세요.'
    if (form.title.length > 200) errs.title = '제목은 200자 이하로 입력해주세요.'
    if (!form.content.trim()) errs.content = '내용을 입력해주세요.'
    if (!isAdmin && !form.password) errs.password = '비밀번호를 입력해주세요.'
    return errs
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) { setErrors(errs); return }
    setErrors({})
    setSubmitting(true)
    setServerError('')

    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: form.title,
          content: form.content,
          password: form.password,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setServerError(data.error || '수정 실패')
        return
      }
      router.push(`/post/${id}`)
    } catch {
      setServerError('네트워크 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <div className="text-center py-16 text-gray-400">로딩 중...</div>

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-4 flex items-center gap-2">
        <Link href={`/post/${id}`} className="text-sm text-gray-500 hover:text-gray-700">← 게시글로</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700 font-medium">수정</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-lg font-bold text-gray-800">게시글 수정</h1>
          {isAdmin && (
            <span className="text-xs text-orange-500 font-medium border border-orange-200 bg-orange-50 px-2 py-1 rounded">
              🔑 관리자 모드
            </span>
          )}
        </div>

        {serverError && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-600">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              제목 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
              maxLength={200}
              className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 ${
                errors.title ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              내용 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={form.content}
              onChange={e => setForm(prev => ({ ...prev, content: e.target.value }))}
              rows={14}
              className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 resize-y ${
                errors.content ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            {errors.content && <p className="mt-1 text-xs text-red-500">{errors.content}</p>}
          </div>

          {!isAdmin && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호 <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={form.password}
                onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                placeholder="작성 시 입력한 비밀번호"
                className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 ${
                  errors.password ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {submitting ? '수정 중...' : '수정 완료'}
            </button>
            <Link
              href={`/post/${id}`}
              className="px-6 py-2 border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors"
            >
              취소
            </Link>
          </div>
        </form>
      </div>
    </div>
  )
}
