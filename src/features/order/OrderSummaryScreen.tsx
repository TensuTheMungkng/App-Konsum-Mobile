import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Copy,
  Info,
  Wallet,
  ArrowLeftRight,
  Landmark,
  QrCode,
  Banknote,
  Upload,
  X,
  Loader2,
} from 'lucide-react';
import { formatRupiah } from '../../lib/formatters';
import { OrderService } from '../../services/orderService';
import { useToast } from '../../components/ToastProvider';
import type { OrderSummaryPayload, PaymentMethod } from '../../types/kube';

interface OrderSummaryScreenProps {
  payload: OrderSummaryPayload;
  onBack: () => void;
}

const DEFAULT_QRIS_URL =
  'https://wopqozbstvtuhxkuciun.supabase.co/storage/v1/object/public/qris-kube/qr-kube.png';

function checkIsCod(method: PaymentMethod): boolean {
  const name = (method.name ?? '').toLowerCase();
  const code = (method.code ?? '').toUpperCase();
  return code === 'COD' || name.includes('tunai') || name.includes('cash');
}

function checkIsQris(method: PaymentMethod): boolean {
  const name = (method.name ?? '').toLowerCase();
  const code = (method.code ?? '').toUpperCase();
  return code === 'QRIS' || name.includes('qris');
}

function isTransferMethod(method: PaymentMethod): boolean {
  return !checkIsCod(method) && !checkIsQris(method);
}

export function OrderSummaryScreen({ payload, onBack }: OrderSummaryScreenProps) {
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [currentPaymentMethod, setCurrentPaymentMethod] = useState<PaymentMethod>(
    payload.paymentMethod,
  );
  const [availablePaymentMethods, setAvailablePaymentMethods] = useState<PaymentMethod[]>([]);
  const [isUpdatingPaymentMethod, setIsUpdatingPaymentMethod] = useState(false);
  const [isUpdatingScheme, setIsUpdatingScheme] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const initStatus = (payload.initialPaymentStatus ?? '').toLowerCase().trim();
  const initScheme = (payload.initialPaymentScheme ?? 'full').toLowerCase().trim();

  const [paymentScheme, setPaymentScheme] = useState<'full' | 'dp'>(
    initScheme === 'dp' ? 'dp' : 'full',
  );
  const [isUmkmUser, setIsUmkmUser] = useState<boolean>(
    Boolean(payload.isActiveUmkm) || initScheme === 'dp',
  );
  const [isDpPaid] = useState<boolean>(initStatus === 'dp_paid');
  const [isConfirmed, setIsConfirmed] = useState<boolean>(
    initStatus === 'waiting_verification' || initStatus === 'paid',
  );
  const [dpProofUrl] = useState<string | null>(
    initStatus === 'dp_paid' && payload.initialPaymentProofUrl?.trim()
      ? payload.initialPaymentProofUrl
      : null,
  );
  const [uploadedProofUrl, setUploadedProofUrl] = useState<string | null>(
    initStatus !== 'dp_paid' && payload.initialPaymentProofUrl?.trim()
      ? payload.initialPaymentProofUrl
      : null,
  );

  const [showMethodPicker, setShowMethodPicker] = useState(false);
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!isUmkmUser) {
      void (async () => {
        try {
          const priv = await OrderService.getUserOrderPrivilege();
          if (priv.is_active_umkm) setIsUmkmUser(true);
        } catch {
          // ignore
        }
      })();
    }

    void (async () => {
      try {
        const list = await OrderService.getPaymentMethods();
        setAvailablePaymentMethods(list);
      } catch {
        // ignore
      }
    })();
  }, [isUmkmUser]);

  const dpNominal =
    paymentScheme !== 'dp'
      ? payload.totalAmount
      : payload.initialPaymentScheme === 'dp' && (payload.initialDpAmount ?? 0) > 0
        ? payload.initialDpAmount!
        : Math.round(payload.totalAmount * 0.5);

  const remainingNominal =
    paymentScheme !== 'dp'
      ? 0
      : payload.initialPaymentScheme === 'dp' &&
          (payload.initialRemainingAmount ?? 0) > 0
        ? payload.initialRemainingAmount!
        : payload.totalAmount - dpNominal;

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} berhasil disalin`, 'info');
    } catch {
      showToast(`Gagal menyalin ${label}`, 'error');
    }
  };

  const handleChangeScheme = async (newScheme: 'full' | 'dp') => {
    if (!isUmkmUser || isDpPaid || paymentScheme === newScheme || isUpdatingScheme) {
      return;
    }
    setIsUpdatingScheme(true);

    const nextDp =
      newScheme === 'dp' ? Math.round(payload.totalAmount * 0.5) : payload.totalAmount;
    const nextRemaining = newScheme === 'dp' ? payload.totalAmount - nextDp : 0;

    try {
      let targetMethod = currentPaymentMethod;

      if (newScheme === 'dp' && !isTransferMethod(currentPaymentMethod)) {
        let methods = availablePaymentMethods;
        if (methods.length === 0) {
          methods = await OrderService.getPaymentMethods();
          setAvailablePaymentMethods(methods);
        }
        const transferMethods = methods.filter(isTransferMethod);
        if (transferMethods.length === 0) {
          throw new Error('Metode Transfer Bank belum tersedia untuk pembayaran DP.');
        }
        targetMethod = transferMethods[0];
      }

      if (targetMethod.id !== currentPaymentMethod.id) {
        await OrderService.updateOrderPaymentMethod({
          orderId: payload.dbOrderId,
          paymentMethodId: targetMethod.id,
          paymentScheme: newScheme,
          dpAmount: nextDp,
          remainingAmount: nextRemaining,
        });
      } else {
        await OrderService.updateOrderPaymentScheme({
          orderId: payload.dbOrderId,
          paymentScheme: newScheme,
          dpAmount: nextDp,
          remainingAmount: nextRemaining,
        });
      }

      setCurrentPaymentMethod(targetMethod);
      setPaymentScheme(newScheme);
    } catch (e) {
      showToast(
        e instanceof Error ? e.message.replace(/^Exception:\s*/, '') : String(e),
        'error',
      );
    } finally {
      setIsUpdatingScheme(false);
    }
  };

  const handleChangePaymentMethod = async (newMethod: PaymentMethod) => {
    if (newMethod.id === currentPaymentMethod.id) return;

    if (paymentScheme === 'dp' && !isTransferMethod(newMethod)) {
      showToast(
        'Pembayaran DP / Tempo hanya mendukung metode Transfer Bank.',
        'warning',
      );
      return;
    }

    setIsUpdatingPaymentMethod(true);
    const nextDp =
      paymentScheme === 'dp'
        ? Math.round(payload.totalAmount * 0.5)
        : payload.totalAmount;
    const nextRemaining =
      paymentScheme === 'dp' ? payload.totalAmount - nextDp : 0;

    try {
      await OrderService.updateOrderPaymentMethod({
        orderId: payload.dbOrderId,
        paymentMethodId: newMethod.id,
        paymentScheme,
        dpAmount: nextDp,
        remainingAmount: nextRemaining,
      });
      setCurrentPaymentMethod(newMethod);
      showToast(`Metode pembayaran diubah ke ${newMethod.name}`, 'success');
    } catch (e) {
      showToast(
        `Gagal mengubah metode pembayaran: ${e instanceof Error ? e.message : String(e)}`,
        'error',
      );
    } finally {
      setIsUpdatingPaymentMethod(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsConfirming(true);
    try {
      const proofUrl = await OrderService.uploadPaymentProofAndConfirm({
        orderId: payload.dbOrderId,
        file,
        paymentScheme: isUmkmUser ? paymentScheme : 'full',
        dpAmount: dpNominal,
        remainingAmount: remainingNominal,
      });

      setIsConfirmed(true);
      setUploadedProofUrl(proofUrl);

      showToast(
        isDpPaid
          ? 'Bukti pelunasan sisa 50% berhasil dikirim! Menunggu verifikasi admin.'
          : isUmkmUser && paymentScheme === 'dp'
            ? 'Bukti transfer DP berhasil dikirim! Menunggu verifikasi admin.'
            : 'Bukti pembayaran berhasil dikirim! Menunggu verifikasi admin.',
        'success',
      );
    } catch (err) {
      showToast(
        `Gagal mengunggah bukti pembayaran: ${err instanceof Error ? err.message : String(err)}`,
        'error',
      );
    } finally {
      setIsConfirming(false);
    }
  };

  const payName = currentPaymentMethod.name || 'Tunai';
  const payCode = (currentPaymentMethod.code ?? '').toUpperCase();
  const accountNumber = (currentPaymentMethod.account_number ?? '').trim();
  const accountHolder = (
    currentPaymentMethod.account_name ??
    currentPaymentMethod.account_holder ??
    ''
  ).trim();
  const rawQrisUrl = (currentPaymentMethod.qris_image_url ?? '').trim();
  const qrisUrl =
    rawQrisUrl || (accountNumber.startsWith('http') ? accountNumber : DEFAULT_QRIS_URL);

  const isCod = checkIsCod(currentPaymentMethod);
  const isQris = checkIsQris(currentPaymentMethod);
  const isTransfer =
    !isCod && !isQris && (accountNumber.length > 0 || payCode.includes('TRF'));

  const isPaid = initStatus === 'paid';
  const isDp = !isCod && isUmkmUser && paymentScheme === 'dp';
  const isSettlementStage = isDp && isDpPaid && !isPaid;

  const canChangeScheme = !isPaid && !isDpPaid && !isConfirmed;
  const canChangePaymentMethod = !isPaid && !isConfirmed;

  const headerTitle = isPaid
    ? 'Pembayaran Telah Diverifikasi'
    : isConfirmed
      ? isSettlementStage
        ? 'Bukti Pelunasan Terkirim'
        : isDp
          ? 'Bukti DP Terkirim'
          : 'Bukti Pembayaran Terkirim'
      : isSettlementStage
        ? 'DP 50% Terverifikasi • Selesaikan Pelunasan'
        : 'Pesanan Berhasil Dibuat!';

  const headerSubtitle = isPaid
    ? 'Pesanan kamu sudah terverifikasi lunas dan siap diproses.'
    : isConfirmed
      ? 'Admin Kube sedang memverifikasi bukti transfer kamu.'
      : isSettlementStage
        ? `DP sebesar Rp. ${formatRupiah(dpNominal)} sudah diterima. Silakan lunasi sisa Rp. ${formatRupiah(remainingNominal)}.`
        : isUmkmUser
          ? 'Pilih metode & skema pembayaran (Bayar Penuh atau Tempo DP 50%) di bawah.'
          : 'Pilih atau sesuaikan metode pembayaran di bawah, lalu selesaikan pembayaran.';

  const badgeText = isPaid
    ? 'Terverifikasi Lunas'
    : isConfirmed
      ? 'Menunggu Verifikasi'
      : isSettlementStage
        ? 'DP Lunas • Sisa 50%'
        : isCod
          ? 'Bayar di Tempat'
          : isDp
            ? 'Menunggu DP 50%'
            : 'Menunggu Bayar';

  const badgeClasses =
    isPaid || isConfirmed
      ? 'bg-green-500/10 text-green-700'
      : isSettlementStage
        ? 'bg-[#0EA5E9]/10 text-[#0EA5E9]'
        : 'bg-orange-500/10 text-orange-800';

  const activeTransferNominal = isSettlementStage ? remainingNominal : dpNominal;
  const isDpModePicker = isUmkmUser && paymentScheme === 'dp';
  const filteredMethods = isDpModePicker
    ? availablePaymentMethods.filter(isTransferMethod)
    : availablePaymentMethods;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* AppBar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#D9D9D9]/70 px-4 h-14 flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 text-black hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>
        <h1 className="font-inter text-lg font-bold text-black">
          Ringkasan Pesanan
        </h1>
      </header>

      <div className="flex-1 w-full max-w-3xl mx-auto px-5 pt-5 pb-12 space-y-4">
        {/* Banner Status Atas */}
        <div className="p-4 rounded-2xl bg-[#E0F2FE] border border-[#0EA5E9]/30 flex items-center gap-3.5">
          <div className="p-2.5 rounded-full bg-[#0EA5E9] text-white shrink-0">
            {isPaid || isConfirmed || isDpPaid ? (
              <BadgeCheck className="w-[22px] h-[22px]" />
            ) : (
              <Check className="w-[22px] h-[22px]" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-black">{headerTitle}</h2>
            <p className="mt-0.5 text-[11px] text-black/70">{headerSubtitle}</p>
          </div>
        </div>

        {/* Kartu Kode Pesanan & Rincian Tagihan / DP */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-black/50">Kode Pesanan</span>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${badgeClasses}`}
            >
              {badgeText}
            </span>
          </div>

          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="font-inter text-base font-bold text-[#0EA5E9] truncate">
              {String(payload.orderId)}
            </span>
            <button
              type="button"
              onClick={() =>
                void copyToClipboard(String(payload.orderId), 'Kode pesanan')
              }
              className="flex items-center gap-1 text-xs font-bold text-[#0EA5E9] hover:underline shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin</span>
            </button>
          </div>

          <div className="my-3 border-t border-[#D9D9D9]" />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-black/70">
              Total Pesanan
            </span>
            <span
              className={`font-inter font-bold ${
                isDp ? 'text-[15px] text-black/70' : 'text-lg text-black'
              }`}
            >
              Rp. {formatRupiah(payload.totalAmount)}
            </span>
          </div>

          {isDp && (
            <>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span
                  className={`text-[13px] font-bold ${
                    isDpPaid || isPaid ? 'text-green-700' : 'text-[#0EA5E9]'
                  }`}
                >
                  {isDpPaid || isPaid
                    ? 'Nominal DP (50% Lunas ✓)'
                    : 'Nominal DP (50% Sekarang)'}
                </span>
                <span
                  className={`font-inter text-base font-bold ${
                    isDpPaid || isPaid ? 'text-green-700' : 'text-[#0EA5E9]'
                  }`}
                >
                  Rp. {formatRupiah(dpNominal)}
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span
                  className={
                    isSettlementStage
                      ? 'text-[13px] font-bold text-[#0EA5E9]'
                      : 'text-xs text-black/50'
                  }
                >
                  {isPaid
                    ? 'Sisa Pelunasan (Lunas ✓)'
                    : isSettlementStage
                      ? 'Tagihan Pelunasan (Bayar Sekarang)'
                      : 'Sisa Pelunasan (Saat Tiba)'}
                </span>
                <span
                  className={`font-inter ${
                    isSettlementStage
                      ? 'text-[17px] font-bold text-[#0EA5E9]'
                      : 'text-xs font-semibold text-black/70'
                  }`}
                >
                  Rp. {formatRupiah(remainingNominal)}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Pilihan Skema Pembayaran (Khusus Mitra UMKM) */}
        {isUmkmUser && (
          <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-bold text-black">
                  Skema Pembayaran
                </span>
                <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[9px] font-bold text-[#0EA5E9]">
                  Khusus UMKM
                </span>
              </div>
              {isUpdatingScheme && (
                <Loader2 className="w-3.5 h-3.5 text-[#0EA5E9] animate-spin" />
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!canChangeScheme}
                onClick={() => void handleChangeScheme('full')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  paymentScheme === 'full'
                    ? 'bg-[#E0F2FE]/45 border-[#0EA5E9]'
                    : 'bg-[#F8FAFC] border-[#D9D9D9]'
                } ${!canChangeScheme ? 'opacity-75 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs font-bold ${
                      paymentScheme === 'full' ? 'text-[#0EA5E9]' : 'text-black'
                    }`}
                  >
                    Bayar Penuh
                  </span>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      paymentScheme === 'full'
                        ? 'border-[#0EA5E9]'
                        : 'border-[#D9D9D9]'
                    }`}
                  >
                    {paymentScheme === 'full' && (
                      <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" />
                    )}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-black/70">
                  Rp. {formatRupiah(payload.totalAmount)}
                </div>
              </button>

              <button
                type="button"
                disabled={!canChangeScheme}
                onClick={() => void handleChangeScheme('dp')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  paymentScheme === 'dp'
                    ? 'bg-[#E0F2FE]/45 border-[#0EA5E9]'
                    : 'bg-[#F8FAFC] border-[#D9D9D9]'
                } ${!canChangeScheme ? 'opacity-75 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-xs font-bold ${
                      paymentScheme === 'dp' ? 'text-[#0EA5E9]' : 'text-black'
                    }`}
                  >
                    Tempo (DP 50%)
                  </span>
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      paymentScheme === 'dp'
                        ? 'border-[#0EA5E9]'
                        : 'border-[#D9D9D9]'
                    }`}
                  >
                    {paymentScheme === 'dp' && (
                      <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" />
                    )}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-black/70">
                  DP Rp. {formatRupiah(Math.round(payload.totalAmount * 0.5))}
                </div>
              </button>
            </div>

            {isDp && (
              <div className="mt-2.5 px-2.5 py-2 rounded-[10px] bg-[#F8FAFC] border border-[#D9D9D9] flex items-start gap-2">
                <Info className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
                <p className="text-[11px] text-black/70 leading-snug">
                  {isSettlementStage
                    ? `DP 50% telah diverifikasi. Transfer sisa pelunasan sebesar Rp. ${formatRupiah(remainingNominal)} lalu unggah buktinya di bawah.`
                    : 'Pembayaran DP 50% hanya melalui Transfer Bank, dan sisa 50% dilunasi saat es tiba.'}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Kartu Instruksi & Ubah Metode Pembayaran */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wallet className="w-[18px] h-[18px] text-[#0EA5E9] shrink-0" />
              <span className="text-[13px] font-bold text-black truncate">
                Metode Pembayaran: {payName}
              </span>
            </div>

            {canChangePaymentMethod && (
              <button
                type="button"
                disabled={isUpdatingPaymentMethod}
                onClick={() => setShowMethodPicker(true)}
                className="px-2.5 py-1.5 rounded-lg bg-[#E0F2FE] text-[11px] font-bold text-[#0EA5E9] hover:bg-[#BAE6FD]/60 flex items-center gap-1 shrink-0"
              >
                {isUpdatingPaymentMethod ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <>
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>Ubah</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="mt-3">
            {isCod ? (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D9D9D9] text-xs text-black/70 leading-relaxed">
                Siapkan uang tunai sesuai total tagihan saat kurir Kube tiba di lokasi pengiriman.
              </div>
            ) : isTransfer ? (
              <div className="p-3 rounded-xl bg-[#F8FAFC] border border-[#D9D9D9]">
                <div className="text-[11px] text-black/50">
                  {isSettlementStage
                    ? `Transfer Pelunasan sebesar Rp. ${formatRupiah(activeTransferNominal)} ke:`
                    : isDp
                      ? `Transfer DP sebesar Rp. ${formatRupiah(activeTransferNominal)} ke:`
                      : 'Nomor Rekening Tujuan'}
                </div>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <span className="font-inter text-base font-bold text-black">
                    {accountNumber || '-'}
                  </span>
                  {accountNumber && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyToClipboard(accountNumber, 'Nomor rekening')
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#E0F2FE] text-[11px] font-bold text-[#0EA5E9] hover:bg-[#BAE6FD]/60 shrink-0"
                    >
                      Salin Rekening
                    </button>
                  )}
                </div>
                {accountHolder && (
                  <div className="mt-1.5 text-xs font-semibold text-black/70">
                    a.n. {accountHolder}
                  </div>
                )}
              </div>
            ) : isQris ? (
              <div className="flex flex-col items-center">
                <div className="p-3 rounded-[14px] bg-white border border-[#D9D9D9]">
                  <img
                    src={qrisUrl}
                    alt="QRIS Kube"
                    className="w-[210px] h-[210px] object-contain rounded-lg"
                  />
                </div>
                <p className="mt-2.5 text-[11px] text-black/50 text-center">
                  Scan kode QRIS di atas lalu unggah bukti bayar
                </p>
              </div>
            ) : null}
          </div>

          {/* Preview Bukti DP Terverifikasi */}
          {dpProofUrl && (
            <div className="mt-3.5 pt-3 border-t border-[#D9D9D9] flex items-center justify-between">
              <span className="text-xs font-semibold text-green-600">
                Bukti DP 50% (Terverifikasi ✓)
              </span>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(dpProofUrl)}
                className="text-[11px] font-bold text-[#0EA5E9] hover:underline"
              >
                Lihat Bukti DP
              </button>
            </div>
          )}

          {/* Preview Bukti Transfer yang baru diunggah */}
          {uploadedProofUrl && (
            <div className="mt-3.5 pt-3 border-t border-[#D9D9D9]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-black/70">
                  {isSettlementStage
                    ? 'Bukti Pelunasan Terunggah'
                    : isDp
                      ? 'Bukti Transfer DP Terunggah'
                      : 'Bukti Transfer Terunggah'}
                </span>
                <button
                  type="button"
                  onClick={() => setPreviewImageUrl(uploadedProofUrl)}
                  className="text-[11px] font-bold text-[#0EA5E9] hover:underline"
                >
                  Perbesar Foto
                </button>
              </div>
              <button
                type="button"
                onClick={() => setPreviewImageUrl(uploadedProofUrl)}
                className="w-full block rounded-[10px] overflow-hidden border border-[#D9D9D9]"
              >
                <img
                  src={uploadedProofUrl}
                  alt="Bukti Pembayaran"
                  className="w-full h-36 object-cover"
                />
              </button>
            </div>
          )}

          {/* Tombol Upload Bukti Pembayaran / Pelunasan */}
          {!isCod && !isConfirmed && !isPaid && (
            <div className="mt-3.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={isConfirming}
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-11 rounded-[10px] border border-[#0EA5E9] text-xs font-bold text-[#0EA5E9] hover:bg-[#E0F2FE]/40 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {isConfirming ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Mengunggah Bukti...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-[18px] h-[18px]" />
                    <span>
                      {isSettlementStage
                        ? `Upload Bukti Pelunasan (Rp. ${formatRupiah(remainingNominal)})`
                        : isDp
                          ? `Upload Bukti DP (Rp. ${formatRupiah(dpNominal)})`
                          : 'Saya Sudah Bayar (Upload Bukti)'}
                    </span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Kartu Rincian Pengiriman & Item */}
        <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9]">
          <h3 className="text-[13px] font-bold text-black">Detail Pengiriman</h3>
          <div className="mt-2.5 space-y-1.5 text-xs">
            <DetailRow label="Penerima" value={payload.ordererInfo} />
            <DetailRow label="Tujuan" value={payload.outletName} />
            <DetailRow label="Alamat" value={payload.outletAddress} />
            <DetailRow label="Jadwal" value={payload.deliveryScheduleLabel} />
            {payload.notes && payload.notes.trim() && (
              <DetailRow label="Catatan" value={payload.notes.trim()} />
            )}
          </div>

          <div className="my-3 border-t border-[#D9D9D9]" />

          <h3 className="text-[13px] font-bold text-black">Rincian Produk</h3>
          <div className="mt-2.5 space-y-2">
            {payload.orderedItems.map((item, idx) => (
              <div
                key={`${item.name}-${idx}`}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-black/70">
                  {item.name} ({item.quantity} Sak · {item.quantity} Kg)
                </span>
                <span className="font-semibold text-black shrink-0">
                  Rp. {formatRupiah(item.subtotal)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tombol Selesai & Kembali */}
        <button
          type="button"
          onClick={onBack}
          className="w-full h-12 rounded-xl bg-[#0EA5E9] hover:bg-[#0284C7] font-inter text-sm font-bold text-white transition-colors"
        >
          Selesai &amp; Kembali
        </button>
      </div>

      {/* Payment Method Picker Modal */}
      {showMethodPicker && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-0 md:p-4">
          <div className="w-full max-w-lg bg-white rounded-t-[20px] md:rounded-[20px] p-5 max-h-[75vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-inter text-base font-bold text-black">
                  Pilih Metode Pembayaran
                </h3>
                <p className="text-xs text-black/50 mt-0.5">
                  {isDpModePicker
                    ? 'Skema Tempo (DP 50%) hanya tersedia melalui Transfer Bank.'
                    : 'Pilih metode pembayaran yang paling nyaman untuk pesanan ini.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMethodPicker(false)}
                className="p-1.5 text-black/50 hover:text-black rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
              {filteredMethods.map((method) => {
                const isSelected = method.id === currentPaymentMethod.id;
                const mCode = (method.code ?? '').toUpperCase();
                const mName = method.name || '';
                const accNum = (method.account_number ?? '').trim();

                let subtitle = accNum ? `No. Rek: ${accNum}` : 'Transfer Bank';
                let IconComp = Landmark;
                if (mCode === 'COD' || mName.toLowerCase().includes('tunai')) {
                  IconComp = Banknote;
                  subtitle = 'Bayar langsung ke kurir saat es tiba';
                } else if (mCode === 'QRIS' || mName.toLowerCase().includes('qris')) {
                  IconComp = QrCode;
                  subtitle = 'Scan QRIS semua e-wallet & mobile banking';
                }

                return (
                  <button
                    key={String(method.id)}
                    type="button"
                    onClick={() => {
                      setShowMethodPicker(false);
                      void handleChangePaymentMethod(method);
                    }}
                    className={`w-full p-3.5 rounded-[14px] border flex items-center gap-3 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#E0F2FE]/45 border-[#0EA5E9]'
                        : 'bg-[#F8FAFC] border-[#D9D9D9] hover:border-[#0EA5E9]/40'
                    }`}
                  >
                    <div className="p-2 rounded-[10px] bg-white shrink-0">
                      <IconComp className="w-[22px] h-[22px] text-[#0EA5E9]" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-bold text-black">{mName}</div>
                      <div className="mt-0.5 text-[11px] text-black/50">{subtitle}</div>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected ? 'border-[#0EA5E9]' : 'border-[#D9D9D9]'
                      }`}
                    >
                      {isSelected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-[#0EA5E9]" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Full Proof Image Zoom Modal */}
      {previewImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImageUrl(null)}
        >
          <div
            className="relative max-w-2xl w-full flex justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewImageUrl}
              alt="Preview Bukti Pembayaran"
              className="max-h-[85vh] max-w-full rounded-2xl object-contain bg-white"
            />
            <button
              type="button"
              onClick={() => setPreviewImageUrl(null)}
              className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black"
              aria-label="Tutup gambar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-20 shrink-0 text-black/50">{label}</span>
      <span className="flex-1 font-semibold text-black break-words">{value}</span>
    </div>
  );
}
