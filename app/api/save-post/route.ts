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

  // 파일 이름이 곧 글 주소다. 기존 글 대부분처럼 글자와 숫자만 남기고 나머지는 - 하나로 바꾼다.
  // 그대로 두면 물음표·느낌표·작은따옴표는 개발 사이트 전체를 500으로, 쉼표·더하기는 그 글을 404로
  // 만들고, 슬래시·역슬래시는 data/blog 밖에 저장하게 할 수 있다
  const name = title
    .normalize()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  if (!name) {
    return NextResponse.json({ error: 'Title needs a letter or a digit' }, { status: 400 })
  }
  const filePath = path.join(process.cwd(), 'data/blog', `${name}.mdx`)

  // JSON 문자열은 YAML로도 읽힌다. 따옴표나 ': ', '['가 있어도 적은 그대로 남는다
  const fileContent = `---
title: ${JSON.stringify(title)}
date: '${date}'
tags: ${JSON.stringify(tags.filter(Boolean))}
draft: false
markdown: true
summary: ${JSON.stringify(summary)}
---

${content}
`

  try {
    // 주소가 같은 다른 글은 덮어쓰지 않는다. 저장을 두 번 눌러 똑같은 글이 또 오면
    // 파일을 건드리지 않고 성공으로 답한다
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, fileContent)
    } else if (fs.readFileSync(filePath, 'utf8') !== fileContent) {
      const error = `data/blog/${name}.mdx already exists. Edit that file or add a word to the title.`
      return NextResponse.json({ error }, { status: 409 })
    }
    return NextResponse.json({ message: 'Post saved successfully' }, { status: 200 })
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
