'use client'

import Link from 'next/link'
import { useState, useEffect, useRef } from 'react'
import Navbar from '@/components/Navbar'
import {
  Zap,
  Star,
  Clock,
  Shield,
  MessageCircle,
  ArrowRight,
  CheckCircle,
  BookOpen,
  Code,
  PresentationIcon,
  FileText,
  Palette,
  BookMarked,
  MoreHorizontal,
  ChevronDown,
  Calculator,
  Users,
  Award,
  TrendingUp,
  Phone,
  Send,
  GraduationCap,
  Briefcase,
  BadgeCheck,
} from 'lucide-react'

/* ─── DATA ─────────────────────────────────────────────────── */

// base = harga per halaman/slide/unit
const services = [
  { icon: BookOpen,          label: 'Makalah',  desc: 'Rp 6.000 / halaman',   base: 6000 },
  { icon: PresentationIcon,  label: 'PPT',      desc: 'Rp 5.000 / slide',      base: 5000 },
  { icon: Code,              label: 'Coding',   desc: 'Rp 50.000 / proyek',    base: 50000 },
  { icon: Palette,           label: 'Desain',   desc: 'Rp 25.000 / desain',    base: 25000 },
  { icon: FileText,          label: 'Jurnal',   desc: 'Rp 8.000 / halaman',    base: 8000 },
  { icon: BookMarked,        label: 'Proposal', desc: 'Rp 7.000 / halaman',    base: 7000 },
  { icon: MoreHorizontal,    label: 'Lainnya',  desc: 'Nego langsung',          base: 5000 },
]

const urgencyMultiplier: Record<string, number> = {
  Normal: 1,
  Urgent: 1.4,
  Express: 1.8,
}

const features = [
  { icon: Zap,            title: 'Pengerjaan Kilat',  desc: 'Selesai tepat waktu, bahkan express dalam hitungan jam. Tidak ada keterlambatan.' },
  { icon: Shield,         title: '100% Original',     desc: 'Bebas plagiarisme, dikerjakan langsung oleh expert berpengalaman di bidangnya.' },
  { icon: Star,           title: 'Kualitas Terjamin', desc: 'Setiap pekerjaan melewati quality check sebelum dikirim ke klien.' },
  { icon: MessageCircle,  title: 'Revisi Gratis',     desc: 'Tidak puas? Kami revisi sampai puas tanpa biaya tambahan.' },
  { icon: Users,          title: 'Tim Profesional',   desc: 'Dikerjakan oleh mahasiswa dan profesional berpengalaman di bidangnya.' },
  { icon: Award,          title: 'Jaminan Nilai',     desc: 'Garansi nilai memuaskan atau kami kerjakan ulang gratis.' },
]

const steps = [
  { num: '01', title: 'Isi Form Singkat',   desc: 'Cukup isi nama, WhatsApp, jenis tugas, dan deadline. Cepat dan mudah.' },
  { num: '02', title: 'Admin Konfirmasi',   desc: 'Admin kami merespons dalam hitungan menit dan mengkonfirmasi pesanan Anda.' },
  { num: '03', title: 'Terima Hasil',       desc: 'Tugas selesai dikirim via WhatsApp sesuai deadline yang disepakati.' },
]

const testimonials = [
  { name: 'Rina S.',    univ: 'Universitas Indonesia', task: 'Makalah Hukum', text: 'Makalah saya selesai dalam 6 jam dan nilainya A! Sudah order 3x, selalu puas.', rating: 5 },
  { name: 'Budi P.',    univ: 'Institut Teknologi Bandung', task: 'Coding Project', text: 'Project coding selesai rapi, bisa langsung dipresentasikan. Tim sangat responsif!', rating: 5 },
  { name: 'Sari M.',    univ: 'Universitas Gadjah Mada', task: 'Desain PPT', text: 'PPT-nya keren banget, dosen saya sampai tanya siapa yang buat. Highly recommended!', rating: 5 },
  { name: 'Dimas R.',   univ: 'Universitas Brawijaya', task: 'Proposal Skripsi', text: 'Proposal skripsi saya langsung disetujui dosen pembimbing. Terima kasih banyak!', rating: 5 },
  { name: 'Putri L.',   univ: 'Universitas Diponegoro', task: 'Jurnal Ilmiah', text: 'Jurnal saya diterima publikasi. Kualitasnya jauh melebihi ekspektasi saya.', rating: 5 },
  { name: 'Hendra K.',  univ: 'Universitas Airlangga',  task: 'Makalah Ekonomi', text: 'Fast response, hasilnya memuaskan, harga sangat terjangkau. Wajib coba!', rating: 5 },
]

const faqs = [
  { q: 'Apakah tugas yang dikerjakan bebas plagiarisme?', a: 'Ya, 100%. Setiap tugas dikerjakan dari nol dan melewati pengecekan plagiarisme (Turnitin/Grammarly) sebelum dikirimkan ke klien.' },
  { q: 'Berapa lama tugas selesai?', a: 'Tergantung jenis dan kompleksitas tugas. Mode Normal 3+ hari, Urgent 1-3 hari, Express bisa kurang dari 24 jam.' },
  { q: 'Apakah ada jaminan revisi?', a: 'Ya! Kami memberikan revisi gratis hingga klien puas selama masih dalam ruang lingkup pekerjaan yang disepakati.' },
  { q: 'Bagaimana cara pembayaran?', a: 'Harga disepakati bersama admin via WhatsApp sebelum pengerjaan dimulai. Tersedia berbagai metode pembayaran.' },
  { q: 'Apakah data saya aman?', a: 'Privasi klien adalah prioritas kami. Semua data dan tugas yang dikerjakan dijaga kerahasiaannya.' },
  { q: 'Bagaimana jika tidak puas dengan hasilnya?', a: 'Kami memberikan garansi revisi gratis. Jika setelah revisi masih tidak memuaskan, kami akan mendiskusikan solusi terbaik bersama Anda.' },
]

const plans = [
  {
    name: 'Starter',
    price: 'Mulai Rp 30.000',
    sub: 'Contoh: Makalah 5 hlm = Rp 30rb',
    desc: 'Cocok untuk tugas ringan & singkat',
    color: 'border-gray-200',
    badge: '',
    features: [
      'Makalah / essay / ringkasan',
      '5–10 halaman',
      'Deadline normal (3+ hari)',
      '1x revisi gratis',
      'Pengiriman via WA',
    ],
  },
  {
    name: 'Pro',
    price: 'Mulai Rp 60.000',
    sub: 'Contoh: Makalah 10 hlm Normal = Rp 60rb',
    desc: 'Paling populer untuk mahasiswa',
    color: 'border-purple-500',
    badge: 'Terpopuler',
    features: [
      'Semua jenis tugas',
      '10–20 halaman / 20 slide',
      'Deadline urgent (1–3 hari)',
      '3x revisi gratis',
      'Cek plagiarisme gratis',
      'Prioritas pengerjaan',
    ],
  },
  {
    name: 'Express',
    price: 'Mulai Rp 120.000',
    sub: 'Contoh: Makalah 20 hlm Urgent = Rp 168rb',
    desc: 'Deadline mepet? Kami siap!',
    color: 'border-yellow-400',
    badge: 'Tercepat',
    features: [
      'Semua jenis tugas termasuk skripsi',
      'Jumlah halaman bebas',
      'Deadline < 24 jam',
      'Revisi unlimited',
      'Cek plagiarisme gratis',
      'Konsultasi langsung',
    ],
  },
]

const team = [
  {
    name: 'Rizky Fauzan',
    role: 'Lead Developer & Coding Expert',
    univ: 'Institut Teknologi Bandung',
    prodi: 'Teknik Informatika',
    exp: '4 tahun',
    skills: ['Web Dev', 'Mobile', 'Algoritma'],
    initials: 'RF',
    color: 'from-purple-600 to-indigo-600',
    orders: '420+',
  },
  {
    name: 'Aulia Salsabila',
    role: 'Akademik & Penelitian',
    univ: 'Universitas Indonesia',
    prodi: 'Ilmu Komunikasi',
    exp: '3 tahun',
    skills: ['Makalah', 'Jurnal', 'Proposal'],
    initials: 'AS',
    color: 'from-pink-500 to-rose-500',
    orders: '380+',
  },
  {
    name: 'Dimas Prayoga',
    role: 'Desain & Multimedia',
    univ: 'Institut Seni Indonesia',
    prodi: 'Desain Komunikasi Visual',
    exp: '5 tahun',
    skills: ['Desain Grafis', 'PPT', 'UI/UX'],
    initials: 'DP',
    color: 'from-orange-500 to-yellow-500',
    orders: '310+',
  },
  {
    name: 'Nadia Rahmawati',
    role: 'Penulisan Akademik',
    univ: 'Universitas Gadjah Mada',
    prodi: 'Sastra Indonesia',
    exp: '3 tahun',
    skills: ['Essay', 'Makalah', 'Tesis'],
    initials: 'NR',
    color: 'from-teal-500 to-cyan-500',
    orders: '290+',
  },
  {
    name: 'Bagas Setiawan',
    role: 'Ekonomi & Bisnis',
    univ: 'Universitas Brawijaya',
    prodi: 'Manajemen Bisnis',
    exp: '3 tahun',
    skills: ['Laporan Keuangan', 'Proposal', 'Analisis'],
    initials: 'BS',
    color: 'from-blue-500 to-indigo-500',
    orders: '260+',
  },
  {
    name: 'Syifa Azzahra',
    role: 'MIPA & Sains',
    univ: 'Universitas Diponegoro',
    prodi: 'Statistika',
    exp: '2 tahun',
    skills: ['Statistik', 'Matematika', 'Laporan Lab'],
    initials: 'SA',
    color: 'from-green-500 to-emerald-500',
    orders: '180+',
  },
]

const trustPoints = [
  { icon: BadgeCheck, title: 'Terverifikasi & Terpercaya', desc: 'Semua anggota tim telah melalui proses seleksi ketat dan verifikasi akademik sebelum bergabung.' },
  { icon: GraduationCap, title: 'Dari Kampus Terbaik', desc: 'Tim kami berasal dari PTN dan PTS ternama di Indonesia — ITB, UI, UGM, UB, UNDIP, dan ISI.' },
  { icon: Briefcase, title: 'Berpengalaman 2-5 Tahun', desc: 'Rata-rata pengalaman mengerjakan tugas akademik selama 2-5 tahun dengan ribuan order selesai.' },
  { icon: Shield, title: 'Privasi 100% Terjaga', desc: 'Data Anda tidak pernah dibagikan ke pihak manapun. Setiap order dikerjakan secara rahasia.' },
]

/* ─── COMPONENTS ───────────────────────────────────────────── */

function UrgencyBanner() {
  const [slots] = useState(3)
  const [time, setTime] = useState({ h: 4, m: 59, s: 59 })

  useEffect(() => {
    const id = setInterval(() => {
      setTime((prev) => {
        let { h, m, s } = prev
        s -= 1
        if (s < 0) { s = 59; m -= 1 }
        if (m < 0) { m = 59; h -= 1 }
        if (h < 0) { h = 4; m = 59; s = 59 }
        return { h, m, s }
      })
    }, 1000)
    return () => clearInterval(id)
  }, [])

  const pad = (n: number) => String(n).padStart(2, '0')

  return (
    <div className="bg-gradient-to-r from-red-600 to-orange-500 text-white text-center py-2.5 px-4 text-sm font-medium">
      <span className="font-bold text-yellow-200">Slot hari ini tersisa {slots}!</span>
      {' '}Penawaran Express berakhir dalam{' '}
      <span className="font-mono font-bold bg-white/20 px-2 py-0.5 rounded">
        {pad(time.h)}:{pad(time.m)}:{pad(time.s)}
      </span>
    </div>
  )
}

function StatCounter({ end, suffix, label }: { end: number; suffix: string; label: string }) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const started = useRef(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true
          let current = 0
          const step = Math.ceil(end / 60)
          const id = setInterval(() => {
            current = Math.min(current + step, end)
            setCount(current)
            if (current >= end) clearInterval(id)
          }, 24)
        }
      },
      { threshold: 0.5 }
    )
    if (ref.current) observer.observe(ref.current)
    return () => observer.disconnect()
  }, [end])

  return (
    <div ref={ref} className="text-center">
      <p className="text-3xl md:text-4xl font-extrabold text-yellow-300">
        {count.toLocaleString('id-ID')}{suffix}
      </p>
      <p className="text-sm text-purple-200 mt-1">{label}</p>
    </div>
  )
}

function PriceCalculator() {
  const [task, setTask] = useState('Makalah')
  const [urgency, setUrgency] = useState('Normal')
  const [pages, setPages] = useState(5)

  const basePerUnit = services.find((s) => s.label === task)?.base ?? 6000
  // Coding & Desain are fixed per-project, others are per page/slide
  const isFixed = task === 'Coding' || task === 'Desain'
  const estimated = Math.round((isFixed ? basePerUnit : basePerUnit * pages) * urgencyMultiplier[urgency])

  return (
    <div className="bg-white rounded-3xl shadow-2xl shadow-purple-200 border border-purple-100 p-6 md:p-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center">
          <Calculator size={20} className="text-white" />
        </div>
        <div>
          <h3 className="font-bold text-gray-900 text-lg">Kalkulator Harga</h3>
          <p className="text-xs text-gray-500">Estimasi harga instan</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Jenis Tugas</label>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {services.map((s) => (
              <button
                key={s.label}
                onClick={() => setTask(s.label)}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border-2 transition-all duration-150 ${
                  task === s.label
                    ? 'border-purple-500 bg-purple-50 text-purple-700'
                    : 'border-gray-200 text-gray-600 hover:border-purple-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">
            Jumlah Halaman / Slide: <span className="text-purple-600">{pages}</span>
          </label>
          <input
            type="range"
            min={1}
            max={50}
            value={pages}
            onChange={(e) => setPages(Number(e.target.value))}
            className="w-full accent-purple-600"
          />
          <div className="flex justify-between text-xs text-gray-400 mt-1">
            <span>1</span><span>25</span><span>50</span>
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tingkat Urgensi</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { val: 'Normal', sub: '> 3 hari', color: 'green' },
              { val: 'Urgent', sub: '1-3 hari', color: 'orange' },
              { val: 'Express', sub: '< 24 jam', color: 'red' },
            ].map(({ val, sub, color }) => (
              <button
                key={val}
                onClick={() => setUrgency(val)}
                className={`py-2.5 rounded-xl text-xs font-semibold border-2 transition-all duration-150 ${
                  urgency === val
                    ? color === 'green'
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : color === 'orange'
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-red-500 bg-red-50 text-red-700'
                    : 'border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {val}
                <span className="block font-normal text-gray-400 text-[10px]">{sub}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl text-white text-center">
        <p className="text-xs text-purple-200 mb-1">Estimasi Harga</p>
        <p className="text-3xl font-extrabold">
          Rp {estimated.toLocaleString('id-ID')}
        </p>
        <p className="text-xs text-purple-200 mt-1">*Harga final disepakati dengan admin</p>
      </div>

      <Link
        href="/booking"
        className="mt-4 w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold py-3.5 rounded-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      >
        <Zap size={16} />
        Pesan Sekarang
        <ArrowRight size={16} />
      </Link>
    </div>
  )
}

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border border-gray-200 rounded-2xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-gray-800 hover:bg-purple-50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <span className="text-sm md:text-base">{q}</span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-purple-500 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && (
        <div className="px-6 pb-5 text-sm text-gray-600 leading-relaxed border-t border-gray-100">
          <p className="pt-3">{a}</p>
        </div>
      )}
    </div>
  )
}

/* ─── PAGE ──────────────────────────────────────────────────── */

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white font-sans">
      <UrgencyBanner />
      <Navbar />

      {/* ── HERO ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-900 via-purple-800 to-purple-700 text-white">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `radial-gradient(circle at 25% 25%, #a78bfa 0%, transparent 50%), radial-gradient(circle at 75% 75%, #818cf8 0%, transparent 50%)`,
          }}
        />
        <div className="relative max-w-6xl mx-auto px-4 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left */}
            <div>
              <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm border border-white/25 rounded-full px-4 py-1.5 text-sm font-medium mb-6">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                <span>Tim aktif sekarang — siap terima pesanan</span>
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold leading-tight text-balance mb-5">
                Deadline Besok?
                <br />
                <span className="text-yellow-300">Kami Siap</span>{' '}
                <span className="relative">
                  Bantu!
                  <span className="absolute -bottom-1 left-0 right-0 h-1 bg-yellow-400 rounded-full opacity-60" />
                </span>
              </h1>
              <p className="text-base md:text-lg text-purple-200 leading-relaxed mb-8 max-w-lg">
                Layanan joki tugas profesional — makalah, PPT, coding, desain, jurnal, proposal.
                Cepat, original, dan harga bersahabat.
              </p>
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  href="/booking"
                  className="inline-flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-7 py-3.5 rounded-xl text-base transition-all duration-200 shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                >
                  <Zap size={18} />
                  Pesan Sekarang — Gratis
                </Link>
                <Link
                  href="/track"
                  className="inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold px-7 py-3.5 rounded-xl text-base transition-all duration-200"
                >
                  Cek Status Order
                  <ArrowRight size={16} />
                </Link>
              </div>
              <div className="mt-8 flex items-center gap-3">
                <div className="flex -space-x-2">
                  {['RK', 'BP', 'SM', 'DR'].map((init) => (
                    <div
                      key={init}
                      className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 border-2 border-white flex items-center justify-center text-xs font-bold text-white"
                    >
                      {init}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={12} className="text-yellow-400 fill-yellow-400" />
                    ))}
                  </div>
                  <p className="text-xs text-purple-300">4.9/5 dari 500+ review</p>
                </div>
              </div>
            </div>

            {/* Right — Price Calculator */}
            <div className="hidden md:block">
              <PriceCalculator />
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/15 bg-white/5 backdrop-blur-sm">
          <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCounter end={2400} suffix="+" label="Tugas Selesai" />
            <StatCounter end={98} suffix="%" label="On-Time Delivery" />
            <StatCounter end={500} suffix="+" label="Klien Puas" />
            <StatCounter end={24} suffix="/7" label="Layanan Aktif" />
          </div>
        </div>
      </section>

      {/* Mobile price calculator */}
      <section className="md:hidden bg-gray-50 px-4 py-8">
        <PriceCalculator />
      </section>

      {/* ── SERVICES ── */}
      <section className="py-16 md:py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">Layanan Kami</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Semua Jenis Tugas Kami Tangani
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">
              Dari tugas harian hingga skripsi, tim profesional kami siap membantu
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {services.map(({ icon: Icon, label, desc, base }) => (
              <Link
                key={label}
                href="/booking"
                className="group bg-white rounded-2xl border border-purple-100 p-5 text-center hover:border-purple-400 hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
              >
                <div className="w-12 h-12 mx-auto mb-3 bg-purple-50 group-hover:bg-gradient-to-br group-hover:from-purple-600 group-hover:to-indigo-600 rounded-xl flex items-center justify-center transition-all duration-200">
                  <Icon size={22} className="text-purple-600 group-hover:text-white transition-colors" />
                </div>
                <p className="font-bold text-gray-800 text-sm mb-0.5">{label}</p>
                <p className="text-xs text-gray-500 mb-2">{desc}</p>
                <p className="text-xs font-semibold text-purple-600">
                  Mulai Rp {(base / 1000).toFixed(0)}rb
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ── */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">Keunggulan</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Mengapa Ribuan Mahasiswa Pilih Kami?
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="group rounded-2xl border border-gray-200 p-6 hover:border-purple-300 hover:shadow-lg transition-all duration-200"
              >
                <div className="w-12 h-12 mb-4 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-md shadow-purple-200 group-hover:scale-110 transition-transform duration-200">
                  <Icon size={22} className="text-white" />
                </div>
                <h3 className="font-bold text-gray-800 mb-2">{title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-purple-50 via-indigo-50 to-purple-50">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">Cara Kerja</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Pesan dalam 3 Langkah Mudah
            </h2>
            <p className="text-gray-500">Tidak ribet, tidak lama — selesai dalam hitungan menit</p>
          </div>
          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="hidden md:block absolute top-10 left-[16.5%] right-[16.5%] h-0.5 bg-gradient-to-r from-purple-300 via-indigo-300 to-purple-300" />
            {steps.map((step) => (
              <div key={step.num} className="text-center relative">
                <div className="relative w-20 h-20 mx-auto mb-5 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-xl shadow-purple-200">
                  <span className="text-white font-extrabold text-2xl">{step.num}</span>
                </div>
                <h3 className="font-bold text-gray-800 text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">{step.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-10">
            <Link
              href="/booking"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold px-8 py-3.5 rounded-xl transition-all duration-200 shadow-lg shadow-purple-300 hover:-translate-y-0.5"
            >
              Mulai Pesan Sekarang
              <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* ── PRICING ── */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">Paket Harga</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Harga Transparan, Tanpa Biaya Tersembunyi
            </h2>
            <p className="text-gray-500">Pilih paket sesuai kebutuhan, harga final disepakati bersama</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`relative rounded-3xl border-2 p-7 flex flex-col ${plan.color} ${
                  plan.badge === 'Terpopuler' ? 'shadow-2xl shadow-purple-200 scale-105' : ''
                }`}
              >
                {plan.badge && (
                  <div className={`absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold text-white ${
                    plan.badge === 'Terpopuler'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600'
                      : 'bg-gradient-to-r from-yellow-500 to-orange-500'
                  }`}>
                    {plan.badge}
                  </div>
                )}
                <h3 className="font-extrabold text-xl text-gray-900 mb-1">{plan.name}</h3>
                <p className="text-2xl font-bold text-purple-700 mb-0.5">{plan.price}</p>
                <p className="text-[11px] text-green-600 font-medium mb-1 bg-green-50 rounded-lg px-2 py-1 inline-block">{plan.sub}</p>
                <p className="text-sm text-gray-500 mb-5 mt-1">{plan.desc}</p>
                <ul className="space-y-2.5 mb-7 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                      <CheckCircle size={15} className="text-green-500 shrink-0 mt-0.5" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/booking"
                  className={`w-full text-center font-bold py-3 rounded-xl transition-all duration-200 text-sm ${
                    plan.badge === 'Terpopuler'
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white hover:from-purple-700 hover:to-indigo-700 shadow-lg shadow-purple-200'
                      : 'bg-gray-100 hover:bg-purple-50 text-purple-700 border border-purple-200'
                  }`}
                >
                  Pilih {plan.name}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className="py-16 md:py-20 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">Testimoni</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Apa Kata Klien Kami?
            </h2>
            <p className="text-gray-500">Bergabung dengan 500+ mahasiswa yang sudah puas</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {testimonials.map((t) => (
              <div
                key={t.name}
                className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex gap-0.5 mb-3">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} size={14} className="text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-gray-700 text-sm leading-relaxed mb-4">{`"${t.text}"`}</p>
                <div className="flex items-center gap-3 pt-3 border-t border-gray-100">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {t.name.split(' ').map((n) => n[0]).join('')}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-800 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-500">{t.univ}</p>
                  </div>
                  <div className="ml-auto">
                    <span className="text-xs bg-purple-100 text-purple-700 font-medium px-2 py-0.5 rounded-full">
                      {t.task}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRUST WALL ── */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">Mengapa Kami</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Alasan Ribuan Mahasiswa Percaya Kami
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto">Bukan sekadar klaim — ini adalah standar yang kami jaga setiap hari</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trustPoints.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center p-6 rounded-2xl border border-purple-100 bg-gradient-to-b from-purple-50 to-white hover:shadow-lg hover:-translate-y-1 transition-all duration-200">
                <div className="w-14 h-14 mx-auto mb-4 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-md shadow-purple-200">
                  <Icon size={26} className="text-white" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2 text-sm md:text-base">{title}</h3>
                <p className="text-xs md:text-sm text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TEAM ── */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-indigo-900 via-purple-800 to-purple-700 text-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-yellow-300 font-semibold text-sm uppercase tracking-widest mb-2">Tim Kami</p>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-3 text-balance">
              Kenali Para Ahli di Balik Layanan Kami
            </h2>
            <p className="text-purple-200 max-w-2xl mx-auto">
              Tim kami terdiri dari <span className="text-yellow-300 font-bold">6 spesialis aktif</span> dari berbagai universitas terkemuka Indonesia,
              dengan total lebih dari <span className="text-yellow-300 font-bold">1.800+ order</span> berhasil diselesaikan.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {team.map((member) => (
              <div
                key={member.name}
                className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 hover:bg-white/15 hover:-translate-y-1 transition-all duration-200"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${member.color} flex items-center justify-center shadow-lg shrink-0`}>
                    <span className="text-white font-extrabold text-lg">{member.initials}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-base">{member.name}</h3>
                    <p className="text-purple-200 text-xs leading-tight">{member.role}</p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-xs text-purple-200">
                    <GraduationCap size={13} className="text-yellow-300 shrink-0" />
                    <span>{member.univ} — {member.prodi}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-purple-200">
                    <Briefcase size={13} className="text-yellow-300 shrink-0" />
                    <span>Pengalaman: <span className="text-white font-semibold">{member.exp}</span></span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-purple-200">
                    <CheckCircle size={13} className="text-yellow-300 shrink-0" />
                    <span>Order selesai: <span className="text-white font-semibold">{member.orders}</span></span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {member.skills.map((skill) => (
                    <span key={skill} className="text-[11px] font-medium bg-white/20 text-white px-2.5 py-1 rounded-full">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { val: '6', label: 'Anggota Aktif' },
              { val: '6', label: 'Universitas Berbeda' },
              { val: '1.800+', label: 'Order Selesai' },
              { val: '2-5 thn', label: 'Rata-rata Pengalaman' },
            ].map(({ val, label }) => (
              <div key={label} className="bg-white/10 rounded-2xl p-4 text-center border border-white/20">
                <p className="text-2xl font-extrabold text-yellow-300">{val}</p>
                <p className="text-xs text-purple-200 mt-1">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <div className="text-center mb-12">
            <p className="text-purple-600 font-semibold text-sm uppercase tracking-widest mb-2">FAQ</p>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3 text-balance">
              Pertanyaan yang Sering Ditanyakan
            </h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq) => (
              <FAQItem key={faq.q} q={faq.q} a={faq.a} />
            ))}
          </div>
          <div className="mt-8 text-center">
            <p className="text-gray-500 text-sm mb-3">Masih ada pertanyaan?</p>
            <a
              href="https://wa.me/6283809854477?text=Halo%2C%20saya%20ingin%20bertanya%20tentang%20joki%20tugas"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-400 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200 text-sm"
            >
              <Phone size={16} />
              Tanya via WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* ── FINAL CTA ── */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-indigo-900 via-purple-800 to-purple-700 text-white">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-yellow-400/20 border border-yellow-400/40 rounded-full px-4 py-1.5 text-sm font-medium text-yellow-300 mb-6">
            <TrendingUp size={14} />
            <span>Lebih dari 2.400 tugas berhasil diselesaikan</span>
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold mb-4 text-balance">
            Jangan Tunggu Deadline Mepet
          </h2>
          <p className="text-purple-200 mb-8 text-lg max-w-xl mx-auto leading-relaxed">
            Pesan sekarang, konsultasi gratis, dan dapatkan hasil terbaik tepat waktu.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/booking"
              className="inline-flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 font-bold px-8 py-4 rounded-xl text-lg transition-all duration-200 shadow-xl hover:-translate-y-0.5"
            >
              <Zap size={20} />
              Pesan Sekarang — Gratis
            </Link>
            <a
              href="https://wa.me/6283809854477?text=Halo%2C%20saya%20ingin%20pesan%20joki%20tugas"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white font-bold px-8 py-4 rounded-xl text-lg transition-all duration-200 shadow-xl hover:-translate-y-0.5"
            >
              <MessageCircle size={20} />
              Chat Admin
            </a>
          </div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-gray-950 text-gray-400 py-10">
        <div className="max-w-6xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center">
                  <Zap size={16} className="text-white" />
                </div>
                <span className="font-bold text-white text-lg">Joki Tugas Kilat</span>
              </div>
              <p className="text-sm leading-relaxed">
                Solusi tugas cepat, berkualitas, dan terpercaya untuk mahasiswa Indonesia.
              </p>
            </div>
            <div>
              <p className="font-semibold text-white mb-3">Layanan</p>
              <ul className="space-y-1.5 text-sm">
                {services.map((s) => (
                  <li key={s.label}>
                    <Link href="/booking" className="hover:text-purple-400 transition-colors">
                      {s.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-white mb-3">Kontak & Tim</p>
              <div className="space-y-2 text-sm">
                <a
                  href="https://wa.me/6281295991378"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 hover:text-green-400 transition-colors"
                >
                  <MessageCircle size={14} />
                  081295991378
                </a>
                <div className="flex items-center gap-2 text-gray-500">
                  <Users size={14} />
                  <span>6 spesialis aktif</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500">
                  <GraduationCap size={14} />
                  <span>ITB, UI, UGM, UB, UNDIP, ISI</span>
                </div>
                <p className="text-xs text-gray-600 mt-2">
                  Melayani 24 jam / 7 hari seminggu
                </p>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-600">
            <p>2026 Joki Tugas Kilat. Semua hak dilindungi.</p>
            <a
              href="/admin"
              className="hover:text-gray-400 transition-colors duration-200 underline underline-offset-2"
            >
              Admin Panel
            </a>
          </div>
        </div>
      </footer>

      {/* ── FLOATING WA BUTTON ── */}
      <a
        href="https://wa.me/6283809854477?text=Halo%2C%20saya%20ingin%20pesan%20joki%20tugas"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 bg-green-500 hover:bg-green-400 text-white font-semibold px-4 py-3 rounded-2xl shadow-2xl shadow-green-400/40 hover:shadow-green-400/60 hover:-translate-y-1 transition-all duration-200"
        aria-label="Chat WhatsApp"
      >
        <MessageCircle size={20} className="shrink-0" />
        <span className="text-sm hidden sm:block">Chat Admin</span>
        <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-white text-[9px] font-bold">1</span>
      </a>
    </div>
  )
}
