import type { Metadata, Viewport } from 'next'
import '@/styles/globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://sumi-agent.vercel.app'),
  title: 'Sumi - 経歴書の個人情報 自動検出・マスキング',
  description:
    '履歴書・職務経歴書の氏名や連絡先を自動で見つけて隠します。Lite版は書類をブラウザの外に出しません。PDF・Word・Excel対応。',
  keywords: ['PII', 'マスキング', '個人情報', '履歴書', '経歴書', 'Sumi', '墨消し'],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    title: 'Sumi',
    statusBarStyle: 'black-translucent',
  },
  openGraph: {
    type: 'website',
    locale: 'ja_JP',
    siteName: 'Sumi',
    url: '/',
    title: 'Sumi - 経歴書の個人情報 自動検出・マスキング',
    description:
      '履歴書・職務経歴書の氏名や連絡先を自動で見つけて隠します。Lite版は書類をブラウザの外に出しません。PDF・Word・Excel対応。',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sumi - 経歴書の個人情報 自動検出・マスキング',
    description:
      '履歴書・職務経歴書の氏名や連絡先を自動で見つけて隠します。Lite版は書類をブラウザの外に出しません。PDF・Word・Excel対応。',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1C1917',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  )
}
