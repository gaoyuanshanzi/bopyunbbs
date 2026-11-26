'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function WritePage() {
  const router = useRouter()
  const [form, setForm] = useState({
    title: '',
    author: '',
    password: '',
    content: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.title.trim()) errs.title = '제목을 입력해주세요.'
    if (form.title.length > 200) errs.title = '제목은 200자 이하로 입력해주세요.'
    if (!form.author.trim()) errs.author = '작성자명을 입력해주세요.'
    if (form.author.length > 60) errs.author = '작성자명은 60자 이하로 입력해주세요.'
    if (!form.password) errs.password = '비밀번호를 입력해주세요.'
    if (form.password.length < 4) errs.password = '비밀번호는 4자 이상 입력해주세요.'
    if (!form.content.trim()) errs.content = '내용을 입력해주세요.'
    return errs
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})
    setSubmitting(true)
    setServerError('')

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setServerError(data.error || '오류가 발생했습니다.')
        return
      }
      router.push(`/post/${data.id}`)
    } catch {
      setServerError('네트워크 오류가 발생했습니다.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm(prev => ({ ...prev, [name]: value }))
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }))
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-4 flex items-center gap-2">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">← 목록</Link>
        <span className="text-gray-300">/</span>
        <span className="text-sm text-gray-700 font-medium">글쓰기</span>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <h1 className="text-lg font-bold text-gray-800 mb-6">새 글 작성</h1>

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
              name="title"
              value={form.title}
              onChange={handleChange}
              maxLength={200}
              className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 ${
                errors.title ? 'border-red-400' : 'border-gray-300'
              }`}
              placeholder="제목을 입력하세요"
            />
            {errors.title && <p className="mt-1 text-xs text-red-500">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                작성자 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="author"
                value={form.author}
                onChange={handleChange}
                maxLength={60}
                className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 ${
                  errors.author ? 'border-red-400' : 'border-gray-300'
                }`}
                placeholder="닉네임"
              />
              {errors.author && <p className="mt-1 text-xs text-red-500">{errors.author}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                비밀번호 <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 ${
                  errors.password ? 'border-red-400' : 'border-gray-300'
                }`}
                placeholder="수정/삭제 시 필요"
              />
              {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              내용 <span className="text-red-500">*</span>
            </label>
            <textarea
              name="content"
              value={form.content}
              onChange={handleChange}
              rows={12}
              className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 resize-y ${
                errors.content ? 'border-red-400' : 'border-gray-300'
              }`}
              placeholder="내용을 입력하세요"
            />
            {errors.content && <p className="mt-1 text-xs text-red-500">{errors.content}</p>}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {submitting ? '등록 중...' : '등록'}
            </button>
            <Link
              href="/"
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
