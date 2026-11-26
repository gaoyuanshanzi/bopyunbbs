import type { Metadata } from 'next'
import Link from 'next/link'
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
      <body className="min-h-screen flex flex-col">
        <header className="border-b border-white/70 bg-white/90 backdrop-blur-md shadow-sm sticky top-0 z-30">
          <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
            <Link
              href="/"
              className="text-xl font-bold text-gray-800 hover:text-blue-700 transition-colors"
            >
              📋 자유 게시판
            </Link>
            <nav className="flex gap-2.5">
              <Link
                href="/write"
                className="px-3.5 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-md hover:bg-blue-700 transition-colors shadow-sm"
              >
                글쓰기
              </Link>
              <Link
                href="/admin"
                className="px-3.5 py-1.5 bg-white border border-gray-300 text-gray-700 text-sm rounded-md hover:bg-gray-50 transition-colors"
              >
                관리자
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1 w-full max-w-4xl mx-auto px-3 sm:px-4 py-6">
          <div className="bg-white/95 backdrop-blur-md rounded-xl shadow-lg border border-white/80 p-4 sm:p-6">
            {children}
          </div>
        </main>

        <footer className="mt-6 py-4">
          <div className="max-w-4xl mx-auto px-4">
            <div className="bg-white/85 backdrop-blur-sm rounded-lg py-2.5 px-4 text-center text-xs text-gray-500 shadow-sm border border-white/70">
              BBS - Bulletin Board System
            </div>
          </div>
        </footer>
      </body>
    </html>
  )
}
