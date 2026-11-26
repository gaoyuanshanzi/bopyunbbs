import { neon, NeonQueryFunction } from '@neondatabase/serverless'
import { NextResponse } from 'next/server'

let client: NeonQueryFunction<false, false> | null = null

function getClient(): NeonQueryFunction<false, false> {
  if (!client) {
    const databaseUrl = process.env.DATABASE_URL
    if (!databaseUrl) {
      throw new Error('DATABASE_URL environment variable is not set')
    }
    client = neon(databaseUrl)
  }
  return client
}

function isTransientDbError(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const msg = error.message.toLowerCase()
  return (
    msg.includes('fetch failed') ||
    msg.includes('econnreset') ||
    msg.includes('etimedout') ||
    msg.includes('econnrefused') ||
    msg.includes('socket') ||
    msg.includes('timeout') ||
    msg.includes('connection') ||
    msg.includes('57p01') ||
    msg.includes('08006') ||
    msg.includes('08001') ||
    msg.includes('terminating')
  )
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  const maxRetries = 2
  let lastError: unknown

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await getClient()(strings, ...values)
    } catch (error) {
      lastError = error
      if (attempt < maxRetries && isTransientDbError(error)) {
        await sleep(300 * (attempt + 1))
        continue
      }
      throw error
    }
  }

  throw lastError
}

export async function query<T = Record<string, unknown>>(
  strings: TemplateStringsArray,
  ...values: unknown[]
): Promise<T[]> {
  const result = await sql(strings, ...values)
  return result as T[]
}

export function dbErrorResponse(error: unknown, contextLabel: string) {
  console.error(`${contextLabel} error:`, error)
  if (isTransientDbError(error)) {
    return NextResponse.json(
      {
        error: '데이터베이스 연결이 일시적으로 지연되고 있습니다. 잠시 후 다시 시도해주세요.',
        retryable: true,
      },
      { status: 503 }
    )
  }
  return NextResponse.json(
    { error: '요청을 처리하는 중 서버 오류가 발생했습니다.' },
    { status: 500 }
  )
}
