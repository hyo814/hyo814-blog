const { withContentlayer } = require('next-contentlayer2')

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

const ContentSecurityPolicy = `
  default-src 'self';
  script-src 'self' 'unsafe-eval' 'unsafe-inline' giscus.app analytics.umami.is;
  style-src 'self' 'unsafe-inline';
  img-src * blob: data:;
  media-src *.s3.amazonaws.com;
  connect-src *;
  font-src 'self';
  frame-src giscus.app
`

const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: ContentSecurityPolicy.replace(/\n/g, ''),
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin',
  },
  {
    key: 'X-Frame-Options',
    value: 'DENY',
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff',
  },
  {
    key: 'X-DNS-Prefetch-Control',
    value: 'on',
  },
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains',
  },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=()',
  },
]

/**
 * @type {import('next/dist/next-server/server/config').NextConfig}
 **/
module.exports = () => {
  const plugins = [withContentlayer, withBundleAnalyzer]
  return plugins.reduce((acc, next) => next(acc), {
    reactStrictMode: true,
    pageExtensions: ['ts', 'tsx', 'js', 'jsx', 'md', 'mdx'],
    eslint: {
      dirs: ['app', 'components', 'layouts', 'scripts'],
    },
    images: {
      dangerouslyAllowSVG: true,
      remotePatterns: [
        {
          protocol: 'https',
          hostname: 'picsum.photos',
        },
        {
          protocol: 'https',
          hostname: 'img.shields.io',
        },
      ],
    },
    async headers() {
      return [
        {
          source: '/(.*)',
          headers: securityHeaders,
        },
      ]
    },
    async redirects() {
      // 옛 글 주소 → 새 주소 (링크 보존용)
      return [
        ['2025년도~현재의-sdms', '2025년도~현재의-교통-데이터-플랫폼'],
        [
          '같은-표준데이터를-두-화면이-198건과-134건으로-세고-있었다',
          '같은-데이터-정의를-두-화면이-198건과-134건으로-세고-있었다',
        ],
        ['연결할-표준데이터가-목록에-안-보인-이유', '연결할-데이터-정의가-목록에-안-보인-이유'],
        [
          '표준데이터-고정컬럼에서-인스턴스-기반-모델로-전환',
          '데이터-정의-고정컬럼에서-인스턴스-기반-모델로-전환',
        ],
        [
          '표준데이터-구조를-깊이마다-한-번씩만-읽었다',
          '데이터-정의-구조를-깊이마다-한-번씩만-읽었다',
        ],
        [
          '표준데이터-통계-대시보드-개수에서-인사이트로-회고',
          '데이터-정의-통계-대시보드-개수에서-인사이트로-회고',
        ],
      ].map(([from, to]) => ({
        source: encodeURI(`/blog/${from}`),
        destination: encodeURI(`/blog/${to}`),
        permanent: true,
      }))
    },
  })
}
