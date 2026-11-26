'use client'

import { useEffect, useState, useCallback } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

interface Post {
  id: number
  title: string
  content: string
  author: string
  view_count: number
  created_at: string
  updated_at: string
}

interface Comment {
  id: number
  post_id: number
  parent_id: number | null
  author: string
  content: string
  created_at: string
  children?: Comment[]
}

interface PostDetailData {
  post: Post
  comments: Comment[]
  isAdmin: boolean
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function buildCommentTree(comments: Comment[]): Comment[] {
  const map = new Map<number, Comment>()
  const roots: Comment[] = []
  comments.forEach((c) => {
    map.set(c.id, { ...c, children: [] })
  })
  map.forEach((c) => {
    if (c.parent_id && map.has(c.parent_id)) {
      map.get(c.parent_id)!.children!.push(c)
    } else {
      roots.push(c)
    }
  })
  return roots
}

function countDescendants(comment: Comment): number {
  if (!comment.children || comment.children.length === 0) return 0
  return comment.children.reduce(
    (sum, child) => sum + 1 + countDescendants(child),
    0
  )
}

function collectAncestorIds(comments: Comment[], targetId: number): number[] {
  const parentMap = new Map<number, number | null>()
  comments.forEach((c) => parentMap.set(c.id, c.parent_id))

  const ancestors: number[] = []
  let current: number | null | undefined = targetId
  const visited = new Set<number>()
  while (current && !visited.has(current)) {
    visited.add(current)
    ancestors.push(current)
    current = parentMap.get(current) ?? null
  }
  return ancestors
}

interface CommentItemProps {
  comment: Comment
  depth: number
  isAdmin: boolean
  expandedMap: Record<number, boolean>
  onToggleExpand: (commentId: number, currentExpanded: boolean) => void
  onReply: (parentId: number, parentAuthor: string) => void
  onRefresh: () => void
}

function CommentItem({
  comment,
  depth,
  isAdmin,
  expandedMap,
  onToggleExpand,
  onReply,
  onRefresh,
}: CommentItemProps) {
  const [showDeleteInput, setShowDeleteInput] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')

  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(comment.content)
  const [editPassword, setEditPassword] = useState('')
  const [editError, setEditError] = useState('')
  const [editSubmitting, setEditSubmitting] = useState(false)

  // Limit visual indentation to 3 levels so mobile/narrow screens stay readable
  const indentClass =
    depth === 0
      ? ''
      : depth <= 3
        ? 'ml-4 sm:ml-6 border-l-2 border-gray-200 pl-3 sm:pl-4'
        : 'border-l-2 border-blue-100 pl-3 sm:pl-4'

  const descendantCount = countDescendants(comment)
  const hasChildren = descendantCount > 0
  // Default state: top-level (depth 0) threads are expanded, depth >= 1 sub-threads are collapsed
  const isExpanded =
    expandedMap[comment.id] !== undefined ? expandedMap[comment.id] : depth < 1

  const handleDelete = async () => {
    if (!isAdmin && !deletePassword) {
      setDeleteError('비밀번호를 입력해주세요.')
      return
    }
    try {
      const res = await fetch(`/api/comments/${comment.id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setDeleteError(data.error || '삭제에 실패했습니다.')
        return
      }
      onRefresh()
    } catch {
      setDeleteError('네트워크 오류가 발생했습니다. 다시 시도해주세요.')
    }
  }

  const handleEditSubmit = async () => {
    if (!editContent.trim()) {
      setEditError('내용을 입력해주세요.')
      return
    }
    if (editContent.trim().length > 2000) {
      setEditError('댓글은 2,000자 이하로 입력해주세요.')
      return
    }
    if (!isAdmin && !editPassword) {
      setEditError('비밀번호를 입력해주세요.')
      return
    }
    setEditSubmitting(true)
    setEditError('')
    try {
      const res = await fetch(`/api/comments/${comment.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent, password: editPassword }),
      })
      const data = await res.json()
      if (!res.ok) {
        setEditError(data.error || '수정에 실패했습니다.')
        return
      }
      setIsEditing(false)
      setEditPassword('')
      onRefresh()
    } catch {
      setEditError('네트워크 오류가 발생했습니다. 다시 시도해주세요.')
    } finally {
      setEditSubmitting(false)
    }
  }

  return (
    <div className={`${indentClass} mt-3`}>
      <div className="bg-gray-50 rounded p-3">
        <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            {depth > 0 && (
              <span className="text-gray-400 text-xs">
                {depth >= 4 ? `↳ ${depth}단계` : '↳'}
              </span>
            )}
            <span className="text-sm font-medium text-gray-700">{comment.author}</span>
            <span className="text-xs text-gray-400">{formatDate(comment.created_at)}</span>
          </div>
          <div className="flex gap-2 items-center">
            <button
              type="button"
              onClick={() => onReply(comment.id, comment.author)}
              className="text-xs text-blue-500 hover:text-blue-700"
            >
              답글
            </button>
            <button
              type="button"
              onClick={() => {
                setIsEditing(!isEditing)
                setEditContent(comment.content)
                setEditError('')
                setEditPassword('')
                setShowDeleteInput(false)
              }}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              수정
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeleteInput(!showDeleteInput)
                setDeleteError('')
                setIsEditing(false)
              }}
              className="text-xs text-red-400 hover:text-red-600"
            >
              삭제
            </button>
          </div>
        </div>

        {isEditing ? (
          <div className="mt-2 space-y-2">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={3}
              maxLength={2000}
              className="w-full border border-gray-300 rounded px-2 py-1.5 text-sm focus:outline-none focus:border-blue-400 resize-y bg-white"
            />
            <div className="flex gap-2 items-center flex-wrap">
              {!isAdmin && (
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="비밀번호"
                  className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-400 bg-white"
                  onKeyDown={(e) => e.key === 'Enter' && handleEditSubmit()}
                />
              )}
              {isAdmin && (
                <span className="text-xs text-orange-500 font-medium">관리자 수정</span>
              )}
              <button
                type="button"
                onClick={handleEditSubmit}
                disabled={editSubmitting}
                className="text-xs px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {editSubmitting ? '저장 중...' : '저장'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false)
                  setEditError('')
                  setEditPassword('')
                }}
                className="text-xs px-2 py-1 border border-gray-300 rounded hover:bg-white bg-white"
              >
                취소
              </button>
              {editError && <span className="text-xs text-red-500">{editError}</span>}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">{comment.content}</p>
        )}

        {showDeleteInput && (
          <div className="mt-2 flex gap-2 items-center flex-wrap">
            {!isAdmin && (
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="비밀번호"
                className="border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-400 bg-white"
                onKeyDown={(e) => e.key === 'Enter' && handleDelete()}
              />
            )}
            {isAdmin && (
              <span className="text-xs text-orange-500 font-medium">관리자 삭제</span>
            )}
            <button
              type="button"
              onClick={handleDelete}
              className="text-xs px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
            >
              삭제 확인
            </button>
            <button
              type="button"
              onClick={() => {
                setShowDeleteInput(false)
                setDeleteError('')
              }}
              className="text-xs px-2 py-1 border border-gray-300 rounded hover:bg-white bg-white"
            >
              취소
            </button>
            {deleteError && <span className="text-xs text-red-500">{deleteError}</span>}
          </div>
        )}

        {hasChildren && (
          <div className="mt-2 pt-1.5 border-t border-gray-200/70">
            <button
              type="button"
              onClick={() => onToggleExpand(comment.id, isExpanded)}
              className="text-xs text-gray-500 hover:text-blue-600 font-medium flex items-center gap-1"
            >
              <span>{isExpanded ? '▾' : '▸'}</span>
              <span>
                {isExpanded
                  ? '답글 접기'
                  : `답글 펼치기 (총 ${descendantCount}개)`}
              </span>
            </button>
          </div>
        )}
      </div>

      {hasChildren &&
        isExpanded &&
        comment.children!.map((child) => (
          <CommentItem
            key={child.id}
            comment={child}
            depth={depth + 1}
            isAdmin={isAdmin}
            expandedMap={expandedMap}
            onToggleExpand={onToggleExpand}
            onReply={onReply}
            onRefresh={onRefresh}
          />
        ))}
    </div>
  )
}

export default function PostDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [data, setData] = useState<PostDetailData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryableError, setRetryableError] = useState(false)

  // Comment collapse/expand state
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({})

  // Delete post modal
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  // Comment form
  const [commentForm, setCommentForm] = useState({
    author: '',
    password: '',
    content: '',
    parentId: null as number | null,
    replyTo: null as string | null,
  })
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({})
  const [commentSubmitting, setCommentSubmitting] = useState(false)
  const [commentServerError, setCommentServerError] = useState('')

  const fetchPost = useCallback(async () => {
    setLoading(true)
    setError('')
    setRetryableError(false)
    try {
      const res = await fetch(`/api/posts/${id}`)
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || '게시글을 찾을 수 없습니다.')
        setRetryableError(res.status >= 500)
        return
      }
      setData(json)
    } catch {
      setError('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해주세요.')
      setRetryableError(true)
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    fetchPost()
  }, [fetchPost])

  const handleToggleExpand = (commentId: number, currentExpanded: boolean) => {
    setExpandedMap((prev) => ({
      ...prev,
      [commentId]: !currentExpanded,
    }))
  }

  const handleDeletePost = async () => {
    if (!data?.isAdmin && !deletePassword) {
      setDeleteError('비밀번호를 입력해주세요.')
      return
    }
    setDeleting(true)
    setDeleteError('')
    try {
      const res = await fetch(`/api/posts/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: deletePassword }),
      })
      const json = await res.json()
      if (!res.ok) {
        setDeleteError(json.error || '삭제에 실패했습니다.')
        return
      }
      router.push('/')
    } catch {
      setDeleteError('네트워크 오류가 발생했습니다. 다시 시도해주세요.')
    } finally {
      setDeleting(false)
    }
  }

  const handleReply = (parentId: number, parentAuthor: string) => {
    setCommentForm((prev) => ({ ...prev, parentId, replyTo: parentAuthor }))
    setTimeout(() => {
      document
        .getElementById('comment-form')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!commentForm.author.trim()) errs.author = '작성자를 입력해주세요.'
    if (commentForm.author.trim().length > 60) errs.author = '작성자명은 60자 이하로 입력해주세요.'
    if (!commentForm.password) errs.password = '비밀번호를 입력해주세요.'
    if (!commentForm.content.trim()) errs.content = '내용을 입력해주세요.'
    if (commentForm.content.trim().length > 2000) {
      errs.content = '댓글은 2,000자 이하로 입력해주세요.'
    }
    if (Object.keys(errs).length > 0) {
      setCommentErrors(errs)
      return
    }
    setCommentErrors({})
    setCommentSubmitting(true)
    setCommentServerError('')

    const targetParentId = commentForm.parentId

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post_id: parseInt(id, 10),
          parent_id: targetParentId,
          author: commentForm.author.trim(),
          password: commentForm.password,
          content: commentForm.content.trim(),
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        setCommentServerError(json.error || '댓글 등록에 실패했습니다.')
        return
      }

      // Auto-expand parent thread and all ancestors when a reply is added
      if (targetParentId && data?.comments) {
        const ancestorIds = collectAncestorIds(data.comments, targetParentId)
        setExpandedMap((prev) => {
          const next = { ...prev }
          ancestorIds.forEach((aid) => {
            next[aid] = true
          })
          return next
        })
      }

      setCommentForm({
        author: '',
        password: '',
        content: '',
        parentId: null,
        replyTo: null,
      })
      await fetchPost()
    } catch {
      setCommentServerError('네트워크 오류가 발생했습니다. 다시 시도해주세요.')
    } finally {
      setCommentSubmitting(false)
    }
  }

  const handleRefresh = async () => {
    await fetchPost()
  }

  if (loading) return <div className="text-center py-16 text-gray-400">로딩 중...</div>
  if (error || !data) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-600 mb-4">{error || '게시글을 찾을 수 없습니다.'}</p>
        <div className="flex justify-center gap-3">
          {retryableError && (
            <button
              type="button"
              onClick={fetchPost}
              className="px-4 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-50 text-gray-700"
            >
              다시 시도
            </button>
          )}
          <Link href="/" className="px-4 py-1.5 text-sm text-blue-600 hover:underline">
            목록으로
          </Link>
        </div>
      </div>
    )
  }

  const { post, comments, isAdmin } = data
  const commentTree = buildCommentTree(comments)

  return (
    <div className="max-w-2xl mx-auto">
      {/* Breadcrumb */}
      <div className="mb-4">
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-700">
          ← 목록으로
        </Link>
      </div>

      {/* Post */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden mb-6">
        {/* Post header */}
        <div className="border-b border-gray-200 p-5">
          <h1 className="text-xl font-bold text-gray-800 mb-3 break-words">{post.title}</h1>
          <div className="flex items-center justify-between text-sm text-gray-500 flex-wrap gap-2">
            <div className="flex gap-4">
              <span>
                작성자: <strong className="text-gray-700">{post.author}</strong>
              </span>
              <span>조회 {post.view_count}</span>
            </div>
            <span>{formatDate(post.created_at)}</span>
          </div>
        </div>

        {/* Post content */}
        <div className="p-5">
          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap break-words">
            {post.content}
          </p>
        </div>

        {/* Post actions */}
        <div className="border-t border-gray-200 px-5 py-3 bg-gray-50 flex gap-2 justify-end">
          {isAdmin && (
            <span className="text-xs text-orange-500 font-medium self-center mr-2">
              🔑 관리자
            </span>
          )}
          <Link
            href={`/post/${post.id}/edit`}
            className="px-4 py-1.5 text-sm border border-gray-300 rounded hover:bg-white transition-colors"
          >
            수정
          </Link>
          <button
            type="button"
            onClick={() => setShowDeleteModal(true)}
            className="px-4 py-1.5 text-sm bg-red-50 border border-red-200 text-red-600 rounded hover:bg-red-100 transition-colors"
          >
            삭제
          </button>
        </div>
      </div>

      {/* Delete modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-80 shadow-xl">
            <h3 className="font-bold text-gray-800 mb-3">게시글 삭제</h3>
            <p className="text-sm text-gray-500 mb-4">
              {isAdmin ? '관리자 권한으로 삭제합니다.' : '비밀번호를 입력하세요.'}
            </p>
            {!isAdmin && (
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="비밀번호"
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm mb-3 focus:outline-none focus:border-blue-400"
                onKeyDown={(e) => e.key === 'Enter' && handleDeletePost()}
              />
            )}
            {deleteError && <p className="text-xs text-red-500 mb-2">{deleteError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleDeletePost}
                disabled={deleting}
                className="flex-1 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600 disabled:opacity-50"
              >
                {deleting ? '삭제 중...' : '삭제'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false)
                  setDeleteError('')
                  setDeletePassword('')
                }}
                className="flex-1 py-2 border border-gray-300 text-sm rounded hover:bg-gray-50"
              >
                취소
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comments section */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <div className="border-b border-gray-200 px-5 py-3 bg-gray-50 flex items-center justify-between">
          <h2 className="font-medium text-gray-700 text-sm">댓글 {comments.length}개</h2>
          {comments.some((c) => c.parent_id !== null) && (
            <span className="text-xs text-gray-400">2단계 이상 답글은 기본 접힘</span>
          )}
        </div>

        <div className="p-4">
          {commentTree.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">첫 댓글을 작성해보세요!</p>
          ) : (
            commentTree.map((c) => (
              <CommentItem
                key={c.id}
                comment={c}
                depth={0}
                isAdmin={isAdmin}
                expandedMap={expandedMap}
                onToggleExpand={handleToggleExpand}
                onReply={handleReply}
                onRefresh={handleRefresh}
              />
            ))
          )}
        </div>

        {/* Comment form */}
        <div id="comment-form" className="border-t border-gray-200 p-4 bg-gray-50">
          {commentForm.replyTo && (
            <div className="mb-3 flex items-center gap-2 text-sm text-blue-600">
              <span>↳ {commentForm.replyTo}님에게 답글</span>
              <button
                type="button"
                onClick={() =>
                  setCommentForm((prev) => ({ ...prev, parentId: null, replyTo: null }))
                }
                className="text-gray-400 hover:text-gray-600"
              >
                ✕ 취소
              </button>
            </div>
          )}

          {commentServerError && (
            <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-600">
              {commentServerError}
            </div>
          )}

          <form onSubmit={handleCommentSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <input
                  type="text"
                  value={commentForm.author}
                  onChange={(e) =>
                    setCommentForm((prev) => ({ ...prev, author: e.target.value }))
                  }
                  placeholder="작성자 *"
                  maxLength={60}
                  className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 bg-white ${
                    commentErrors.author ? 'border-red-400' : 'border-gray-300'
                  }`}
                />
                {commentErrors.author && (
                  <p className="mt-1 text-xs text-red-500">{commentErrors.author}</p>
                )}
              </div>
              <div>
                <input
                  type="password"
                  value={commentForm.password}
                  onChange={(e) =>
                    setCommentForm((prev) => ({ ...prev, password: e.target.value }))
                  }
                  placeholder="비밀번호 *"
                  className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 bg-white ${
                    commentErrors.password ? 'border-red-400' : 'border-gray-300'
                  }`}
                />
                {commentErrors.password && (
                  <p className="mt-1 text-xs text-red-500">{commentErrors.password}</p>
                )}
              </div>
            </div>
            <div>
              <textarea
                value={commentForm.content}
                onChange={(e) =>
                  setCommentForm((prev) => ({ ...prev, content: e.target.value }))
                }
                placeholder="댓글을 입력하세요 * (최대 2,000자)"
                rows={3}
                maxLength={2000}
                className={`w-full border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-400 resize-none bg-white ${
                  commentErrors.content ? 'border-red-400' : 'border-gray-300'
                }`}
              />
              {commentErrors.content && (
                <p className="mt-1 text-xs text-red-500">{commentErrors.content}</p>
              )}
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={commentSubmitting}
                className="px-5 py-2 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {commentSubmitting ? '등록 중...' : '댓글 등록'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
