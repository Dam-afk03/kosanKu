'use client';

import React, { useState } from 'react';
import {
  tambahKamar,
  isiPenghuniKamar,
  editKamar,
  kosongkanKamar,
  hapusKamar,
  tandaiLunas,
  resetTagihanBulanBaru,
  tambahPengeluaran,
  updatePengaturan,
} from './action';

type Kamar = {
  id: number;
  nomorKamar: string;
  hargaSewa: number;
  namaPenghuni: string | null;
  noWaPenghuni: string | null;
  tanggalJatuhTempo: string | null;
  statusBayar: string;
};

type Transaksi = {
  id: number;
  jenis: string;
  keterangan: string;
  nominal: number;
  tanggal: Date;
};

type User = {
  id: number;
  nama: string;
  namaKos: string;
  noRekening: string;
  templateWa: string;
};

export default function KosanClient({
  user,
  kamars,
  transaksis,
}: {
  user: User;
  kamars: Kamar[];
  transaksis: Transaksi[];
}) {
  const [activeTab, setActiveTab] = useState<'kamar' | 'keuangan' | 'pengaturan'>('kamar');
  const [filterStatus, setFilterStatus] = useState<'SEMUA' | 'BELUM' | 'LUNAS' | 'KOSONG'>('SEMUA');
  const [showModalTambah, setShowModalTambah] = useState(false);
  const [isiPenghuniTarget, setIsiPenghuniTarget] = useState<Kamar | null>(null);
  const [editTarget, setEditTarget] = useState<Kamar | null>(null);
  const [kwitansiKamar, setKwitansiKamar] = useState<Kamar | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Perhitungan Statistik
  const totalPemasukanKamar = kamars
    .filter((k) => k.statusBayar === 'LUNAS')
    .reduce((acc, k) => acc + k.hargaSewa, 0);

  const belumBayarList = kamars.filter((k) => k.statusBayar === 'BELUM');
  const totalTunggakan = belumBayarList.reduce((acc, k) => acc + k.hargaSewa, 0);
  const jumlahKosong = kamars.filter((k) => k.statusBayar === 'KOSONG').length;

  const pengeluaranList = transaksis.filter((t) => t.jenis === 'PENGELUARAN');
  const totalPengeluaran = pengeluaranList.reduce((acc, t) => acc + t.nominal, 0);
  const keuntunganBersih = totalPemasukanKamar - totalPengeluaran;

  const filteredKamars = kamars.filter((k) => {
    if (filterStatus === 'SEMUA') return true;
    return k.statusBayar === filterStatus;
  });

  const formatPesanWa = (kamar: Kamar) => {
    const teks = user.templateWa
      .replace('{nama}', kamar.namaPenghuni || 'Kak')
      .replace('{kamar}', `Kamar ${kamar.nomorKamar}`)
      .replace('{nominal}', `Rp ${kamar.hargaSewa.toLocaleString('id-ID')}`)
      .replace('{jatuh_tempo}', kamar.tanggalJatuhTempo || 'bulan ini')
      .replace('{rekening}', user.noRekening);
    return encodeURIComponent(teks);
  };

  const handleTandaiLunas = async (kamar: Kamar) => {
    await tandaiLunas(kamar.id);
    setKwitansiKamar({ ...kamar, statusBayar: 'LUNAS' });
    showToast(`Kamar ${kamar.nomorKamar} (${kamar.namaPenghuni}) ditandai LUNAS!`);
  };

  return (
    <div className="min-h-screen bg-slate-200 flex justify-center font-sans">
      <div className="w-full max-w-md bg-slate-50 min-h-screen shadow-2xl relative pb-24 flex flex-col">
        {/* Toast Notification */}
        {toastMsg && (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-full shadow-lg flex items-center gap-2">
            <span className="text-emerald-400">✓</span> {toastMsg}
          </div>
        )}

        {/* HEADER HIJAU + KARTU PEMASUKAN MELAYANG */}
        <div className="relative">
          <header className="bg-emerald-600 text-white px-5 pt-6 pb-16 rounded-b-3xl">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-emerald-100">
                  Aplikasi Pengelola Kos
                </p>
                <h1 className="text-2xl font-extrabold mt-0.5">{user.namaKos}</h1>
              </div>
              <button
                onClick={() => setActiveTab('pengaturan')}
                className="bg-white/20 hover:bg-white/30 p-2.5 rounded-full transition"
                title="Pengaturan"
              >
                ⚙️
              </button>
            </div>
          </header>

          {/* Kartu Putih Pemasukan Sewa Bulan Ini */}
          <div className="px-4 -mt-12">
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex justify-between items-center">
              <div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">
                  Pemasukan Sewa Bulan Ini
                </p>
                <p className="text-2xl font-extrabold text-emerald-600 mt-1">
                  Rp {totalPemasukanKamar.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="w-11 h-11 bg-emerald-50 rounded-xl flex items-center justify-center text-xl">
                💳
              </div>
            </div>
          </div>
        </div>

        {/* ================= TAB 1: KAMAR & TAGIHAN ================= */}
        {activeTab === 'kamar' && (
          <main className="p-4 flex-1 space-y-4">
            {/* 2 Kartu Status (Belum Bayar & Kamar Kosong) */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium">Belum Bayar</span>
                  <span className="bg-rose-100 text-rose-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {belumBayarList.length} Kamar
                  </span>
                </div>
                <p className="text-base font-extrabold text-slate-800 mt-2">
                  Rp {totalTunggakan.toLocaleString('id-ID')}
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-2xl border border-slate-200/70 shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500 font-medium">Kamar Kosong</span>
                  <span className="text-slate-400 text-sm">🚪</span>
                </div>
                <p className="text-base font-extrabold text-slate-800 mt-2">
                  {jumlahKosong} Kamar
                </p>
              </div>
            </div>

            {/* Header Daftar Kamar + Tombol Tambah */}
            <div className="flex justify-between items-center pt-1">
              <h2 className="font-extrabold text-slate-800 text-base">Daftar Kamar</h2>
              <button
                onClick={() => setShowModalTambah(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition"
              >
                + Tambah Kamar
              </button>
            </div>

            {/* Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {(['SEMUA', 'BELUM', 'LUNAS', 'KOSONG'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition ${
                    filterStatus === status
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  {status === 'SEMUA'
                    ? 'Semua'
                    : status === 'BELUM'
                    ? 'Belum Bayar'
                    : status === 'LUNAS'
                    ? 'Lunas'
                    : 'Kosong'}
                </button>
              ))}
            </div>

            {/* Kartu Kamar */}
            <div className="space-y-3">
              {filteredKamars.map((kamar) => (
                <div
                  key={kamar.id}
                  className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-extrabold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md uppercase">
                          Kamar {kamar.nomorKamar}
                        </span>
                        {kamar.statusBayar !== 'KOSONG' && (
                          <span className="text-xs text-slate-400">
                            🕒 Tempo: {kamar.tanggalJatuhTempo || '-'}
                          </span>
                        )}
                      </div>
                      <h3
                        className={`text-base mt-2 ${
                          kamar.namaPenghuni
                            ? 'font-extrabold text-slate-800'
                            : 'italic text-slate-400 font-medium'
                        }`}
                      >
                        {kamar.namaPenghuni || 'Belum ada penghuni'}
                      </h3>
                      <p className="text-sm font-extrabold text-slate-700 mt-0.5">
                        Rp {kamar.hargaSewa.toLocaleString('id-ID')}{' '}
                        <span className="text-xs font-normal text-slate-400">/ bulan</span>
                      </p>
                    </div>

                    {/* Badge Status + Tombol Edit (Satu-satunya di pojok kanan atas kartu) */}
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          kamar.statusBayar === 'LUNAS'
                            ? 'bg-emerald-100 text-emerald-700'
                            : kamar.statusBayar === 'BELUM'
                            ? 'bg-rose-100 text-rose-600'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {kamar.statusBayar === 'LUNAS'
                          ? 'Lunas'
                          : kamar.statusBayar === 'BELUM'
                          ? 'Belum Bayar'
                          : 'Kosong'}
                      </span>

                      <button
                        onClick={() => setEditTarget(kamar)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-1.5 rounded-lg text-xs transition"
                        title="Edit / Hapus Kamar"
                      >
                        ✏️
                      </button>
                    </div>
                  </div>

                  {/* Aksi: Belum Bayar */}
                  {kamar.statusBayar === 'BELUM' && (
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <a
                        href={`https://wa.me/${kamar.noWaPenghuni}?text=${formatPesanWa(kamar)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl transition"
                      >
                        <span>💬</span> Kirim Tagihan WA
                      </a>
                      <button
                        onClick={() => handleTandaiLunas(kamar)}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold py-2.5 rounded-xl transition"
                      >
                        ✓ Tandai Lunas
                      </button>
                    </div>
                  )}

                  {/* Aksi: Lunas */}
                  {kamar.statusBayar === 'LUNAS' && (
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => setKwitansiKamar(kamar)}
                        className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-2.5 rounded-xl transition"
                      >
                        🧾 Lihat / Kirim Kwitansi WA
                      </button>
                      <button
                        onClick={async () => {
                          await resetTagihanBulanBaru(kamar.id);
                          showToast(`Tagihan bulan baru diaktifkan untuk Kamar ${kamar.nomorKamar}`);
                        }}
                        className="bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition"
                      >
                        Reset
                      </button>
                    </div>
                  )}

                  {/* Aksi: Kosong -> Tombol + Isi Penghuni Baru */}
                  {kamar.statusBayar === 'KOSONG' && (
                    <div className="pt-1">
                      <button
                        onClick={() => setIsiPenghuniTarget(kamar)}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold py-2.5 rounded-xl transition"
                      >
                        👤+ Isi Penghuni Baru
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </main>
        )}

        {/* ================= TAB 2: KEUANGAN ================= */}
        {activeTab === 'keuangan' && (
          <main className="p-4 flex-1 space-y-4">
            <h2 className="font-extrabold text-slate-800 text-base">Rekap Keuangan Kos</h2>

            {/* Kartu Gelap Keuntungan Bersih Bulan Ini */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Keuntungan Bersih Bulan Ini
                </p>
                <p className="text-3xl font-extrabold text-emerald-400 mt-1">
                  Rp {keuntunganBersih.toLocaleString('id-ID')}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs">
                <div>
                  <span className="text-slate-400 block">Uang Sewa Masuk</span>
                  <span className="font-bold text-white text-sm mt-0.5 block">
                    Rp {totalPemasukanKamar.toLocaleString('id-ID')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Total Pengeluaran</span>
                  <span className="font-bold text-rose-400 text-sm mt-0.5 block">
                    Rp {totalPengeluaran.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            </div>

            {/* Form Catat Pengeluaran Kos */}
            <form
              action={async (fd) => {
                await tambahPengeluaran(fd);
                showToast('Pengeluaran berhasil dicatat!');
              }}
              className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5"
            >
              <h3 className="text-xs font-extrabold text-slate-800">🧾 Catat Pengeluaran Kos</h3>
              <input
                name="keterangan"
                placeholder="Contoh: Token Listrik Umum / WiFi / Sampah"
                required
                className="w-full border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
              />
              <div className="flex gap-2">
                <input
                  name="nominal"
                  type="number"
                  placeholder="Nominal (Rp)"
                  required
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
                />
                <button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5 rounded-xl shrink-0"
                >
                  Simpan
                </button>
              </div>
            </form>

            {/* Daftar Pengeluaran Bulan Ini */}
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold text-slate-800">Daftar Pengeluaran Bulan Ini</h3>
              {pengeluaranList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6 bg-white rounded-2xl border border-slate-200">
                  Belum ada catatan pengeluaran.
                </p>
              ) : (
                pengeluaranList.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200/80 rounded-2xl p-3.5 flex justify-between items-center"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800">{item.keterangan}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(item.tanggal).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-rose-600">
                      - Rp {item.nominal.toLocaleString('id-ID')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </main>
        )}

        {/* ================= TAB 3: PENGATURAN ================= */}
        {activeTab === 'pengaturan' && (
          <main className="p-4 flex-1 space-y-4">
            <h2 className="font-extrabold text-slate-800 text-base">Pengaturan Kos & Tagihan</h2>
            <form
              action={async (fd) => {
                await updatePengaturan(fd);
                showToast('Pengaturan berhasil disimpan!');
              }}
              className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3.5"
            >
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Nama Kosan
                </label>
                <input
                  name="namaKos"
                  defaultValue={user.namaKos}
                  required
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm text-slate-800"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Rekening / E-Wallet Pembayaran
                </label>
                <input
                  name="noRekening"
                  defaultValue={user.noRekening}
                  required
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-sm text-slate-800"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Akan otomatis muncul di dalam pesan tagihan WhatsApp.
                </p>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase text-slate-500 block mb-1">
                  Template Pesan Tagihan WA
                </label>
                <textarea
                  name="templateWa"
                  rows={5}
                  defaultValue={user.templateWa}
                  required
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 leading-relaxed"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Kata kunci otomatis: {'{nama}'}, {'{kamar}'}, {'{nominal}'}, {'{jatuh_tempo}'},{' '}
                  {'{rekening}'}
                </p>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-3 rounded-xl"
              >
                Simpan Pengaturan
              </button>
            </form>
          </main>
        )}

        {/* ================= BOTTOM NAVIGATION BAR ================= */}
        <nav className="fixed bottom-0 w-full max-w-md bg-white border-t border-slate-200 grid grid-cols-3 py-2.5 px-2 z-30">
          <button
            onClick={() => setActiveTab('kamar')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-bold ${
              activeTab === 'kamar' ? 'text-emerald-600' : 'text-slate-400'
            }`}
          >
            <span className="text-lg">🏠</span>
            <span>Kamar & Tagihan</span>
          </button>
          <button
            onClick={() => setActiveTab('keuangan')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-bold ${
              activeTab === 'keuangan' ? 'text-emerald-600' : 'text-slate-400'
            }`}
          >
            <span className="text-lg">📊</span>
            <span>Keuangan</span>
          </button>
          <button
            onClick={() => setActiveTab('pengaturan')}
            className={`flex flex-col items-center gap-0.5 text-[11px] font-bold ${
              activeTab === 'pengaturan' ? 'text-emerald-600' : 'text-slate-400'
            }`}
          >
            <span className="text-lg">⚙️</span>
            <span>Pengaturan</span>
          </button>
        </nav>

        {/* ================= MODAL TAMBAH KAMAR BARU ================= */}
        {showModalTambah && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-5 space-y-3 shadow-xl">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-slate-800">Tambah Kamar Baru</h3>
                <button
                  onClick={() => setShowModalTambah(false)}
                  className="text-slate-400 text-lg font-bold"
                >
                  ✕
                </button>
              </div>
              <form
                action={async (fd) => {
                  await tambahKamar(fd);
                  setShowModalTambah(false);
                  showToast('Kamar baru ditambahkan!');
                }}
                className="space-y-2.5 text-xs"
              >
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Nomor / Nama Kamar</label>
                  <input
                    name="nomorKamar"
                    placeholder="Contoh: 05"
                    required
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Harga Sewa per Bulan (Rp)</label>
                  <input
                    name="hargaSewa"
                    type="number"
                    placeholder="850000"
                    required
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">
                    Nama Penghuni (Kosongkan jika kamar kosong)
                  </label>
                  <input
                    name="namaPenghuni"
                    placeholder="Contoh: Andi Saputra"
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">No. WhatsApp</label>
                    <input
                      name="noWaPenghuni"
                      placeholder="628123456789"
                      className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Tgl Jatuh Tempo</label>
                    <input
                      name="tanggalJatuhTempo"
                      placeholder="Setiap tgl 15"
                      className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold mt-2"
                >
                  Simpan Data Kamar
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================= MODAL ISI PENGHUNI BARU ================= */}
        {isiPenghuniTarget && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-5 space-y-3 shadow-xl">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-slate-800">
                  Isi Penghuni Kamar {isiPenghuniTarget.nomorKamar}
                </h3>
                <button
                  onClick={() => setIsiPenghuniTarget(null)}
                  className="text-slate-400 text-lg font-bold"
                >
                  ✕
                </button>
              </div>
              <form
                action={async (fd) => {
                  await isiPenghuniKamar(fd);
                  setIsiPenghuniTarget(null);
                  showToast(`Penghuni Kamar ${isiPenghuniTarget.nomorKamar} disimpan!`);
                }}
                className="space-y-2.5 text-xs"
              >
                <input type="hidden" name="kamarId" value={isiPenghuniTarget.id} />
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Nama Penghuni</label>
                  <input
                    name="namaPenghuni"
                    placeholder="Contoh: Dedi Kurniawan"
                    required
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">No. WhatsApp (628xxx)</label>
                  <input
                    name="noWaPenghuni"
                    placeholder="628123456789"
                    required
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Tanggal Jatuh Tempo</label>
                  <input
                    name="tanggalJatuhTempo"
                    placeholder="Setiap tgl 20"
                    required
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold mt-2"
                >
                  Simpan Penghuni
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ================= MODAL KWITANSI DIGITAL ================= */}
        {kwitansiKamar && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-5 space-y-4 shadow-xl text-center">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">
                  KWITANSI DIGITAL
                </span>
                <button
                  onClick={() => setKwitansiKamar(null)}
                  className="text-slate-400 font-bold"
                >
                  ✕
                </button>
              </div>
              <div>
                <h3 className="font-extrabold text-lg text-slate-800">{user.namaKos}</h3>
                <p className="text-xs text-slate-400">Bukti Pembayaran Sewa Kos</p>
              </div>
              <div className="border-t border-b border-dashed border-slate-200 py-3 text-left text-xs space-y-2 text-slate-700">
                <div className="flex justify-between">
                  <span className="text-slate-400">Nomor Kamar</span>
                  <span className="font-bold">Kamar {kwitansiKamar.nomorKamar}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Nama Penghuni</span>
                  <span className="font-bold">{kwitansiKamar.namaPenghuni}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Tanggal Bayar</span>
                  <span className="font-bold">
                    {new Date().toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Dibayar</span>
                  <span className="font-extrabold text-emerald-600 text-sm">
                    Rp {kwitansiKamar.hargaSewa.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
              <div className="bg-emerald-50 text-emerald-700 text-xs font-extrabold py-2 rounded-xl">
                STATUS: LUNAS
              </div>
              <a
                href={`https://wa.me/${kwitansiKamar.noWaPenghuni}?text=${encodeURIComponent(
                  `*KWITANSI DIGITAL - ${user.namaKos}*\nBukti Pembayaran Sewa Kos\n\nKamar: Kamar ${kwitansiKamar.nomorKamar}\nPenghuni: ${kwitansiKamar.namaPenghuni}\nNominal: Rp ${kwitansiKamar.hargaSewa.toLocaleString('id-ID')}\nStatus: *LUNAS*\n\nTerima kasih.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-3 rounded-xl flex items-center justify-center gap-2"
              >
                <span>💬</span> Kirim Bukti Lunas ke WA Penghuni
              </a>
            </div>
          </div>
        )}

        {/* ================= MODAL EDIT / HAPUS KAMAR ================= */}
        {editTarget && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-3xl p-5 space-y-3 shadow-xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center">
                <h3 className="font-extrabold text-slate-800">
                  Edit Kamar {editTarget.nomorKamar}
                </h3>
                <button
                  onClick={() => setEditTarget(null)}
                  className="text-slate-400 text-lg font-bold"
                >
                  ✕
                </button>
              </div>

              <form
                action={async (fd) => {
                  await editKamar(fd);
                  setEditTarget(null);
                  showToast(`Data Kamar ${editTarget.nomorKamar} diperbarui!`);
                }}
                className="space-y-2.5 text-xs"
              >
                <input type="hidden" name="kamarId" value={editTarget.id} />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">No. Kamar</label>
                    <input
                      name="nomorKamar"
                      defaultValue={editTarget.nomorKamar}
                      required
                      className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Harga Sewa (Rp)</label>
                    <input
                      name="hargaSewa"
                      type="number"
                      defaultValue={editTarget.hargaSewa}
                      required
                      className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-600 block mb-1">Nama Penghuni</label>
                  <input
                    name="namaPenghuni"
                    defaultValue={editTarget.namaPenghuni || ''}
                    placeholder="Kosongkan jika tidak ada penghuni"
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">No. WhatsApp</label>
                    <input
                      name="noWaPenghuni"
                      defaultValue={editTarget.noWaPenghuni || ''}
                      placeholder="628123456789"
                      className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">Jatuh Tempo</label>
                    <input
                      name="tanggalJatuhTempo"
                      defaultValue={editTarget.tanggalJatuhTempo || ''}
                      placeholder="Setiap tgl 10"
                      className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-600 block mb-1">Status Pembayaran</label>
                  <select
                    name="statusBayar"
                    defaultValue={editTarget.statusBayar === 'KOSONG' ? 'BELUM' : editTarget.statusBayar}
                    className="w-full border border-slate-200 p-2.5 rounded-xl text-slate-800 bg-white"
                  >
                    <option value="BELUM">Belum Bayar</option>
                    <option value="LUNAS">Lunas</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold mt-2"
                >
                  Simpan Perubahan
                </button>
              </form>

              {/* Opsi Penghuni Pindah / Hapus Kamar */}
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                {editTarget.statusBayar !== 'KOSONG' && (
                  <button
                    type="button"
                    onClick={async () => {
                      await kosongkanKamar(editTarget.id);
                      setEditTarget(null);
                      showToast(`Kamar ${editTarget.nomorKamar} dikosongkan`);
                    }}
                    className="bg-amber-50 hover:bg-amber-100 text-amber-700 font-bold py-2.5 rounded-xl transition"
                  >
                    🚪 Penghuni Pindah
                  </button>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    await hapusKamar(editTarget.id);
                    setEditTarget(null);
                    showToast(`Kamar ${editTarget.nomorKamar} dihapus`);
                  }}
                  className={`bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold py-2.5 rounded-xl transition ${
                    editTarget.statusBayar === 'KOSONG' ? 'col-span-2' : ''
                  }`}
                >
                  🗑️ Hapus Kamar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}