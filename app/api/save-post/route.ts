import { NextRequest, NextResponse } from 'next/server'
import fs from 'fs'
import path from 'path'

interface PostData {
  title: string
  date: string
  tags: string[]
  summary: string
  content: string
}

export async function POST(request: NextRequest) {
  // 로컬 글쓰기 전용. 로그인 확인이 없으므로 운영 빌드에서는 404로 응답한다
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // next dev를 켜 둔 동안 다른 웹사이트가 글을 저장하지 못하게, Origin이 이 서버 주소와 같은 요청만 받는다.
  // 도메인 이름으로 온 요청은 다른 사이트가 자기 도메인을 이 컴퓨터로 연결한 것일 수 있어 거부한다(DNS rebinding)
  const host = request.headers.get('host') ?? ''
  const isSameOrigin = request.headers.get('origin') === `${request.nextUrl.protocol}//${host}`
  const isLocalHost = /^(localhost|\d+(\.\d+){3}|\[[\da-f:]+\])(:\d+)?$/.test(host)
  if (!isSameOrigin || !isLocalHost) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // @ts-ignore
  const { title, date, tags, summary, content }: PostData = await request.json()
  const formattedTags = tags.join(', ')
  const fileName = title.toLowerCase().split(' ').join('-') + '.mdx'
  const blogDir = path.join(process.cwd(), 'data/blog')
  // Windows에서는 join 결과와 실제 저장 위치가 다를 수 있어 resolve한 경로로 검사한다
  const filePath = path.resolve(path.join(blogDir, fileName))

  // 제목에 ../가 있어도 data/blog 밖에는 저장하지 않는다
  if (!filePath.startsWith(blogDir + path.sep)) {
    return NextResponse.json({ error: 'Invalid title' }, { status: 400 })
  }

  const fileContent = `---
title: ${title}
date: '${date}'
tags: [${formattedTags}]
draft: false
summary: '${summary}'
---

${content}
`

  try {
    fs.writeFileSync(filePath, fileContent)
    return NextResponse.json({ message: 'Post saved successfully' }, { status: 200 })
  } catch (err) {
    return NextResponse.json({ error: 'Failed to save post' }, { status: 500 })
  }
}
