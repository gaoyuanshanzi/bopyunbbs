import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'BBS - 자유 게시판',
  description: '텍스트 기반 게시판 시스템',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body className="bg-white min-h-screen">
        <header className="border-b border-gray-200 bg-white">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <a href="/" className="text-xl font-bold text-gray-800 hover:text-gray-600">
              📋 자유 게시판
            </a>
            <nav className="flex gap-3">
              <a
                href="/write"
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition-colors"
              >
                글쓰기
              </a>
              <a
                href="/admin"
                className="px-3 py-1.5 border border-gray-300 text-gray-600 text-sm rounded hover:bg-gray-50 transition-colors"
              >
                관리자
              </a>
            </nav>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-6">
          {children}
        </main>
        <footer className="border-t border-gray-200 mt-12">
          <div className="max-w-4xl mx-auto px-4 py-4 text-center text-sm text-gray-400">
            BBS - Bulletin Board System
          </div>
        </footer>
      </body>
    </html>
  )
}
