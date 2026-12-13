import { Suspense } from 'react';
import { getInitialData } from './action';
import KosanClient from './kosanClient';

async function KosanLoader() {
  const { user, kamars, transaksis } = await getInitialData();
  return <KosanClient user={user} kamars={kamars} transaksis={transaksis} />;
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm font-medium text-slate-500">
          Memuat data kos...
        </div>
      }
    >
      <KosanLoader />
    </Suspense>
  );
}