import type { Metadata } from 'next'
import { Poppins } from 'next/font/google'
import './globals.css'

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-poppins',
})

export const metadata: Metadata = {
  title: 'Joki Tugas Kilat - Solusi Tugas Cepat & Terpercaya',
  description: 'Layanan joki tugas profesional: makalah, PPT, coding, desain, jurnal, proposal. Cepat, terpercaya, harga terjangkau.',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="id" className={poppins.variable}>
      <body className="font-sans antialiased bg-background">
        {children}
      </body>
    </html>
  )
}
