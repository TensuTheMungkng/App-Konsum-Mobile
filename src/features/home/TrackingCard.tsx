import { Truck, ChevronRight } from 'lucide-react';
import type { HomeActiveOrder } from '../../types/kube';

interface TrackingCardProps {
  activeOrder: HomeActiveOrder | null;
  onTrackTap: () => void;
}

export function TrackingCard({ activeOrder, onTrackTap }: TrackingCardProps) {
  if (!activeOrder) return null;

  const status = String(activeOrder.status ?? 'pending');
  const orderId = String(activeOrder.id ?? '-');
  const courierName = activeOrder.courier_profiles?.users?.name?.trim() || '';

  let titlePrefix = 'Pesanan sedang ';
  let titleHighlight = 'diproses';
  let subtitle = `Order #${orderId} menunggu konfirmasi admin`;

  if (status === 'processing') {
    titlePrefix = 'Stok sedang ';
    titleHighlight = 'disiapkan';
    subtitle = courierName
      ? `Kurir ${courierName} bersiap menjemput pesanan`
      : 'Menunggu penugasan kurir pengiriman';
  } else if (status === 'delivering') {
    titlePrefix = 'Pengiriman ';
    titleHighlight = 'dalam perjalanan';
    subtitle = courierName
      ? `Kurir ${courierName} sedang menuju lokasi outlet`
      : 'Armada Kube sedang menuju lokasi outlet';
  }

  return (
    <div className="bg-white rounded-[20px] border border-[#D9D9D9] p-4 flex items-center gap-3">
      <div className="p-2.5 rounded-xl bg-[#E0F2FE] shrink-0">
        <Truck className="w-6 h-6 text-[#0EA5E9]" />
      </div>

      <div className="flex-1 min-w-0">
        <div className="text-[13px] font-bold text-black leading-snug">
          <span>{titlePrefix}</span>
          <span className="font-inter text-[#0EA5E9]">{titleHighlight}</span>
        </div>
        <p className="mt-0.5 text-[11px] text-black/50 truncate">{subtitle}</p>
      </div>

      <button
        type="button"
        onClick={onTrackTap}
        className="flex items-center gap-0.5 text-[13px] font-bold text-[#0EA5E9] hover:opacity-80 shrink-0"
      >
        <span>Lacak</span>
        <ChevronRight className="w-[18px] h-[18px]" />
      </button>
    </div>
  );
}
