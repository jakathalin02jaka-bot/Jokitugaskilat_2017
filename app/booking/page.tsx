'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import { generateBookingId, saveBooking } from '@/lib/storage'
import { buildBookingMessage, getAdminWaLink } from '@/lib/whatsapp'
import type { Booking, TaskType, UrgencyLevel, CatalogItem } from '@/lib/types'
import { getCatalog } from '@/lib/storage'
import {
  User, Phone, BookOpen, FileText, Calendar, Zap, Banknote,
  MessageSquare, CheckCircle, ChevronRight, ChevronLeft,
  Copy, ExternalLink, ArrowLeft, Calculator,
  BookMarked, Code, Palette, PresentationIcon, MoreHorizontal,
  Clock, Shield, Star, Tag,
} from 'lucide-react'

const DRAFT_KEY = 'jtk_booking_draft'

interface FormData {
  nama: string
  whatsapp: string
  jenistugas: TaskType | ''
  detail: string
  deadline: string
  urgensi: UrgencyLevel
  harga: string
  catatan: string
}

const defaultForm: FormData = {
  nama: '', whatsapp: '', jenistugas: '', detail: '',
  deadline: '', urgensi: 'Normal', harga: '', catatan: '',
}

// base = harga per halaman/slide (Coding & Desain = per proyek/fixed)
const taskTypes: { value: TaskType; icon: React.ElementType; desc: string; base: number; fixed: boolean; note: string }[] = [
  { value: 'Makalah',  icon: BookOpen,         desc: 'Akademik & ilmiah',   base: 6000,  fixed: false, note: 'Rp 6.000 / halaman · 20 hlm = Rp 120rb' },
  { value: 'PPT',      icon: PresentationIcon, desc: 'Presentasi menarik',  base: 5000,  fixed: false, note: 'Rp 5.000 / slide · 20 slide = Rp 100rb' },
  { value: 'Coding',   icon: Code,             desc: 'Web, mobile, algo',   base: 50000, fixed: true,  note: 'Mulai Rp 50.000 / proyek' },
  { value: 'Desain',   icon: Palette,          desc: 'Grafis & UI/UX',      base: 25000, fixed: true,  note: 'Mulai Rp 25.000 / desain' },
  { value: 'Jurnal',   icon: FileText,         desc: 'Publikasi & artikel', base: 8000,  fixed: false, note: 'Rp 8.000 / halaman · 20 hlm = Rp 160rb' },
  { value: 'Proposal', icon: BookMarked,       desc: 'Skripsi & penelitian', base: 7000, fixed: false, note: 'Rp 7.000 / halaman · Bab 3 = ~Rp 140rb' },
  { value: 'Lainnya',  icon: MoreHorizontal,   desc: 'Tugas apapun',        base: 5000,  fixed: false, note: 'Nego — mulai Rp 5.000 / hlm' },
]

const urgencyOptions: { value: UrgencyLevel; label: string; desc: string; multiplier: number; colorClass: string; badgeClass: string }[] = [
  { value: 'Normal',  label: 'Normal',  desc: 'Lebih dari 3 hari',  multiplier: 1.0, colorClass: 'border-emerald-400 bg-emerald-50', badgeClass: 'bg-emerald-100 text-emerald-700' },
  { value: 'Urgent',  label: 'Urgent',  desc: '1 – 3 hari',         multiplier: 1.4, colorClass: 'border-orange-400 bg-orange-50',  badgeClass: 'bg-orange-100 text-orange-700' },
  { value: 'Express', label: 'Express', desc: 'Kurang dari 24 jam', multiplier: 1.8, colorClass: 'border-red-400 bg-red-50',         badgeClass: 'bg-red-100 text-red-700' },
]

// Default pages assumption per task type for auto-estimate
const defaultPages: Record<string, number> = {
  Makalah: 10, PPT: 15, Coding: 1, Desain: 1, Jurnal: 10, Proposal: 15, Lainnya: 10,
}

interface FieldError { [key: string]: string }

const minDeadline = () => {
  const d = new Date()
  d.setHours(d.getHours() + 1)
  return d.toISOString().slice(0, 16)
}

/* ─── Price estimate (accepts catalog to use live data) ───── */
function estimatePrice(
  jenistugas: TaskType | '',
  urgensi: UrgencyLevel,
  hargaInput: string,
  catalog?: CatalogItem[],
): number | null {
  if (hargaInput && !isNaN(Number(hargaInput))) return Number(hargaInput)
  const mult = urgencyOptions.find((u) => u.value === urgensi)?.multiplier ?? 1
  // Try live catalog first
  if (catalog?.length) {
    const c = catalog.find((item) => item.label === jenistugas)
    if (c) {
      const units = c.fixed ? 1 : (defaultPages[c.label] ?? 10)
      return Math.round(c.basePrice * units * mult)
    }
  }
  // Fallback to static defaults
  const task = taskTypes.find((t) => t.value === jenistugas)
  if (!task) return null
  const units = task.fixed ? 1 : (defaultPages[task.value] ?? 10)
  return Math.round(task.base * units * mult)
}

export default function BookingPage() {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState<FormData>(defaultForm)
  const [errors, setErrors] = useState<FieldError>({})
  const [submitted, setSubmitted] = useState(false)
  const [bookingResult, setBookingResult] = useState<Booking | null>(null)
  const [liveCatalog, setLiveCatalog] = useState<CatalogItem[]>([])

  useEffect(() => {
    setLiveCatalog(getCatalog().filter((c) => c.active))
  }, [])
  const [copied, setCopied] = useState(false)
  const [bookingId] = useState(() => generateBookingId())

  // Load draft
  useEffect(() => {
    try {
      const draft = localStorage.getItem(DRAFT_KEY)
      if (draft) setForm(JSON.parse(draft))
    } catch {}
  }, [])

  // Auto-save draft
  useEffect(() => {
    if (!submitted) {
      try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)) } catch {}
    }
  }, [form, submitted])

  const set = (field: keyof FormData, value: string) => {
    setForm((p) => ({ ...p, [field]: value }))
    setErrors((p) => { const e = { ...p }; delete e[field]; return e })
  }

  const validate = (s: number): boolean => {
    const e: FieldError = {}
    if (s === 1) {
      if (!form.nama.trim()) e.nama = 'Nama tidak boleh kosong'
      if (!form.whatsapp.trim()) e.whatsapp = 'Nomor WhatsApp diperlukan'
      else if (!/^(\+62|62|0)[0-9]{8,13}$/.test(form.whatsapp.replace(/\s/g, '')))
        e.whatsapp = 'Format nomor WA tidak valid (contoh: 08xxx)'
      if (!form.jenistugas) e.jenistugas = 'Pilih jenis tugas'
    }
    if (s === 2) {
      if (!form.detail.trim() || form.detail.trim().length < 20)
        e.detail = 'Jelaskan detail tugas minimal 20 karakter'
      if (!form.deadline) e.deadline = 'Pilih deadline pengerjaan'
      else if (new Date(form.deadline) <= new Date()) e.deadline = 'Deadline tidak boleh di masa lalu'
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => { if (validate(step)) setStep((s) => s + 1) }
  const prev = () => setStep((s) => s - 1)

  const handleSubmit = () => {
    const est = estimatePrice(form.jenistugas, form.urgensi, form.harga, liveCatalog)
    const booking: Booking = {
      id: bookingId,
      nama: form.nama.trim(),
      whatsapp: form.whatsapp.trim(),
      jenistugas: form.jenistugas as TaskType,
      detail: form.detail.trim(),
      deadline: new Date(form.deadline).toISOString(),
      urgensi: form.urgensi,
      harga: est ?? 0,
      catatan: form.catatan.trim(),
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    saveBooking(booking)
    setBookingResult(booking)
    setSubmitted(true)
    try { localStorage.removeItem(DRAFT_KEY) } catch {}
  }

  const estPrice = estimatePrice(form.jenistugas, form.urgensi, form.harga, liveCatalog)

  if (submitted && bookingResult) {
    const waLink = getAdminWaLink(buildBookingMessage(bookingResult))
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-white font-sans">
        <Navbar />
        <div className="max-w-lg mx-auto px-4 py-12">
          <div className="bg-white rounded-3xl shadow-xl border border-purple-100 overflow-hidden">
            <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-8 text-center text-white">
              <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-white/20 flex items-center justify-center">
                <CheckCircle size={40} className="text-white" />
              </div>
              <h1 className="text-2xl font-extrabold mb-1">Booking Berhasil!</h1>
              <p className="text-purple-200 text-sm">Admin akan segera menghubungi Anda</p>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-center p-4 bg-purple-50 rounded-2xl border border-purple-200">
                <p className="text-xs text-gray-500 mb-1">Nomor Booking Anda</p>
                <p className="text-2xl font-extrabold text-purple-700 tracking-wider">{bookingResult.id}</p>
                <button
                  onClick={() => { navigator.clipboard.writeText(bookingResult.id); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-purple-600 hover:text-purple-800 font-medium transition-colors"
                >
                  <Copy size={12} />
                  {copied ? 'Tersalin!' : 'Salin nomor'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: 'Nama', val: bookingResult.nama },
                  { label: 'WhatsApp', val: bookingResult.whatsapp },
                  { label: 'Jenis Tugas', val: bookingResult.jenistugas },
                  { label: 'Urgensi', val: bookingResult.urgensi },
                  { label: 'Deadline', val: new Date(bookingResult.deadline).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) },
                  { label: 'Est. Harga', val: `Rp ${bookingResult.harga.toLocaleString('id-ID')}` },
                ].map(({ label, val }) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                    <p className="font-semibold text-gray-800 truncate">{val}</p>
                  </div>
                ))}
              </div>

              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-sm text-amber-800">
                <p className="font-semibold mb-1">Langkah Selanjutnya</p>
                <p>Klik tombol di bawah untuk konfirmasi order via WhatsApp. Admin kami akan merespons dalam kurang dari 5 menit.</p>
              </div>

              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white font-bold py-4 rounded-2xl text-base transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-green-200"
              >
                <ExternalLink size={18} />
                Konfirmasi ke Admin via WhatsApp
              </a>

              <div className="flex gap-3">
                <Link
                  href="/my-bookings"
                  className="flex-1 flex items-center justify-center gap-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold py-3 rounded-xl text-sm transition-colors"
                >
                  Lihat Booking Saya
                </Link>
                <Link
                  href="/"
                  className="flex-1 flex items-center justify-center gap-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 rounded-xl text-sm transition-colors"
                >
                  Kembali ke Beranda
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-white font-sans">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-purple-700 mb-4 transition-colors">
            <ArrowLeft size={14} />
            Kembali ke Beranda
          </Link>
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-2">Form Booking Tugas</h1>
          <p className="text-gray-500 text-sm">Isi data di bawah, admin kami siap merespons dalam 5 menit</p>
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap justify-center gap-4 mb-8">
          {[
            { icon: Zap, label: 'Respons < 5 menit', color: 'text-yellow-600 bg-yellow-50' },
            { icon: Shield, label: '100% Original', color: 'text-blue-600 bg-blue-50' },
            { icon: Star, label: 'Revisi Gratis', color: 'text-purple-600 bg-purple-50' },
            { icon: Clock, label: 'On-Time Guarantee', color: 'text-green-600 bg-green-50' },
          ].map(({ icon: Icon, label, color }) => (
            <div key={label} className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${color}`}>
              <Icon size={13} />
              {label}
            </div>
          ))}
        </div>

        <div className="grid md:grid-cols-[1fr_320px] gap-6 items-start">
          {/* ── MAIN FORM ── */}
          <div className="bg-white rounded-3xl shadow-lg border border-purple-100 overflow-hidden">
            {/* Step indicator */}
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center gap-2">
                {[
                  { n: 1, label: 'Data Diri' },
                  { n: 2, label: 'Detail Tugas' },
                  { n: 3, label: 'Konfirmasi' },
                ].map(({ n, label }, i) => (
                  <div key={n} className="flex items-center gap-2 flex-1">
                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 ${
                          step > n
                            ? 'bg-green-500 text-white'
                            : step === n
                              ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-300'
                              : 'bg-gray-100 text-gray-400'
                        }`}
                      >
                        {step > n ? <CheckCircle size={16} /> : n}
                      </div>
                      <span className={`text-xs font-semibold hidden sm:block ${step === n ? 'text-purple-700' : 'text-gray-400'}`}>
                        {label}
                      </span>
                    </div>
                    {i < 2 && (
                      <div className={`flex-1 h-0.5 rounded-full mx-1 transition-all duration-500 ${step > n ? 'bg-green-400' : 'bg-gray-200'}`} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 md:p-8">
              {/* ── STEP 1 ── */}
              {step === 1 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-lg font-bold text-gray-900 mb-1">Data Diri</p>
                    <p className="text-sm text-gray-500">Informasi kontak untuk koordinasi dengan admin</p>
                  </div>

                  {/* Nama */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Nama Lengkap <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Contoh: Rina Sari"
                        value={form.nama}
                        onChange={(e) => set('nama', e.target.value)}
                        className={`w-full pl-10 pr-4 py-3 rounded-xl border-2 text-sm outline-none transition-all duration-150 ${
                          errors.nama
                            ? 'border-red-400 bg-red-50'
                            : 'border-gray-200 focus:border-purple-400 bg-white hover:border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.nama && <p className="mt-1 text-xs text-red-500">{errors.nama}</p>}
                  </div>

                  {/* WhatsApp */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Nomor WhatsApp <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="tel"
                        placeholder="08xxxxxxxxxx"
                        value={form.whatsapp}
                        onChange={(e) => set('whatsapp', e.target.value)}
                        className={`w-full pl-10 pr-4 py-3 rounded-xl border-2 text-sm outline-none transition-all duration-150 ${
                          errors.whatsapp
                            ? 'border-red-400 bg-red-50'
                            : 'border-gray-200 focus:border-purple-400 bg-white hover:border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.whatsapp && <p className="mt-1 text-xs text-red-500">{errors.whatsapp}</p>}
                    <p className="mt-1 text-xs text-gray-400">Format: 08xxxxxxxxxx atau +62xxxxxxxxxx</p>
                  </div>

                  {/* Jenis Tugas */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Jenis Tugas <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {(liveCatalog.length
                        ? liveCatalog.map((c) => ({
                            value: c.label as TaskType,
                            desc: c.desc,
                            note: c.fixed
                              ? `Mulai Rp ${c.basePrice.toLocaleString('id-ID')} / ${c.unit}`
                              : `Rp ${c.basePrice.toLocaleString('id-ID')} / ${c.unit}`,
                          }))
                        : taskTypes.map((t) => ({ value: t.value, desc: t.desc, note: t.note }))
                      ).map(({ value, desc, note }) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => set('jenistugas', value)}
                          className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 text-center transition-all duration-150 ${
                            form.jenistugas === value
                              ? 'border-purple-500 bg-purple-50 text-purple-700'
                              : 'border-gray-200 text-gray-600 hover:border-purple-300 hover:bg-purple-50/50'
                          }`}
                        >
                          <BookOpen size={18} />
                          <span className="text-xs font-bold leading-tight">{value}</span>
                          <span className="text-[10px] text-gray-400 leading-tight hidden sm:block">{desc}</span>
                          <span className={`text-[10px] font-semibold leading-tight ${form.jenistugas === value ? 'text-purple-500' : 'text-green-600'}`}>{note}</span>
                        </button>
                      ))}
                    </div>
                    {errors.jenistugas && <p className="mt-1 text-xs text-red-500">{errors.jenistugas}</p>}
                  </div>
                </div>
              )}

              {/* ── STEP 2 ── */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-lg font-bold text-gray-900 mb-1">Detail Tugas</p>
                    <p className="text-sm text-gray-500">Jelaskan tugas Anda sedetail mungkin agar hasil optimal</p>
                  </div>

                  {/* Detail */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Deskripsi Tugas <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      placeholder="Contoh: Makalah tentang perubahan iklim, 15 halaman, format APA, include daftar pustaka minimal 10 sumber..."
                      value={form.detail}
                      onChange={(e) => set('detail', e.target.value)}
                      rows={5}
                      className={`w-full px-4 py-3 rounded-xl border-2 text-sm outline-none resize-none transition-all duration-150 ${
                        errors.detail
                          ? 'border-red-400 bg-red-50'
                          : 'border-gray-200 focus:border-purple-400 bg-white hover:border-gray-300'
                      }`}
                    />
                    <div className="flex justify-between mt-1">
                      {errors.detail ? (
                        <p className="text-xs text-red-500">{errors.detail}</p>
                      ) : (
                        <p className="text-xs text-gray-400">Minimal 20 karakter</p>
                      )}
                      <p className={`text-xs ${form.detail.length < 20 ? 'text-red-400' : 'text-green-500'}`}>
                        {form.detail.length} karakter
                      </p>
                    </div>
                  </div>

                  {/* Deadline */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Deadline <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                      <input
                        type="datetime-local"
                        value={form.deadline}
                        min={minDeadline()}
                        onChange={(e) => set('deadline', e.target.value)}
                        className={`w-full pl-10 pr-4 py-3 rounded-xl border-2 text-sm outline-none transition-all duration-150 ${
                          errors.deadline
                            ? 'border-red-400 bg-red-50'
                            : 'border-gray-200 focus:border-purple-400 bg-white hover:border-gray-300'
                        }`}
                      />
                    </div>
                    {errors.deadline && <p className="mt-1 text-xs text-red-500">{errors.deadline}</p>}
                  </div>

                  {/* Urgensi */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Tingkat Urgensi</label>
                    <div className="grid grid-cols-3 gap-3">
                      {urgencyOptions.map(({ value, label, desc, badgeClass, colorClass }) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => set('urgensi', value)}
                          className={`p-3.5 rounded-xl border-2 text-left transition-all duration-150 ${
                            form.urgensi === value ? colorClass : 'border-gray-200 bg-white hover:border-gray-300'
                          }`}
                        >
                          <span className={`inline-block text-xs font-bold px-2 py-0.5 rounded-full mb-1 ${
                            form.urgensi === value ? badgeClass : 'bg-gray-100 text-gray-500'
                          }`}>
                            {label}
                          </span>
                          <p className="text-[11px] text-gray-500">{desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Harga */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Harga yang Disetujui (opsional)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-gray-500">Rp</span>
                      <input
                        type="number"
                        placeholder="Kosongkan jika belum disepakati"
                        value={form.harga}
                        onChange={(e) => set('harga', e.target.value)}
                        className="w-full pl-10 pr-4 py-3 rounded-xl border-2 border-gray-200 focus:border-purple-400 text-sm outline-none transition-all duration-150 hover:border-gray-300"
                      />
                    </div>
                    {estPrice && !form.harga && (
                      <p className="mt-1 text-xs text-purple-600">
                        Estimasi: Rp {estPrice.toLocaleString('id-ID')} (final disepakati dengan admin)
                      </p>
                    )}
                  </div>

                  {/* Catatan */}
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                      Catatan Tambahan <span className="text-gray-400 font-normal">(opsional)</span>
                    </label>
                    <textarea
                      placeholder="Kebutuhan khusus, referensi, atau hal penting lainnya..."
                      value={form.catatan}
                      onChange={(e) => set('catatan', e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-purple-400 text-sm outline-none resize-none transition-all duration-150 hover:border-gray-300"
                    />
                  </div>
                </div>
              )}

              {/* ── STEP 3 ── */}
              {step === 3 && (
                <div className="space-y-5">
                  <div>
                    <p className="text-lg font-bold text-gray-900 mb-1">Konfirmasi Pesanan</p>
                    <p className="text-sm text-gray-500">Periksa kembali sebelum mengirim</p>
                  </div>

                  <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl p-5 border border-purple-200">
                    <div className="flex items-center justify-between mb-4">
                      <p className="text-xs text-gray-500">Nomor Booking</p>
                      <p className="font-extrabold text-purple-700 tracking-wide">{bookingId}</p>
                    </div>
                    <div className="space-y-3 text-sm">
                      {[
                        { label: 'Nama', val: form.nama },
                        { label: 'WhatsApp', val: form.whatsapp },
                        { label: 'Jenis Tugas', val: form.jenistugas },
                        { label: 'Urgensi', val: form.urgensi },
                        { label: 'Deadline', val: form.deadline ? new Date(form.deadline).toLocaleString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-' },
                        { label: 'Est. Harga', val: estPrice ? `Rp ${estPrice.toLocaleString('id-ID')}` : 'Disepakati dengan admin' },
                      ].map(({ label, val }) => (
                        <div key={label} className="flex justify-between items-start gap-4">
                          <span className="text-gray-500 shrink-0">{label}</span>
                          <span className="font-semibold text-gray-800 text-right">{val}</span>
                        </div>
                      ))}
                    </div>
                    {form.detail && (
                      <div className="mt-4 pt-4 border-t border-purple-200">
                        <p className="text-xs text-gray-500 mb-1">Detail Tugas</p>
                        <p className="text-sm text-gray-700 leading-relaxed">{form.detail}</p>
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-green-50 border border-green-200 rounded-2xl text-sm text-green-800 flex gap-3">
                    <CheckCircle size={18} className="shrink-0 mt-0.5 text-green-600" />
                    <div>
                      <p className="font-semibold">Setelah mengirim...</p>
                      <p className="text-green-700 text-xs mt-0.5">
                        Anda akan diarahkan ke WhatsApp untuk konfirmasi langsung dengan admin. Respons dalam 5 menit!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Navigation */}
              <div className="flex gap-3 mt-8">
                {step > 1 && (
                  <button
                    onClick={prev}
                    className="flex items-center gap-2 px-5 py-3 rounded-xl border-2 border-gray-200 text-gray-600 font-semibold text-sm hover:border-gray-300 hover:bg-gray-50 transition-all duration-150"
                  >
                    <ChevronLeft size={16} />
                    Kembali
                  </button>
                )}
                {step < 3 ? (
                  <button
                    onClick={next}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold py-3 rounded-xl text-sm transition-all duration-150 shadow-md shadow-purple-300"
                  >
                    Lanjut
                    <ChevronRight size={16} />
                  </button>
                ) : (
                  <button
                    onClick={handleSubmit}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white font-bold py-3 rounded-xl text-sm transition-all duration-150 shadow-md shadow-green-300"
                  >
                    <Zap size={16} />
                    Kirim Booking Sekarang
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* ── SIDEBAR ── */}
          <div className="space-y-4 sticky top-20">
            {/* Price preview */}
            <div className="bg-white rounded-2xl border border-purple-100 shadow-md p-5">
              <div className="flex items-center gap-2 mb-4">
                <Calculator size={16} className="text-purple-600" />
                <p className="font-bold text-gray-800 text-sm">Estimasi Harga</p>
              </div>
              {form.jenistugas ? (
                <div className="space-y-3">
                  <div className="text-center py-3 bg-purple-50 rounded-2xl border border-purple-100">
                    <p className="text-xs text-gray-400 mb-1">{form.jenistugas} · {form.urgensi}</p>
                    <p className="text-3xl font-extrabold text-purple-700">
                      Rp {(estPrice ?? 0).toLocaleString('id-ID')}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1">*estimasi — final disepakati bersama admin</p>
                  </div>
                  {/* Per-unit breakdown */}
                  {(() => {
                    const t = taskTypes.find((x) => x.value === form.jenistugas)
                    if (!t) return null
                    return (
                      <div className="text-xs bg-gray-50 rounded-xl px-3 py-2.5 space-y-1 border border-gray-100">
                        {!t.fixed && (
                          <div className="flex justify-between text-gray-500">
                            <span>Harga per halaman</span>
                            <span className="font-semibold text-gray-700">Rp {t.base.toLocaleString('id-ID')}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-gray-500">
                          <span>Asumsi {t.fixed ? 'proyek' : `${defaultPages[t.value]} halaman`}</span>
                          <span className="font-semibold text-gray-700">
                            Rp {(t.base * (t.fixed ? 1 : (defaultPages[t.value] ?? 10))).toLocaleString('id-ID')}
                          </span>
                        </div>
                        {form.urgensi !== 'Normal' && (
                          <div className={`flex justify-between font-medium ${form.urgensi === 'Urgent' ? 'text-orange-600' : 'text-red-600'}`}>
                            <span>Biaya {form.urgensi} ({form.urgensi === 'Urgent' ? '×1.4' : '×1.8'})</span>
                            <span>diterapkan</span>
                          </div>
                        )}
                      </div>
                    )
                  })()}
                  <div className="text-[11px] text-green-700 bg-green-50 rounded-xl px-3 py-2 border border-green-100 font-medium">
                    Contoh: Makalah 20 hlm Normal = Rp {(6000 * 20).toLocaleString('id-ID')}
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400 text-center py-4">Pilih jenis tugas untuk melihat estimasi harga</p>
              )}
            </div>

            {/* Guarantees */}
            <div className="bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl p-5 text-white text-sm">
              <p className="font-bold mb-3">Jaminan Kami</p>
              <ul className="space-y-2.5">
                {[
                  'Respons admin < 5 menit',
                  'Hasil 100% original',
                  'Revisi gratis hingga puas',
                  'On-time atau uang kembali',
                  'Privasi data terjamin',
                ].map((g) => (
                  <li key={g} className="flex items-center gap-2 text-xs text-purple-100">
                    <CheckCircle size={13} className="text-green-300 shrink-0" />
                    {g}
                  </li>
                ))}
              </ul>
            </div>

            {/* Auto-save indicator */}
            <div className="flex items-center gap-2 px-4 py-2.5 bg-green-50 rounded-xl border border-green-200 text-xs text-green-700">
              <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
              Draft tersimpan otomatis
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
