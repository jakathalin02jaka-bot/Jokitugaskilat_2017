'use client'

import { useState, useEffect, useCallback } from 'react'
import Navbar from '@/components/Navbar'
import StatusBadge from '@/components/StatusBadge'
import {
  getAllBookings,
  updateBookingStatus,
  deleteBooking,
  exportToCSV,
  getCatalog,
  saveCatalog,
  resetCatalog,
  DEFAULT_CATALOG,
} from '@/lib/storage'
import type { CatalogItem } from '@/lib/types'
import {
  buildConfirmationMessage,
  buildCancellationMessage,
  buildCompletionMessage,
  getWaLink,
  buildBookingMessage,
  getAdminWaLink,
} from '@/lib/whatsapp'
import type { Booking, BookingStatus } from '@/lib/types'
import {
  ShieldCheck,
  LogIn,
  LogOut,
  Search,
  Filter,
  Download,
  CheckCircle,
  XCircle,
  Trophy,
  Trash2,
  Eye,
  MessageCircle,
  ChevronDown,
  BarChart3,
  Users,
  Clock,
  DollarSign,
  RefreshCcw,
  AlertCircle,
  X,
  Tag,
  Plus,
  Save,
  RotateCcw,
  GripVertical,
  ToggleLeft,
  ToggleRight,
  Pencil,
  BookOpen,
} from 'lucide-react'

const ADMIN_USER = 'jakathalin02'
const ADMIN_PASS = 'Jakaajjaa123'

type FilterStatus = BookingStatus | 'all'
type SortKey = 'createdAt' | 'deadline' | 'harga' | 'status'

const statusOptions: { value: FilterStatus; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Confirmed', label: 'Dikonfirmasi' },
  { value: 'Completed', label: 'Selesai' },
  { value: 'Cancelled', label: 'Dibatalkan' },
]

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false)
  const [loginError, setLoginError] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')

  const [bookings, setBookings] = useState<Booking[]>([])
  const [filtered, setFiltered] = useState<Booking[]>([])
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all')
  const [searchQ, setSearchQ] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortAsc, setSortAsc] = useState(false)
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Tab
  const [activeTab, setActiveTab] = useState<'bookings' | 'catalog'>('bookings')

  // Catalog state
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null)
  const [catalogSaved, setCatalogSaved] = useState(false)
  const newItemTemplate: CatalogItem = {
    id: '', label: '', desc: '', basePrice: 5000, fixed: false, unit: 'halaman', active: true,
  }
  const [newItem, setNewItem] = useState<CatalogItem>({ ...newItemTemplate })
  const [showAddForm, setShowAddForm] = useState(false)

  // Detail modal
  const [detailBooking, setDetailBooking] = useState<Booking | null>(null)
  // Cancel modal
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState<Booking | null>(null)
  // Complete modal
  const [completeTarget, setCompleteTarget] = useState<Booking | null>(null)

  const loadData = useCallback(() => {
    const data = getAllBookings().sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    setBookings(data)
  }, [])

  useEffect(() => {
    if (loggedIn) {
      loadData()
      setCatalog(getCatalog())
    }
  }, [loggedIn, loadData])

  useEffect(() => {
    let result = [...bookings]
    if (statusFilter !== 'all') result = result.filter((b) => b.status === statusFilter)
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase()
      result = result.filter(
        (b) =>
          b.id.toLowerCase().includes(q) ||
          b.nama.toLowerCase().includes(q) ||
          b.whatsapp.includes(q) ||
          b.jenistugas.toLowerCase().includes(q)
      )
    }
    if (dateFrom) result = result.filter((b) => new Date(b.createdAt) >= new Date(dateFrom))
    if (dateTo) result = result.filter((b) => new Date(b.createdAt) <= new Date(dateTo + 'T23:59:59'))

    result.sort((a, b) => {
      let va: number | string, vb: number | string
      if (sortKey === 'harga') { va = a.harga; vb = b.harga }
      else if (sortKey === 'status') { va = a.status; vb = b.status }
      else { va = new Date(a[sortKey]).getTime(); vb = new Date(b[sortKey]).getTime() }
      if (va < vb) return sortAsc ? -1 : 1
      if (va > vb) return sortAsc ? 1 : -1
      return 0
    })

    setFiltered(result)
  }, [bookings, statusFilter, searchQ, sortKey, sortAsc, dateFrom, dateTo])

  function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    if (username === ADMIN_USER && password === ADMIN_PASS) {
      setLoggedIn(true)
      setLoginError('')
    } else {
      setLoginError('Username atau password salah')
    }
  }

  function doConfirm(b: Booking) {
    updateBookingStatus(b.id, 'Confirmed', { waktuKonfirmasi: new Date().toISOString() })
    loadData()
  }

  function doComplete() {
    if (!completeTarget) return
    updateBookingStatus(completeTarget.id, 'Completed')
    setCompleteTarget(null)
    loadData()
  }

  function doCancel() {
    if (!cancelTarget) return
    updateBookingStatus(cancelTarget.id, 'Cancelled', { alasanBatal: cancelReason })
    setCancelTarget(null)
    setCancelReason('')
    loadData()
  }

  function doDelete() {
    if (!deleteTarget) return
    deleteBooking(deleteTarget.id)
    setDeleteTarget(null)
    // close detail modal too if it was showing this booking
    if (detailBooking?.id === deleteTarget.id) setDetailBooking(null)
    loadData()
  }

  /* ─── Catalog helpers ──────────────────────────────────── */
  function handleSaveCatalog(updated: CatalogItem[]) {
    saveCatalog(updated)
    setCatalog(updated)
    setCatalogSaved(true)
    setTimeout(() => setCatalogSaved(false), 2500)
  }

  function handleToggleActive(id: string) {
    const updated = catalog.map((c) => c.id === id ? { ...c, active: !c.active } : c)
    handleSaveCatalog(updated)
  }

  function handleDeleteCatalogItem(id: string) {
    const updated = catalog.filter((c) => c.id !== id)
    handleSaveCatalog(updated)
  }

  function handleUpdateItem(item: CatalogItem) {
    const updated = catalog.map((c) => c.id === item.id ? item : c)
    handleSaveCatalog(updated)
    setEditingItem(null)
  }

  function handleAddItem() {
    if (!newItem.label.trim() || newItem.basePrice <= 0) return
    const item: CatalogItem = {
      ...newItem,
      id: `custom_${Date.now()}`,
    }
    const updated = [...catalog, item]
    handleSaveCatalog(updated)
    setNewItem({ ...newItemTemplate })
    setShowAddForm(false)
  }

  function handleResetCatalog() {
    resetCatalog()
    setCatalog(DEFAULT_CATALOG)
    setCatalogSaved(true)
    setTimeout(() => setCatalogSaved(false), 2500)
  }

  function handleExport() {
    const csv = exportToCSV(filtered)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `bookings-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  function formatRupiah(n: number) {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n)
  }

  const stats = {
    total: bookings.length,
    pending: bookings.filter((b) => b.status === 'Pending').length,
    confirmed: bookings.filter((b) => b.status === 'Confirmed').length,
    completed: bookings.filter((b) => b.status === 'Completed').length,
    revenue: bookings.filter((b) => b.status === 'Completed').reduce((sum, b) => sum + b.harga, 0),
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-800 to-purple-700 flex items-center justify-center px-4 font-sans">
        <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
              <ShieldCheck size={30} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">Joki Tugas Kilat</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
                autoComplete="username"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 focus:border-purple-400"
                autoComplete="current-password"
              />
            </div>
            {loginError && (
              <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-3 py-2 text-xs text-red-600">
                <AlertCircle size={14} /> {loginError}
              </div>
            )}
            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-purple-200"
            >
              <LogIn size={16} />
              Masuk
            </button>
          </form>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-white font-sans">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 py-6 md:py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-gray-900">Admin Dashboard</h1>
            <p className="text-sm text-gray-500 mt-0.5">Kelola semua booking pelanggan</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 bg-white text-gray-600 text-sm font-medium hover:bg-gray-50 transition-all"
            >
              <RefreshCcw size={14} />
              Refresh
            </button>
            <button
              onClick={handleExport}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-500 hover:bg-green-400 text-white text-sm font-medium transition-all shadow-sm"
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              onClick={() => setLoggedIn(false)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 text-red-500 text-sm font-medium hover:bg-red-50 transition-all"
            >
              <LogOut size={14} />
              Keluar
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
          {[
            { label: 'Total Booking', val: stats.total, icon: BarChart3, color: 'text-purple-600 bg-purple-100' },
            { label: 'Menunggu', val: stats.pending, icon: Clock, color: 'text-amber-600 bg-amber-100' },
            { label: 'Dikonfirmasi', val: stats.confirmed, icon: CheckCircle, color: 'text-blue-600 bg-blue-100' },
            { label: 'Selesai', val: stats.completed, icon: Trophy, color: 'text-green-600 bg-green-100' },
            { label: 'Total Revenue', val: formatRupiah(stats.revenue), icon: DollarSign, color: 'text-emerald-600 bg-emerald-100', wide: true },
          ].map((s) => (
            <div key={s.label} className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-4 ${(s as any).wide ? 'lg:col-span-1' : ''}`}>
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2 ${s.color}`}>
                <s.icon size={18} />
              </div>
              <p className="text-xl font-bold text-gray-800">{s.val}</p>
              <p className="text-xs text-gray-400 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Tab Switcher */}
        <div className="flex gap-2 mb-5">
          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'bookings'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-200'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-purple-50'
            }`}
          >
            <BarChart3 size={15} />
            Manajemen Booking
          </button>
          <button
            onClick={() => setActiveTab('catalog')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'catalog'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-200'
                : 'bg-white border border-gray-200 text-gray-600 hover:bg-purple-50'
            }`}
          >
            <Tag size={15} />
            Katalog Harga
          </button>
        </div>

        {/* ═══════════ KATALOG HARGA TAB ═══════════ */}
        {activeTab === 'catalog' && (
          <div className="space-y-4">
            {/* Header */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h2 className="font-bold text-gray-900 text-lg">Katalog Layanan & Harga</h2>
                  <p className="text-sm text-gray-500 mt-0.5">Ubah harga, tambah jenis tugas baru, atau nonaktifkan layanan</p>
                </div>
                <div className="flex items-center gap-2">
                  {catalogSaved && (
                    <span className="flex items-center gap-1.5 text-xs text-green-600 bg-green-50 border border-green-200 rounded-lg px-3 py-1.5 font-medium">
                      <CheckCircle size={13} /> Tersimpan!
                    </span>
                  )}
                  <button
                    onClick={handleResetCatalog}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50 transition-all"
                  >
                    <RotateCcw size={14} />
                    Reset ke Default
                  </button>
                  <button
                    onClick={() => { setShowAddForm(true); setEditingItem(null) }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-sm font-semibold shadow-md shadow-purple-200 hover:from-purple-500 hover:to-indigo-500 transition-all"
                  >
                    <Plus size={14} />
                    Tambah Layanan
                  </button>
                </div>
              </div>
            </div>

            {/* Add New Item Form */}
            {showAddForm && (
              <div className="bg-gradient-to-br from-purple-50 to-indigo-50 rounded-2xl border-2 border-purple-200 p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-xl bg-purple-600 flex items-center justify-center">
                    <Plus size={16} className="text-white" />
                  </div>
                  <h3 className="font-bold text-gray-900">Tambah Layanan Baru</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Nama Layanan *</label>
                    <input
                      type="text"
                      value={newItem.label}
                      onChange={(e) => setNewItem({ ...newItem, label: e.target.value })}
                      placeholder="Contoh: Laporan PKL"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Deskripsi</label>
                    <input
                      type="text"
                      value={newItem.desc}
                      onChange={(e) => setNewItem({ ...newItem, desc: e.target.value })}
                      placeholder="Contoh: Laporan praktek kerja lapangan"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Harga Dasar (Rp) *</label>
                    <input
                      type="number"
                      value={newItem.basePrice}
                      onChange={(e) => setNewItem({ ...newItem, basePrice: Number(e.target.value) })}
                      min={0}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Satuan</label>
                    <input
                      type="text"
                      value={newItem.unit}
                      onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                      placeholder="halaman / slide / proyek"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                    />
                  </div>
                  <div className="flex items-center gap-3 pt-5">
                    <button
                      type="button"
                      onClick={() => setNewItem({ ...newItem, fixed: !newItem.fixed })}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                        newItem.fixed
                          ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                          : 'border-gray-200 bg-white text-gray-600'
                      }`}
                    >
                      {newItem.fixed ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                      {newItem.fixed ? 'Per Proyek (Fixed)' : 'Per Halaman/Unit'}
                    </button>
                  </div>
                </div>
                {newItem.label && newItem.basePrice > 0 && (
                  <div className="mb-4 bg-white rounded-xl border border-purple-100 px-4 py-3 text-sm text-gray-600">
                    Preview: <span className="font-bold text-purple-700">{newItem.label}</span> —{' '}
                    {newItem.fixed
                      ? `Rp ${newItem.basePrice.toLocaleString('id-ID')} / proyek`
                      : `Rp ${newItem.basePrice.toLocaleString('id-ID')} / ${newItem.unit || 'halaman'}`
                    }
                    {!newItem.fixed && (
                      <span className="text-gray-400"> (contoh 20 {newItem.unit}: Rp {(newItem.basePrice * 20).toLocaleString('id-ID')})</span>
                    )}
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={() => { setShowAddForm(false); setNewItem({ ...newItemTemplate }) }}
                    className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-all"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleAddItem}
                    disabled={!newItem.label.trim() || newItem.basePrice <= 0}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white text-sm font-semibold transition-all"
                  >
                    <Plus size={14} />
                    Tambahkan
                  </button>
                </div>
              </div>
            )}

            {/* Catalog Items Table */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-50">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-gray-700">{catalog.length} layanan terdaftar</p>
                  <p className="text-xs text-gray-400">{catalog.filter((c) => c.active).length} aktif</p>
                </div>
              </div>

              <div className="divide-y divide-gray-50">
                {catalog.map((item) => (
                  <div key={item.id} className={`px-5 py-4 transition-all ${!item.active ? 'opacity-50 bg-gray-50/50' : ''}`}>
                    {editingItem?.id === item.id ? (
                      /* ── Inline Edit Row ── */
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Nama Layanan</label>
                            <input
                              type="text"
                              value={editingItem.label}
                              onChange={(e) => setEditingItem({ ...editingItem, label: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-purple-300 text-sm outline-none focus:ring-2 focus:ring-purple-200 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Deskripsi</label>
                            <input
                              type="text"
                              value={editingItem.desc}
                              onChange={(e) => setEditingItem({ ...editingItem, desc: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-purple-300 text-sm outline-none focus:ring-2 focus:ring-purple-200 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Harga (Rp)</label>
                            <input
                              type="number"
                              value={editingItem.basePrice}
                              onChange={(e) => setEditingItem({ ...editingItem, basePrice: Number(e.target.value) })}
                              min={0}
                              className="w-full px-3 py-2 rounded-xl border border-purple-300 text-sm outline-none focus:ring-2 focus:ring-purple-200 bg-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-gray-500 mb-1">Satuan</label>
                            <input
                              type="text"
                              value={editingItem.unit}
                              onChange={(e) => setEditingItem({ ...editingItem, unit: e.target.value })}
                              className="w-full px-3 py-2 rounded-xl border border-purple-300 text-sm outline-none focus:ring-2 focus:ring-purple-200 bg-white"
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setEditingItem({ ...editingItem, fixed: !editingItem.fixed })}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                              editingItem.fixed
                                ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                                : 'border-gray-200 bg-white text-gray-600'
                            }`}
                          >
                            {editingItem.fixed ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                            {editingItem.fixed ? 'Per Proyek' : 'Per Halaman/Unit'}
                          </button>
                          <div className="ml-auto flex gap-2">
                            <button
                              onClick={() => setEditingItem(null)}
                              className="px-4 py-1.5 rounded-lg border border-gray-200 text-gray-600 text-xs font-semibold hover:bg-gray-50"
                            >
                              Batal
                            </button>
                            <button
                              onClick={() => handleUpdateItem(editingItem)}
                              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-all"
                            >
                              <Save size={12} /> Simpan
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* ── Display Row ── */
                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center shrink-0">
                          <BookOpen size={16} className="text-purple-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-gray-900 text-sm">{item.label}</p>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${item.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                              {item.active ? 'Aktif' : 'Nonaktif'}
                            </span>
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-600">
                              {item.fixed ? 'Per Proyek' : `Per ${item.unit}`}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-0.5">{item.desc}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-bold text-purple-700 text-sm">
                            Rp {item.basePrice.toLocaleString('id-ID')}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {item.fixed ? '/ proyek' : `/ ${item.unit}`}
                            {!item.fixed && (
                              <span className="text-green-600 font-medium"> · 20 {item.unit} = Rp {(item.basePrice * 20).toLocaleString('id-ID')}</span>
                            )}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleToggleActive(item.id)}
                            className={`p-2 rounded-xl border text-xs font-medium transition-all ${
                              item.active
                                ? 'border-green-200 bg-green-50 text-green-600 hover:bg-green-100'
                                : 'border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100'
                            }`}
                            title={item.active ? 'Nonaktifkan' : 'Aktifkan'}
                          >
                            {item.active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                          </button>
                          <button
                            onClick={() => { setEditingItem({ ...item }); setShowAddForm(false) }}
                            className="p-2 rounded-xl border border-gray-200 hover:bg-purple-50 text-gray-500 hover:text-purple-600 transition-all"
                            title="Edit"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            onClick={() => handleDeleteCatalogItem(item.id)}
                            className="p-2 rounded-xl border border-gray-200 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
                            title="Hapus"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Urgency Multiplier Info Card */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h3 className="font-bold text-gray-900 mb-1">Multiplier Urgensi</h3>
              <p className="text-xs text-gray-400 mb-4">Harga dikalikan otomatis berdasarkan tingkat urgensi yang dipilih client</p>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { label: 'Normal', mult: '×1.0', desc: 'Lebih dari 3 hari', color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
                  { label: 'Urgent', mult: '×1.4', desc: '1 – 3 hari',        color: 'bg-orange-50 border-orange-200 text-orange-700' },
                  { label: 'Express', mult: '×1.8', desc: '< 24 jam',          color: 'bg-red-50 border-red-200 text-red-700' },
                ].map((u) => (
                  <div key={u.label} className={`rounded-xl border px-4 py-3 text-center ${u.color}`}>
                    <p className="text-xl font-extrabold">{u.mult}</p>
                    <p className="text-sm font-semibold mt-0.5">{u.label}</p>
                    <p className="text-[11px] opacity-70 mt-0.5">{u.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ═══════════ BOOKING TAB CONTENT ═══════════ */}
        {activeTab === 'bookings' && (
          <div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-4">
          <div className="flex flex-col sm:flex-row gap-3 flex-wrap">
            {/* Search */}
            <div className="relative flex-1 min-w-48">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Cari nama, nomor, WA, jenis tugas..."
                className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300"
              />
            </div>
            {/* Status */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as FilterStatus)}
                className="pl-4 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 bg-white appearance-none"
              >
                {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
            {/* Sort */}
            <div className="relative">
              <select
                value={sortKey}
                onChange={(e) => setSortKey(e.target.value as SortKey)}
                className="pl-4 pr-8 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300 bg-white appearance-none"
              >
                <option value="createdAt">Terbaru</option>
                <option value="deadline">Deadline</option>
                <option value="harga">Harga</option>
                <option value="status">Status</option>
              </select>
              <ChevronDown size={13} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
            {/* Date range */}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300"
              title="Dari tanggal"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-purple-300"
              title="Sampai tanggal"
            />
          </div>
          <p className="text-xs text-gray-400 mt-2">{filtered.length} dari {bookings.length} booking</p>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 text-center">
            <BarChart3 size={36} className="mx-auto text-gray-200 mb-3" />
            <p className="text-gray-400 font-medium">Belum ada booking</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            {/* Desktop table */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['Nomor', 'Pelanggan', 'Tugas', 'Deadline', 'Urgensi', 'Harga', 'Status', 'Aksi'].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((b) => {
                    const deadline = new Date(b.deadline)
                    const isOverdue = deadline < new Date() && b.status !== 'Completed'
                    return (
                      <tr key={b.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-bold text-purple-700 text-xs whitespace-nowrap">{b.id}</p>
                          <p className="text-xs text-gray-400">{new Date(b.createdAt).toLocaleDateString('id-ID')}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-gray-800">{b.nama}</p>
                          <p className="text-xs text-gray-400">{b.whatsapp}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full text-xs font-medium">{b.jenistugas}</span>
                        </td>
                        <td className="px-4 py-3">
                          <p className={`text-xs font-medium whitespace-nowrap ${isOverdue ? 'text-red-500' : 'text-gray-700'}`}>
                            {deadline.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </p>
                          <p className={`text-xs ${isOverdue ? 'text-red-400' : 'text-gray-400'}`}>
                            {deadline.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-semibold ${b.urgensi === 'Express' ? 'text-red-600' : b.urgensi === 'Urgent' ? 'text-orange-500' : 'text-green-600'}`}>
                            {b.urgensi}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-xs font-bold text-green-600 whitespace-nowrap">{formatRupiah(b.harga)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 flex-wrap">
                            <button onClick={() => setDetailBooking(b)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500" title="Detail">
                              <Eye size={14} />
                            </button>
                            {b.status === 'Pending' && (
                              <>
                                <button onClick={() => doConfirm(b)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-500" title="Konfirmasi">
                                  <CheckCircle size={14} />
                                </button>
                                <button onClick={() => setCancelTarget(b)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500" title="Tolak">
                                  <XCircle size={14} />
                                </button>
                              </>
                            )}
                            {b.status === 'Confirmed' && (
                              <button onClick={() => setCompleteTarget(b)} className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="Tandai Selesai & Kirim Notif WA">
                                <Trophy size={14} />
                              </button>
                            )}
                            <a href={getWaLink(b.whatsapp, b.status === 'Confirmed' ? buildConfirmationMessage(b) : buildBookingMessage(b))} target="_blank" rel="noopener noreferrer" className="p-1.5 rounded-lg hover:bg-green-50 text-green-600" title="WA Customer">
                              <MessageCircle size={14} />
                            </a>
                            <button onClick={() => setDeleteTarget(b)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400" title="Hapus">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-gray-100">
              {filtered.map((b) => (
                <div key={b.id} className="p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-purple-700 text-sm">{b.id}</p>
                      <p className="font-semibold text-gray-800">{b.nama}</p>
                      <p className="text-xs text-gray-400">{b.whatsapp}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-gray-600">
                    <span className="bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">{b.jenistugas}</span>
                    <span className="bg-gray-100 px-2 py-0.5 rounded-full">{new Date(b.deadline).toLocaleDateString('id-ID')}</span>
                    <span className="font-bold text-green-600">{formatRupiah(b.harga)}</span>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button onClick={() => setDetailBooking(b)} className="flex items-center gap-1 text-xs bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg font-medium">
                      <Eye size={12} /> Detail
                    </button>
                    {b.status === 'Pending' && (
                      <>
                        <button onClick={() => doConfirm(b)} className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg font-medium">
                          <CheckCircle size={12} /> Konfirmasi
                        </button>
                        <button onClick={() => setCancelTarget(b)} className="flex items-center gap-1 text-xs bg-red-100 text-red-700 px-3 py-1.5 rounded-lg font-medium">
                          <XCircle size={12} /> Tolak
                        </button>
                      </>
                    )}
                    {b.status === 'Confirmed' && (
                      <button onClick={() => setCompleteTarget(b)} className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg font-medium">
                        <Trophy size={12} /> Selesai
                      </button>
                    )}
                    <a href={getWaLink(b.whatsapp, buildConfirmationMessage(b))} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-xs bg-green-100 text-green-700 px-3 py-1.5 rounded-lg font-medium">
                      <MessageCircle size={12} /> WA
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {detailBooking && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between rounded-t-3xl">
              <div>
                <p className="font-bold text-purple-700">{detailBooking.id}</p>
                <StatusBadge status={detailBooking.status} />
              </div>
              <button onClick={() => setDetailBooking(null)} className="p-2 rounded-xl hover:bg-gray-100">
                <X size={18} className="text-gray-500" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              {[
                { k: 'Nama', v: detailBooking.nama },
                { k: 'WhatsApp', v: detailBooking.whatsapp },
                { k: 'Jenis Tugas', v: detailBooking.jenistugas },
                { k: 'Urgensi', v: detailBooking.urgensi },
                { k: 'Harga', v: formatRupiah(detailBooking.harga) },
                { k: 'Deadline', v: new Date(detailBooking.deadline).toLocaleString('id-ID', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) },
                { k: 'Dibuat', v: new Date(detailBooking.createdAt).toLocaleString('id-ID') },
              ].map(({ k, v }) => (
                <div key={k} className="flex justify-between gap-2">
                  <span className="text-gray-400 shrink-0">{k}</span>
                  <span className="font-medium text-gray-800 text-right">{v}</span>
                </div>
              ))}
              <div className="border-t border-gray-100 pt-3">
                <p className="text-gray-400 mb-1">Detail Tugas</p>
                <p className="text-gray-700 bg-gray-50 rounded-xl px-3 py-2.5 text-xs leading-relaxed">{detailBooking.detail}</p>
              </div>
              {detailBooking.catatan && (
                <div>
                  <p className="text-gray-400 mb-1">Catatan</p>
                  <p className="text-gray-700 bg-gray-50 rounded-xl px-3 py-2.5 text-xs">{detailBooking.catatan}</p>
                </div>
              )}
              {detailBooking.alasanBatal && (
                <div className="bg-red-50 border border-red-100 rounded-xl px-3 py-2.5">
                  <p className="text-xs font-medium text-red-600">Alasan Pembatalan: {detailBooking.alasanBatal}</p>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                {detailBooking.status === 'Pending' && (
                  <>
                    <button onClick={() => { doConfirm(detailBooking); setDetailBooking(null) }} className="flex-1 flex items-center justify-center gap-1.5 bg-green-500 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-400 transition-all">
                      <CheckCircle size={14} /> Konfirmasi
                    </button>
                    <button onClick={() => { setDetailBooking(null); setCancelTarget(detailBooking) }} className="flex-1 flex items-center justify-center gap-1.5 bg-red-100 text-red-600 py-2.5 rounded-xl text-sm font-semibold hover:bg-red-200 transition-all">
                      <XCircle size={14} /> Tolak
                    </button>
                  </>
                )}
                {detailBooking.status === 'Confirmed' && (
                  <button onClick={() => { setCompleteTarget(detailBooking); doComplete(); setDetailBooking(null) }} className="flex-1 flex items-center justify-center gap-1.5 bg-green-500 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-green-400 transition-all">
                    <Trophy size={14} /> Tandai Selesai
                  </button>
                )}
                <a
                  href={getWaLink(detailBooking.whatsapp, detailBooking.status === 'Confirmed' ? buildConfirmationMessage(detailBooking) : buildBookingMessage(detailBooking))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 bg-green-100 text-green-700 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-200 transition-all"
                >
                  <MessageCircle size={14} /> WA
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-bold text-gray-900">Tolak Booking</h3>
              <button onClick={() => setCancelTarget(null)} className="p-2 rounded-xl hover:bg-gray-100">
                <X size={18} className="text-gray-500" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-gray-600 mb-4">
                Anda akan menolak booking <span className="font-bold text-purple-700">{cancelTarget.id}</span> dari <span className="font-bold">{cancelTarget.nama}</span>.
              </p>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Alasan Penolakan (opsional)</label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Contoh: Deadline terlalu mepet, kapasitas penuh, dll."
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm outline-none focus:ring-2 focus:ring-red-200 resize-none"
                />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setCancelTarget(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50">
                  Batal
                </button>
                <button
                  onClick={() => {
                    doCancel()
                    const msg = buildCancellationMessage({ ...cancelTarget, alasanBatal: cancelReason })
                    window.open(getWaLink(cancelTarget.whatsapp, msg), '_blank')
                  }}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-red-500 hover:bg-red-400 text-white py-2.5 rounded-xl text-sm font-semibold transition-all"
                >
                  <XCircle size={14} /> Tolak & Notif WA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Complete Confirmation Modal */}
      {completeTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm">
            <div className="p-6 text-center">
              <div className="w-14 h-14 mx-auto mb-4 bg-green-100 rounded-2xl flex items-center justify-center">
                <Trophy size={26} className="text-green-500" />
              </div>
              <h3 className="font-bold text-gray-900 text-lg mb-1">Tandai Selesai?</h3>
              <p className="text-sm text-gray-500 mb-1">
                Booking <span className="font-bold text-purple-700">{completeTarget.id}</span>
              </p>
              <p className="text-sm text-gray-500 mb-5">
                atas nama <span className="font-bold text-gray-800">{completeTarget.nama}</span> akan ditandai selesai dan notifikasi otomatis dikirim ke WhatsApp client.
              </p>
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2.5 mb-5 text-left">
                <p className="text-xs text-green-700 font-medium">Pesan selesai akan otomatis terbuka di WhatsApp untuk dikirim ke nomor client.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setCompleteTarget(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-all"
                >
                  Batal
                </button>
                <button
                  onClick={() => {
                    const msg = buildCompletionMessage(completeTarget)
                    doComplete()
                    window.open(getWaLink(completeTarget.whatsapp, msg), '_blank')
                  }}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-500 hover:bg-green-400 text-white py-3 rounded-xl text-sm font-semibold transition-all shadow-md shadow-green-200"
                >
                  <Trophy size={14} />
                  Selesai & Kirim WA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm">
            <div className="p-6 text-center">
              <div className="w-14 h-14 mx-auto mb-4 bg-red-100 rounded-2xl flex items-center justify-center">
                <Trash2 size={26} className="text-red-500" />
              </div>
              <h3 className="font-bold text-gray-900 text-lg mb-1">Hapus Booking?</h3>
              <p className="text-sm text-gray-500 mb-1">
                Booking <span className="font-bold text-purple-700">{deleteTarget.id}</span>
              </p>
              <p className="text-sm text-gray-500 mb-5">
                atas nama <span className="font-bold text-gray-800">{deleteTarget.nama}</span> akan dihapus permanen dan tidak dapat dikembalikan.
              </p>
              <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5 mb-5 text-left">
                <p className="text-xs text-amber-700 font-medium">Perhatian: Aksi ini untuk menghapus duplikat atau booking yang salah input. Data yang dihapus tidak bisa dipulihkan.</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-all"
                >
                  Batalkan
                </button>
                <button
                  onClick={doDelete}
                  className="flex-1 flex items-center justify-center gap-2 bg-red-500 hover:bg-red-400 text-white py-3 rounded-xl text-sm font-semibold transition-all shadow-md shadow-red-200"
                >
                  <Trash2 size={14} />
                  Ya, Hapus
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
