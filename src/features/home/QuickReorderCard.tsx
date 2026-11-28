import { Snowflake } from 'lucide-react';
import { formatOrderDate } from '../../lib/formatters';
import type { HomeLastOrder } from '../../types/kube';

interface QuickReorderCardProps {
  lastOrder: HomeLastOrder | null;
  onActionTap: () => void;
}

function buildItemsSummary(items: HomeLastOrder['order_items']): string {
  if (!items || items.length === 0) return 'Pesanan Es Kristal';
  return items
    .map((item) => {
      const qty = item.quantity ?? 0;
      const name = item.products?.name ?? 'Es Kristal';
      const unit = item.products?.unit ?? 'Kantong';
      return `${qty} ${unit} ${name}`;
    })
    .join(', ');
}

export function QuickReorderCard({ lastOrder, onActionTap }: QuickReorderCardProps) {
  const hasOrder = lastOrder !== null;
  const items = lastOrder?.order_items ?? [];

  return (
    <div className="bg-white rounded-[20px] border border-[#D9D9D9] p-5">
      {/* Row Header: Badge & Waktu */}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[10px] font-bold text-[#0EA5E9] tracking-wide">
          {hasOrder ? 'PESANAN TERAKHIR' : 'MITRA BARU'}
        </span>
        <span className="font-inter text-xs text-black/50">
          {hasOrder ? formatOrderDate(lastOrder.created_at) : 'Siap Kirim'}
        </span>
      </div>

      {/* Judul Utama */}
      <h2 className="mt-3 font-inter text-[22px] font-extrabold text-black leading-tight">
        {hasOrder ? 'Order Cepat' : 'Mulai Pesan Stok'}
      </h2>
      <p className="mt-0.5 text-xs font-semibold text-black/50 leading-relaxed">
        {hasOrder
          ? buildItemsSummary(items)
          : 'Belum ada riwayat pesanan. Pesan stok es kristal pertamamu sekarang!'}
      </p>

      {/* Banner Estimasi Pengiriman */}
      <div className="mt-4 p-3 rounded-xl bg-[#E0F2FE]/50 border border-[#E0F2FE] flex items-center gap-3">
        <Snowflake className="w-6 h-6 text-[#0EA5E9] shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-xs text-black/50">Estimasi Sampai</div>
          <div className="text-xs font-semibold text-black/70">
            &lt; 30 Menit , Truk Cepat
          </div>
        </div>
        <span className="px-2 py-1 rounded-lg bg-white text-[11px] font-bold text-[#0EA5E9] shrink-0">
          Hemat 10%
        </span>
      </div>

      {/* Tombol Pesan Lagi / Pesan Sekarang */}
      <button
        type="button"
        onClick={onActionTap}
        className="mt-4 w-full h-12 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white font-bold text-base transition-colors"
      >
        {hasOrder ? 'Pesan Lagi' : 'Pesan Sekarang'}
      </button>
    </div>
  );
}
