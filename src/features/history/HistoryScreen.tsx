import { useCallback, useEffect, useMemo, useState } from 'react';
import { Copy, Receipt, RefreshCw, Loader2 } from 'lucide-react';
import { formatHistoryDate, formatRupiah } from '../../lib/formatters';
import { HistoryService } from '../../services/historyService';
import { OrderService } from '../../services/orderService';
import { ProfileService } from '../../services/profileService';
import { useToast } from '../../components/ToastProvider';
import type { HistoryOrder, OrderSummaryPayload } from '../../types/kube';
import { HistorySummaryCard } from './HistorySummaryCard';
import { TransactionCard } from './TransactionCard';

interface HistoryScreenProps {
  onOpenOrderSummary: (payload: OrderSummaryPayload) => void;
}

const FILTERS = ['Semua', 'Bulan Ini', 'Belum Lunas', 'Selesai'] as const;

export function HistoryScreen({ onOpenOrderSummary }: HistoryScreenProps) {
  const { showToast } = useToast();
  const [selectedFilterIndex, setSelectedFilterIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [allOrders, setAllOrders] = useState<HistoryOrder[]>([]);
  const [ordererName, setOrdererName] = useState('Mitra Kube');
  const [isActiveUmkm, setIsActiveUmkm] = useState(false);
  const [recapText, setRecapText] = useState<string | null>(null);

  const loadHistoryData = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [orders, priv] = await Promise.all([
        HistoryService.getMitraOrderHistory(),
        OrderService.getUserOrderPrivilege().catch(() => null),
      ]);

      try {
        const profile = await ProfileService.getMitraProfile();
        const name = String(profile.user.name ?? '').trim();
        if (name) setOrdererName(name);
      } catch {
        // ignore
      }

      if (priv) setIsActiveUmkm(priv.is_active_umkm);
      setAllOrders(orders);
    } catch (e) {
      setErrorMessage(
        `Gagal memuat riwayat pesanan: ${e instanceof Error ? e.message : String(e)}`,
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistoryData();
  }, [loadHistoryData]);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    switch (selectedFilterIndex) {
      case 1:
        return allOrders.filter((o) => {
          if (!o.created_at) return false;
          const dt = new Date(o.created_at);
          if (Number.isNaN(dt.getTime())) return false;
          return (
            dt.getFullYear() === now.getFullYear() &&
            dt.getMonth() === now.getMonth()
          );
        });
      case 2:
        return allOrders.filter((o) => {
          const ps = (o.payment_status ?? '').toLowerCase();
          return (
            ps === 'unpaid' ||
            ps === 'waiting_verification' ||
            ps === 'dp_paid'
          );
        });
      case 3:
        return allOrders.filter((o) => {
          const os = (o.order_status ?? '').toLowerCase();
          return os === 'completed' || os === 'delivered';
        });
      default:
        return allOrders;
    }
  }, [allOrders, selectedFilterIndex]);

  const totalSpending = useMemo(
    () =>
      filteredOrders.reduce(
        (sum, item) => sum + Number(item.total_amount ?? 0),
        0,
      ),
    [filteredOrders],
  );

  const totalSacks = useMemo(
    () =>
      filteredOrders.reduce(
        (sum, order) =>
          sum +
          (order.items ?? []).reduce(
            (s, it) => s + Number(it.quantity ?? 0),
            0,
          ),
        0,
      ),
    [filteredOrders],
  );

  const unpaidCount = useMemo(
    () =>
      filteredOrders.filter(
        (o) => (o.payment_status ?? '').toLowerCase() !== 'paid',
      ).length,
    [filteredOrders],
  );

  const buildProductSummary = (items: HistoryOrder['items']) => {
    if (!items || items.length === 0) return 'Pesanan Es Kristal';
    return items
      .map((it) => `${it.quantity} Sak (${it.quantity} Kg) ${it.product_name}`)
      .join(', ');
  };

  const openOrderReceipt = (order: HistoryOrder) => {
    const isScheduled =
      (order.delivery_type ?? '').toLowerCase() === 'scheduled';
    const schedTime = (order.scheduled_time ?? '').trim();
    const scheduleLabel = isScheduled
      ? `Terjadwal${schedTime ? ` (${schedTime})` : ''}`
      : 'Kirim Sekarang';

    onOpenOrderSummary({
      orderId: order.order_code ?? order.id,
      dbOrderId: order.id,
      outletName: 'Alamat Pengiriman',
      outletAddress: order.delivery_address || '-',
      ordererInfo: ordererName,
      deliveryScheduleLabel: scheduleLabel,
      paymentMethod: order.payment_method,
      orderedItems: (order.items ?? []).map((it) => ({
        name: it.product_name || 'Es Kristal',
        quantity: it.quantity || 0,
        price_per_unit: it.price_per_unit || 0,
        subtotal: it.subtotal || 0,
      })),
      totalAmount: Number(order.total_amount ?? 0),
      notes: order.notes ?? null,
      initialPaymentStatus: order.payment_status ?? null,
      initialPaymentProofUrl: order.payment_proof_url ?? null,
      initialPaymentScheme: order.payment_scheme ?? null,
      initialDpAmount: order.dp_amount ?? null,
      initialRemainingAmount: order.remaining_amount ?? null,
      isActiveUmkm,
    });
  };

  const handleOpenRecap = () => {
    const filterName = FILTERS[selectedFilterIndex];
    const lines: string[] = [
      `REKAP TRANSAKSI KUBE (${filterName})`,
      `Mitra: ${ordererName}`,
      `Total Pesanan: ${filteredOrders.length} transaksi (${totalSacks} Sak / ${totalSacks} Kg)`,
      `Total Nominal: Rp. ${formatRupiah(totalSpending)}`,
      '-----------------------------------',
    ];
    for (const o of filteredOrders) {
      const code = o.order_code ?? `#${o.id}`;
      const amt = formatRupiah(Number(o.total_amount ?? 0));
      const status = (o.payment_status ?? 'unpaid').toUpperCase();
      lines.push(`• ${code} | Rp. ${amt} [${status}]`);
    }
    setRecapText(lines.join('\n'));
  };

  const handleCopyRecap = async () => {
    if (!recapText) return;
    try {
      await navigator.clipboard.writeText(recapText);
      setRecapText(null);
      showToast('Rekap transaksi berhasil disalin!', 'info');
    } catch {
      showToast('Gagal menyalin rekap transaksi', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-[#D9D9D9]/70 px-5 h-14 flex items-center justify-between">
        <h1 className="font-inter text-lg font-bold text-black">
          Riwayat Pembelian
        </h1>
        <button
          type="button"
          onClick={() => void loadHistoryData()}
          className="p-2 -mr-2 text-[#0EA5E9] hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Muat ulang riwayat"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      <div className="px-5 pt-5 pb-24 md:pb-10 space-y-5">
        <p className="text-[13px] text-black/50">
          Pantau seluruh riwayat pasokan &amp; nota pembayaran es kristal
        </p>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {FILTERS.map((label, idx) => {
            const selected = selectedFilterIndex === idx;
            return (
              <button
                key={label}
                type="button"
                onClick={() => setSelectedFilterIndex(idx)}
                className={`px-4 py-2 rounded-full border text-xs font-bold whitespace-nowrap transition-colors ${
                  selected
                    ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                    : 'bg-white border-[#D9D9D9] text-black/50 hover:text-black'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Summary Card */}
        <HistorySummaryCard
          filterLabel={FILTERS[selectedFilterIndex]}
          totalSpending={totalSpending}
          totalSacks={totalSacks}
          unpaidCount={unpaidCount}
          onExportTap={handleOpenRecap}
        />

        {/* Daftar Transaksi */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-black">
              Daftar Transaksi ({FILTERS[selectedFilterIndex]})
            </h2>
            <span className="text-xs text-black/50">
              {filteredOrders.length} Pesanan
            </span>
          </div>

          {isLoading ? (
            <div className="py-10 flex justify-center">
              <Loader2 className="w-6 h-6 text-[#0EA5E9] animate-spin" />
            </div>
          ) : errorMessage ? (
            <div className="p-4 rounded-2xl bg-white border border-red-500/30 text-center">
              <p className="text-xs text-red-600">{errorMessage}</p>
              <button
                type="button"
                onClick={() => void loadHistoryData()}
                className="mt-2.5 text-xs font-bold text-[#0EA5E9] hover:underline"
              >
                Coba Lagi
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="py-9 px-5 rounded-2xl bg-white border border-[#D9D9D9] text-center">
              <Receipt className="w-11 h-11 text-black/40 mx-auto" />
              <div className="mt-2.5 text-[13px] font-semibold text-black/70">
                Belum ada riwayat pesanan pada filter ini
              </div>
              <p className="mt-1 text-[11px] text-black/50">
                Pesanan es kristal yang kamu buat akan otomatis muncul di sini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredOrders.map((order) => {
                const isScheduled =
                  (order.delivery_type ?? '').toLowerCase() === 'scheduled';
                const schedTime = (order.scheduled_time ?? '').trim();
                const addr = (order.delivery_address ?? '-').trim();
                const detailSubtitle =
                  isScheduled && schedTime ? `${schedTime} • ${addr}` : addr;

                return (
                  <TransactionCard
                    key={String(order.id)}
                    orderCode={String(order.order_code ?? `#${order.id}`)}
                    date={formatHistoryDate(order.created_at)}
                    productSummary={buildProductSummary(order.items)}
                    deliveryDetail={detailSubtitle}
                    price={formatRupiah(Number(order.total_amount ?? 0))}
                    paymentMethodName={order.payment_method?.name || 'Tunai'}
                    orderStatus={order.order_status || 'pending'}
                    paymentStatus={order.payment_status || 'unpaid'}
                    isScheduled={isScheduled}
                    onDetailTap={() => openOrderReceipt(order)}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recap Dialog */}
      {recapText && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-5 shadow-2xl">
            <h3 className="font-inter text-base font-bold text-black">
              Rekap Transaksi ({FILTERS[selectedFilterIndex]})
            </h3>
            <pre className="mt-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#D9D9D9] text-xs leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto font-sans text-black/80">
              {recapText}
            </pre>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRecapText(null)}
                className="px-4 py-2 text-xs font-semibold text-black/60 hover:text-black"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => void handleCopyRecap()}
                className="px-4 py-2 rounded-[10px] bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Copy className="w-4 h-4" />
                <span>Salin Rekap</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
