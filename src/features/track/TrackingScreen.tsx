import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  RefreshCw,
  Truck,
  ShoppingCart,
  Copy,
  Receipt,
  Package,
  CheckCircle2,
  XCircle,
  UserSearch,
  Headphones,
  MapPin,
  Snowflake,
  Phone,
  MessageCircle,
  BadgeCheck,
  Loader2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  formatDateTimeWib,
  formatRupiah,
  formatWeightKg,
  getInitials,
} from '../../lib/formatters';
import { TrackingService } from '../../services/trackingService';
import { useToast } from '../../components/ToastProvider';
import type { ChatTarget, CourierInfo, TrackableOrder } from '../../types/kube';

interface TrackingScreenProps {
  initialOrderId?: string | number | null;
  onBack: () => void;
  onGoOrder: () => void;
  onOpenChat: (target: ChatTarget) => void;
}

function mapStatusToStep(status: string): number {
  switch (status.toLowerCase()) {
    case 'pending':
      return 0;
    case 'processing':
      return 1;
    case 'delivering':
      return 2;
    case 'completed':
      return 3;
    case 'cancelled':
      return -1;
    default:
      return 0;
  }
}

function getStatusLabel(status: string): string {
  switch (status.toLowerCase()) {
    case 'pending':
      return 'Dibuat';
    case 'processing':
      return 'Disiapkan';
    case 'delivering':
      return 'Dikirim';
    case 'completed':
      return 'Diterima';
    case 'cancelled':
      return 'Dibatalkan';
    default:
      return status;
  }
}

function getStatusBadgeClasses(status: string, isSelected: boolean): string {
  if (isSelected) {
    return 'bg-white/20 text-white';
  }
  switch (status.toLowerCase()) {
    case 'completed':
      return 'bg-[#059669]/15 text-[#059669]';
    case 'delivering':
      return 'bg-[#0EA5E9]/15 text-[#0EA5E9]';
    case 'processing':
      return 'bg-orange-500/15 text-orange-800';
    case 'cancelled':
      return 'bg-red-500/15 text-red-700';
    default:
      return 'bg-black/10 text-black/70';
  }
}

export function TrackingScreen({
  initialOrderId,
  onBack,
  onGoOrder,
  onOpenChat,
}: TrackingScreenProps) {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<TrackableOrder[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const loadTrackingOrders = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      try {
        const list = await TrackingService.getTrackableOrders();
        setOrders((prevOrders) => {
          let targetIdx = 0;
          if (initialOrderId != null && list.length > 0) {
            const foundIdx = list.findIndex(
              (o) =>
                String(o.id) === String(initialOrderId) ||
                String(o.order_code ?? '') === String(initialOrderId),
            );
            if (foundIdx !== -1) targetIdx = foundIdx;
          } else if (prevOrders.length > 0 && list.length > 0) {
            const prevId = prevOrders[selectedIndex]?.id;
            const keepIdx = list.findIndex((o) => o.id === prevId);
            if (keepIdx !== -1) targetIdx = keepIdx;
          }
          setSelectedIndex(targetIdx);
          return list;
        });
      } catch (e) {
        if (!silent) {
          showToast(
            `Gagal memuat data pelacakan: ${e instanceof Error ? e.message : String(e)}`,
            'error',
          );
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [initialOrderId, selectedIndex, showToast],
  );

  useEffect(() => {
    void loadTrackingOrders(false);

    let channel: ReturnType<typeof supabase.channel> | null = null;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const userId = data.user?.id;
      if (!userId) return;

      channel = supabase
        .channel(`consumer_tracking_${userId}`)
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'orders',
            filter: `consumer_id=eq.${userId}`,
          },
          () => {
            void loadTrackingOrders(true);
          },
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'deliveries',
          },
          () => {
            void loadTrackingOrders(true);
          },
        )
        .subscribe();
    })();

    return () => {
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialOrderId]);

  const copyText = async (text: string, msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(msg, 'info');
    } catch {
      // ignore
    }
  };

  const handleConfirmReceived = async (order: TrackableOrder) => {
    if (isUpdatingStatus) return;
    setIsUpdatingStatus(true);
    try {
      await TrackingService.confirmOrderReceived(order.id);
      await loadTrackingOrders(false);
      showToast('Terima kasih! Pesanan telah dikonfirmasi diterima.', 'success');
    } catch (e) {
      showToast(
        `Gagal mengonfirmasi pesanan: ${e instanceof Error ? e.message : String(e)}`,
        'error',
      );
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const activeOrder = orders[selectedIndex];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* AppBar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#D9D9D9]/70 px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onBack}
            className="p-2 -ml-2 text-black hover:bg-slate-100 rounded-full transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-[18px] h-[18px]" />
          </button>
          <h1 className="font-inter text-lg font-bold text-black">
            Lacak Pengiriman
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void loadTrackingOrders(false)}
          title="Muat Ulang Status"
          aria-label="Muat Ulang Status"
          className="p-2 -mr-2 text-[#0EA5E9] hover:bg-slate-100 rounded-full transition-colors"
        >
          <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </header>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-[#0EA5E9] animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="flex-1 flex items-center justify-center p-7 pb-24">
          <div className="text-center max-w-xs">
            <div className="w-20 h-20 mx-auto rounded-full bg-[#E0F2FE] flex items-center justify-center text-[#0EA5E9]">
              <Truck className="w-11 h-11" />
            </div>
            <h2 className="mt-4 font-inter text-base font-bold text-black">
              Belum Ada Pesanan Dilacak
            </h2>
            <p className="mt-1.5 text-xs text-black/50 leading-relaxed">
              Buat pesanan es kristal terlebih dahulu untuk memantau status pengirimannya di sini.
            </p>
            <button
              type="button"
              onClick={onGoOrder}
              className="mt-5 px-5 py-3 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-[13px] font-bold inline-flex items-center gap-2 transition-colors"
            >
              <ShoppingCart className="w-[18px] h-[18px]" />
              <span>Pesan Es Sekarang</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="px-5 pt-5 pb-24 md:pb-10 space-y-4">
          {/* 0. Daftar Semua Pesanan */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-black/50 tracking-[0.5px]">
                DAFTAR PESANAN KAMU
              </span>
              <span className="text-[11px] font-semibold text-[#0EA5E9]">
                Total {orders.length} Pesanan
              </span>
            </div>

            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {orders.map((itemOrder, idx) => {
                const isSelected = idx === selectedIndex;
                const code = String(itemOrder.order_code ?? `#${itemOrder.id}`);
                const st = String(itemOrder.order_status ?? 'pending');
                const orderItems = itemOrder.items ?? [];
                const productSummary =
                  orderItems.length === 0
                    ? 'Pesanan Es Kristal'
                    : orderItems
                        .map((it) => {
                          const pName = it.products?.name ?? 'Es Kristal';
                          const qty = it.quantity ?? 0;
                          return `${pName} (${qty} Sak · ${qty} Kg)`;
                        })
                        .join(', ');

                return (
                  <button
                    key={String(itemOrder.id)}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={`w-[235px] shrink-0 p-3 rounded-[14px] border text-left flex flex-col justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                        : 'bg-white border-[#D9D9D9] text-black hover:border-[#0EA5E9]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`font-inter text-[11px] font-bold truncate ${
                          isSelected ? 'text-white' : 'text-black'
                        }`}
                      >
                        {code}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold shrink-0 ${getStatusBadgeClasses(
                          st,
                          isSelected,
                        )}`}
                      >
                        {getStatusLabel(st)}
                      </span>
                    </div>
                    <p
                      className={`text-[11px] font-medium line-clamp-2 leading-snug ${
                        isSelected ? 'text-white/90' : 'text-black/70'
                      }`}
                    >
                      {productSummary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {activeOrder && (
            <OrderTrackingDetails
              order={activeOrder}
              isUpdatingStatus={isUpdatingStatus}
              onCopy={copyText}
              onConfirmReceived={handleConfirmReceived}
              onOpenChat={onOpenChat}
              onGoOrder={onGoOrder}
            />
          )}
        </div>
      )}
    </div>
  );
}

function OrderTrackingDetails({
  order,
  isUpdatingStatus,
  onCopy,
  onConfirmReceived,
  onOpenChat,
  onGoOrder,
}: {
  order: TrackableOrder;
  isUpdatingStatus: boolean;
  onCopy: (text: string, msg: string) => Promise<void>;
  onConfirmReceived: (order: TrackableOrder) => Promise<void>;
  onOpenChat: (target: ChatTarget) => void;
  onGoOrder: () => void;
}) {
  const orderIdInt = Number.parseInt(String(order.id), 10) || 0;
  const orderCode = String(order.order_code ?? `#${order.id}`);
  const orderStatus = String(order.order_status ?? 'pending');
  const paymentStatus = String(order.payment_status ?? 'unpaid');
  const currentStep = mapStatusToStep(orderStatus);
  const isCancelled = orderStatus.toLowerCase() === 'cancelled';
  const isOrderClosed = currentStep === 3 || isCancelled;

  const deliveryAddress = String(order.delivery_address ?? 'Alamat tidak tersedia');
  const deliveryType = String(order.delivery_type ?? 'instant');
  const scheduledTime = String(order.scheduled_time ?? '');
  const notes = String(order.notes ?? '');
  const totalAmount = Number(order.total_amount ?? 0);
  const items = order.items ?? [];
  const courier = order.courier ?? null;
  const logs = order.logs ?? [];

  const steps = [
    { index: 0, label: 'Dibuat', Icon: Receipt },
    { index: 1, label: 'Disiapkan', Icon: Package },
    { index: 2, label: 'Dikirim', Icon: Truck },
    { index: 3, label: 'Diterima', Icon: CheckCircle2 },
  ];

  return (
    <>
      {/* 1. Card Step Timeline Progress */}
      <div className="p-5 rounded-2xl bg-white border border-[#D9D9D9]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-black/50 tracking-[0.5px]">
            STATUS PESANAN
          </span>
          <button
            type="button"
            onClick={() => void onCopy(orderCode, 'Kode pesanan disalin')}
            className="flex items-center gap-1 font-inter text-xs font-bold text-[#0EA5E9] hover:underline"
          >
            <span>{orderCode}</span>
            <Copy className="w-3 h-3" />
          </button>
        </div>

        <div className="mt-5 flex items-start justify-between">
          {steps.map((st, idx) => {
            const isCompleted = currentStep >= 0 && st.index <= currentStep;
            const isCurrent = currentStep >= 0 && st.index === currentStep;
            const lineCompleted = currentStep >= 0 && st.index < currentStep;
            const StepIcon = st.Icon;

            return (
              <div key={st.label} className="flex items-start flex-1 last:flex-none">
                <div className="flex flex-col items-center w-14">
                  <div
                    className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all ${
                      isCompleted
                        ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white'
                        : 'bg-white border-[#D9D9D9] text-black/50'
                    } ${isCurrent ? 'shadow-[0_0_8px_rgba(14,165,233,0.45)]' : ''}`}
                  >
                    <StepIcon className="w-4 h-4" />
                  </div>
                  <span
                    className={`mt-1.5 text-[10px] text-center ${
                      isCurrent ? 'font-bold text-black' : 'text-black/50'
                    } ${isCompleted ? 'text-black' : ''}`}
                  >
                    {st.label}
                  </span>
                </div>

                {idx < steps.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mt-[17px] mx-1 ${
                      lineCompleted ? 'bg-[#0EA5E9]' : 'bg-[#D9D9D9]'
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Banner Status Pengiriman Utama */}
      <StatusBanner
        currentStep={currentStep}
        paymentStatus={paymentStatus}
        isCancelled={isCancelled}
        courier={courier}
      />

      {/* 3. Info Driver & Kontak */}
      {!isCancelled && (
        <section>
          <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px] mb-2.5">
            INFORMASI DRIVER &amp; BANTUAN
          </h2>

          {courier ? (
            <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9] flex items-center gap-3">
              <div className="w-[46px] h-[46px] rounded-full bg-[#0EA5E9] text-white font-bold flex items-center justify-center shrink-0">
                {getInitials(courier.name || 'Kurir Kube', 'KR')}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[13px] font-bold text-black truncate">
                    {courier.name || 'Kurir Kube'}
                  </span>
                  <BadgeCheck className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                </div>
                <p className="mt-0.5 text-[11px] text-black/50 truncate">
                  {courier.license_plate
                    ? `${courier.vehicle_type} - ${courier.license_plate}`
                    : courier.vehicle_type}
                </p>
              </div>

              {courier.phone && (
                <button
                  type="button"
                  onClick={() =>
                    void onCopy(
                      courier.phone,
                      `Nomor kurir (${courier.phone}) disalin`,
                    )
                  }
                  title="Salin nomor kurir"
                  aria-label="Salin nomor kurir"
                  className="p-2 rounded-full border border-[#0EA5E9] text-[#0EA5E9] hover:bg-[#E0F2FE]/40 shrink-0"
                >
                  <Phone className="w-[18px] h-[18px]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  const vehicleLabel = courier.license_plate
                    ? `${courier.vehicle_type} - ${courier.license_plate}`
                    : courier.vehicle_type;
                  onOpenChat({
                    orderId: orderIdInt,
                    orderCode,
                    roomType: 'order_chat',
                    recipientName: courier.name || 'Kurir Kube',
                    recipientSubtitle: vehicleLabel,
                    courierUserId: courier.id || null,
                    isOrderClosed,
                  });
                }}
                title="Chat Kurir"
                aria-label="Chat Kurir"
                className="p-2 rounded-full bg-[#10B981] text-white hover:bg-[#059669] shrink-0"
              >
                <MessageCircle className="w-[18px] h-[18px]" />
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9] flex items-center gap-3">
              <div className="p-2.5 rounded-full bg-[#E0F2FE] text-[#0EA5E9] shrink-0">
                <UserSearch className="w-[22px] h-[22px]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-bold text-black">
                  Menunggu Penugasan Kurir
                </div>
                <p className="mt-0.5 text-[11px] text-black/50">
                  {currentStep === 0
                    ? 'Pesanan sedang menunggu konfirmasi pabrik.'
                    : 'Admin sedang menyiapkan armada pengantar untuk pesanan ini.'}
                </p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              onOpenChat({
                orderId: orderIdInt,
                orderCode,
                roomType: 'consumer_admin',
                recipientName: 'Admin Kube',
                recipientSubtitle: 'Layanan Pelanggan & Konfirmasi',
                courierUserId: courier?.id || null,
                isOrderClosed,
              })
            }
            className="mt-2.5 w-full h-11 rounded-xl bg-white border border-[#0EA5E9] text-[13px] font-bold text-[#0EA5E9] hover:bg-[#E0F2FE]/35 flex items-center justify-center gap-2 transition-colors"
          >
            <Headphones className="w-[19px] h-[19px]" />
            <span>Chat Admin Kube</span>
          </button>
        </section>
      )}

      {/* 4. Detail Rincian Barang & Alamat Tujuan */}
      <section>
        <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px] mb-2.5">
          RINCIAN PENGIRIMAN &amp; PRODUK
        </h2>

        <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9]">
          <div className="flex items-start gap-3">
            <MapPin className="w-[22px] h-[22px] text-[#0EA5E9] shrink-0 mt-0.5" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold text-black">
                {deliveryType === 'scheduled'
                  ? `Pengiriman Terjadwal (${scheduledTime})`
                  : 'Pengiriman Instan'}
              </div>
              <p className="mt-0.5 text-[11px] text-black/50 leading-relaxed">
                {deliveryAddress}
              </p>
            </div>
          </div>

          <div className="my-3.5 border-t border-[#D9D9D9]" />

          {items.length === 0 ? (
            <p className="text-xs text-black/50">Rincian produk tidak tersedia.</p>
          ) : (
            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const prodName = item.products?.name ?? 'Es Kristal';
                const qty = Number(item.quantity ?? 0);
                const unitWeight = Number(
                  item.products?.unit_weight_kg ??
                    item.products?.unit_weight ??
                    item.unit_weight ??
                    1,
                );
                const totalWeightKg = qty * unitWeight;
                const subtotal = Number(item.subtotal ?? 0);

                return (
                  <div key={String(item.id ?? idx)} className="flex items-center gap-2.5">
                    <Snowflake className="w-[18px] h-[18px] text-[#0EA5E9] shrink-0" />
                    <span className="flex-1 text-xs font-semibold text-black">
                      {prodName} ({qty} Sak • {formatWeightKg(totalWeightKg)})
                    </span>
                    <span className="font-inter text-xs font-bold text-black shrink-0">
                      Rp {formatRupiah(subtotal)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="my-3 border-t border-[#D9D9D9]" />

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-black/70">Total Pembayaran</span>
            <span className="font-inter text-sm font-bold text-[#0EA5E9]">
              Rp {formatRupiah(totalAmount)}
            </span>
          </div>

          {notes.trim() && (
            <div className="mt-3 p-2.5 rounded-lg bg-[#F8FAFC] text-[11px] italic text-black/70">
              Catatan: {notes}
            </div>
          )}
        </div>
      </section>

      {/* Riwayat Log Perjalanan */}
      {logs.length > 0 && (
        <section>
          <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px] mb-2.5">
            RIWAYAT PERJALANAN
          </h2>
          <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9] space-y-2.5">
            {logs.map((lg, idx) => {
              const desc = String(
                lg.notes ??
                  lg.description ??
                  lg.status ??
                  'Pembaruan status pengiriman',
              );
              return (
                <div key={String(lg.id ?? idx)} className="flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#0EA5E9] mt-1.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-black">{desc}</div>
                    <div className="text-[10px] text-black/50">
                      {formatDateTimeWib(lg.created_at)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. CTA Dinamis */}
      {currentStep === 2 && (
        <button
          type="button"
          disabled={isUpdatingStatus}
          onClick={() => void onConfirmReceived(order)}
          className="w-full h-12 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
        >
          {isUpdatingStatus ? (
            <Loader2 className="w-[18px] h-[18px] animate-spin" />
          ) : (
            <CheckCircle2 className="w-5 h-5" />
          )}
          <span>Konfirmasi Pesanan Diterima</span>
        </button>
      )}

      {(currentStep === 3 || isCancelled) && (
        <button
          type="button"
          onClick={onGoOrder}
          className="w-full h-12 rounded-xl border border-[#0EA5E9] text-[#0EA5E9] hover:bg-[#E0F2FE]/40 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-5 h-5" />
          <span>Pesan Lagi</span>
        </button>
      )}
    </>
  );
}

function StatusBanner({
  currentStep,
  paymentStatus,
  isCancelled,
  courier,
}: {
  currentStep: number;
  paymentStatus: string;
  isCancelled: boolean;
  courier: CourierInfo | null;
}) {
  if (isCancelled) {
    return (
      <div className="p-4 rounded-2xl bg-red-500/[0.08] border border-red-500/35 flex items-center gap-3.5">
        <div className="p-2.5 rounded-full bg-red-600 text-white shrink-0">
          <XCircle className="w-6 h-6" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-black text-black">Pesanan Dibatalkan</h3>
          <p className="mt-0.5 text-xs font-bold text-red-600">
            Pesanan ini telah dibatalkan. Silakan buat pesanan baru jika diperlukan.
          </p>
        </div>
      </div>
    );
  }

  const isCompleted = currentStep === 3;
  let title = 'Pesanan Sudah Diterima';
  let subtitle = 'Es batu kristal sudah diterima di lokasi tujuan.';
  let IconComp = CheckCircle2;

  if (currentStep === 0) {
    title = 'Pesanan Berhasil Dibuat';
    subtitle =
      paymentStatus === 'unpaid'
        ? 'Menunggu pembayaran / konfirmasi admin Kube.'
        : 'Pesanan masuk antrean persiapan pabrik.';
    IconComp = Receipt;
  } else if (currentStep === 1) {
    title = 'Es Kristal Sedang Disiapkan';
    subtitle = courier
      ? `Kurir ${courier.name} telah ditugaskan & bersiap mengantar.`
      : 'Tim produksi sedang menyiapkan muatan & armada.';
    IconComp = Package;
  } else if (currentStep === 2) {
    title = 'Kurir sedang dalam perjalanan';
    subtitle = 'Armada Kube sedang menuju lokasi pengiriman kamu.';
    IconComp = Truck;
  }

  return (
    <div
      className={`p-4 rounded-2xl border flex items-center gap-3.5 ${
        isCompleted
          ? 'bg-[#D1FAE5] border-[#10B981]'
          : 'bg-[#E0F2FE] border-[#0EA5E9]/30'
      }`}
    >
      <div
        className={`p-2.5 rounded-full text-white shrink-0 ${
          isCompleted ? 'bg-[#10B981]' : 'bg-[#0EA5E9]'
        }`}
      >
        <IconComp className="w-6 h-6" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm font-black text-black">{title}</h3>
        <p
          className={`mt-0.5 text-xs font-bold ${
            isCompleted ? 'text-[#059669]' : 'text-[#0EA5E9]'
          }`}
        >
          {subtitle}
        </p>
      </div>
    </div>
  );
}
