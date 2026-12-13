'use server';

import { prisma } from '../lib/prisma';
import { revalidatePath } from 'next/cache';

export async function getInitialData() {
  let user = await prisma.user.findFirst();

  if (!user) {
    user = await prisma.user.create({
      data: {
        nama: 'Ibu Kos',
        email: 'ibukos@kosanku.id',
        password: '123',
        namaKos: 'Kos Melati Indah',
        noRekening: 'BCA 7120394812 a.n. Ibu Hj. Aminah',
        kamars: {
          create: [
            {
              nomorKamar: '01',
              hargaSewa: 850000,
              namaPenghuni: 'Rizky Pratama',
              noWaPenghuni: '6281234567890',
              tanggalJatuhTempo: '10 Des 2026',
              statusBayar: 'BELUM',
            },
            {
              nomorKamar: '02',
              hargaSewa: 850000,
              namaPenghuni: 'Siti Nurhaliza',
              noWaPenghuni: '6289876543210',
              tanggalJatuhTempo: '05 Des 2026',
              statusBayar: 'LUNAS',
            },
          ],
        },
      },
    });
  }

  const sekarang = new Date();
  const bulanIni = sekarang.getMonth();
  const tahunIni = sekarang.getFullYear();

  const semuaKamarLunas = await prisma.kamar.findMany({
    where: { userId: user.id, statusBayar: 'LUNAS' },
  });

  const kamarPerluReset = semuaKamarLunas.filter((k) => {
    const waktuBayar = new Date(k.updatedAt);
    return (
      waktuBayar.getMonth() !== bulanIni ||
      waktuBayar.getFullYear() !== tahunIni
    );
  });

  if (kamarPerluReset.length > 0) {
    await prisma.kamar.updateMany({
      where: {
        id: { in: kamarPerluReset.map((k) => k.id) },
      },
      data: { statusBayar: 'BELUM' },
    });
  }

  const kamars = await prisma.kamar.findMany({
    where: { userId: user.id },
    orderBy: { nomorKamar: 'asc' },
  });

  const transaksis = await prisma.transaksi.findMany({
    where: { userId: user.id },
    orderBy: { tanggal: 'desc' },
  });

  return { user, kamars, transaksis };
}

export async function tambahKamar(formData: FormData) {
  const user = await prisma.user.findFirst();
  if (!user) return;

  const nomorKamar = formData.get('nomorKamar') as string;
  const hargaSewa = Number(formData.get('hargaSewa'));
  const namaPenghuni = (formData.get('namaPenghuni') as string) || null;
  const noWaPenghuni = (formData.get('noWaPenghuni') as string) || null;
  const tanggalJatuhTempo = (formData.get('tanggalJatuhTempo') as string) || null;

  await prisma.kamar.create({
    data: {
      userId: user.id,
      nomorKamar,
      hargaSewa,
      namaPenghuni,
      noWaPenghuni,
      tanggalJatuhTempo,
      statusBayar: namaPenghuni ? 'BELUM' : 'KOSONG',
    },
  });

  revalidatePath('/');
}

export async function isiPenghuniKamar(formData: FormData) {
  const kamarId = Number(formData.get('kamarId'));
  const namaPenghuni = formData.get('namaPenghuni') as string;
  const noWaPenghuni = formData.get('noWaPenghuni') as string;
  const tanggalJatuhTempo = formData.get('tanggalJatuhTempo') as string;

  await prisma.kamar.update({
    where: { id: kamarId },
    data: {
      namaPenghuni,
      noWaPenghuni,
      tanggalJatuhTempo,
      statusBayar: 'BELUM',
    },
  });

  revalidatePath('/');
}

export async function tandaiLunas(kamarId: number) {
  const kamar = await prisma.kamar.findUnique({ where: { id: kamarId } });
  if (!kamar) return;

  await prisma.kamar.update({
    where: { id: kamarId },
    data: { statusBayar: 'LUNAS' },
  });

  await prisma.transaksi.create({
    data: {
      userId: kamar.userId,
      jenis: 'PEMASUKAN',
      keterangan: `Sewa Kamar ${kamar.nomorKamar} (${kamar.namaPenghuni || 'Penghuni'})`,
      nominal: kamar.hargaSewa,
    },
  });

  revalidatePath('/');
}

export async function resetTagihanBulanBaru(kamarId: number) {
  await prisma.kamar.update({
    where: { id: kamarId },
    data: { statusBayar: 'BELUM' },
  });
  revalidatePath('/');
}

export async function tambahPengeluaran(formData: FormData) {
  const user = await prisma.user.findFirst();
  if (!user) return;

  const keterangan = formData.get('keterangan') as string;
  const nominal = Number(formData.get('nominal'));

  await prisma.transaksi.create({
    data: {
      userId: user.id,
      jenis: 'PENGELUARAN',
      keterangan,
      nominal,
    },
  });

  revalidatePath('/');
}

export async function updatePengaturan(formData: FormData) {
  const user = await prisma.user.findFirst();
  if (!user) return;

  const namaKos = formData.get('namaKos') as string;
  const noRekening = formData.get('noRekening') as string;
  const templateWa = formData.get('templateWa') as string;

  await prisma.user.update({
    where: { id: user.id },
    data: { namaKos, noRekening, templateWa },
  });

  revalidatePath('/');
}

export async function editKamar(formData: FormData) {
  const kamarId = Number(formData.get('kamarId'));
  const nomorKamar = formData.get('nomorKamar') as string;
  const hargaSewa = Number(formData.get('hargaSewa'));
  const namaPenghuni = (formData.get('namaPenghuni') as string) || null;
  const noWaPenghuni = (formData.get('noWaPenghuni') as string) || null;
  const tanggalJatuhTempo = (formData.get('tanggalJatuhTempo') as string) || null;
  const statusBayar = namaPenghuni
    ? (formData.get('statusBayar') as string) || 'BELUM'
    : 'KOSONG';

  await prisma.kamar.update({
    where: { id: kamarId },
    data: {
      nomorKamar,
      hargaSewa,
      namaPenghuni,
      noWaPenghuni,
      tanggalJatuhTempo,
      statusBayar,
    },
  });

  revalidatePath('/');
}

export async function kosongkanKamar(kamarId: number) {
  await prisma.kamar.update({
    where: { id: kamarId },
    data: {
      namaPenghuni: null,
      noWaPenghuni: null,
      tanggalJatuhTempo: null,
      statusBayar: 'KOSONG',
    },
  });

  revalidatePath('/');
}

export async function hapusKamar(kamarId: number) {
  await prisma.kamar.delete({
    where: { id: kamarId },
  });

  revalidatePath('/');
}