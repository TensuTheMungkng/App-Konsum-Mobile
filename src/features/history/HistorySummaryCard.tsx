import { Download } from 'lucide-react';
import { formatRupiah } from '../../lib/formatters';

interface HistorySummaryCardProps {
  filterLabel: string;
  totalSpending: number;
  totalSacks: number;
  unpaidCount: number;
  onExportTap: () => void;
}

export function HistorySummaryCard({
  filterLabel,
  totalSpending,
  totalSacks,
  unpaidCount,
  onExportTap,
}: HistorySummaryCardProps) {
  const isAllPaid = unpaidCount === 0 && totalSacks > 0;

  return (
    <div className="p-5 rounded-2xl bg-[#0F172A] text-white">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-white/70">
          Total Transaksi ({filterLabel})
        </span>
        <button
          type="button"
          onClick={onExportTap}
          className="px-2.5 py-1.5 rounded-full bg-[#E0F2FE]/95 text-[#0EA5E9] text-[11px] font-bold flex items-center gap-1 hover:bg-white transition-colors shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Rekap Nota</span>
        </button>
      </div>

      <div className="mt-2 font-inter text-2xl font-bold text-white">
        Rp. {formatRupiah(totalSpending)}
      </div>

      <div className="my-4 border-t border-white/20" />

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-white/70">
          Total : {totalSacks} Sak Es Kristal
        </span>

        <span
          className={`px-2.5 py-1 rounded-xl text-[10px] font-bold ${
            isAllPaid
              ? 'bg-[#D1FAE5] text-[#059669]'
              : totalSacks === 0
                ? 'bg-white/10 text-white/70'
                : 'bg-[#FEF3C7] text-[#D97706]'
          }`}
        >
          {totalSacks === 0
            ? 'Belum Ada Data'
            : isAllPaid
              ? 'Semua Lunas'
              : `${unpaidCount} Belum Lunas`}
        </span>
      </div>
    </div>
  );
}
