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

  // @ts-ignore
  const { title, date, tags, summary, content }: PostData = await request.json()
  const formattedTags = tags.join(', ')
  const fileName = title.toLowerCase().split(' ').join('-') + '.mdx'
  const blogDir = path.join(process.cwd(), 'data/blog')
  const filePath = path.join(blogDir, fileName)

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
