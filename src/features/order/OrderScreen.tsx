import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Zap,
  BadgeCheck,
  Hourglass,
  MapPin,
  Store,
  ChevronRight,
  User,
  RefreshCw,
  AlertCircle,
  Snowflake,
  Minus,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
} from 'lucide-react';
import { formatRupiah } from '../../lib/formatters';
import { OrderService } from '../../services/orderService';
import { ProfileService } from '../../services/profileService';
import { AddressFormSheet } from '../../components/AddressFormSheet';
import { useToast } from '../../components/ToastProvider';
import type {
  ConsumerAddress,
  OrderPrefill,
  OrderSummaryPayload,
  PaymentMethod,
  Product,
} from '../../types/kube';

interface OrderScreenProps {
  prefill?: OrderPrefill;
  onBack: () => void;
  onOrderCreated: (summary: OrderSummaryPayload) => void;
}

export function OrderScreen({ prefill, onBack, onOrderCreated }: OrderScreenProps) {
  const { showToast } = useToast();

  const [notes, setNotes] = useState(prefill?.initialNotes?.trim() ?? '');
  const [ordererInfo, setOrdererInfo] = useState('Memuat pemesan...');
  const [selectedAddressLabel, setSelectedAddressLabel] = useState('Alamat Utama (Profil)');
  const [selectedAddressText, setSelectedAddressText] = useState('Memuat alamat pengiriman...');
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<ConsumerAddress[]>([]);

  const [isActiveUmkm, setIsActiveUmkm] = useState(false);
  const [isPendingUmkm, setIsPendingUmkm] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [defaultPaymentMethod, setDefaultPaymentMethod] = useState<PaymentMethod | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    if (prefill?.initialQuantities) {
      for (const [k, v] of Object.entries(prefill.initialQuantities)) {
        init[String(k)] = v;
      }
    }
    return init;
  });

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals
  const [showAddressPicker, setShowAddressPicker] = useState(false);
  const [addressFormState, setAddressFormState] = useState<{
    open: boolean;
    existing: ConsumerAddress | null;
    isFirst: boolean;
  }>({ open: false, existing: null, isFirst: false });
  const [addressToDelete, setAddressToDelete] = useState<ConsumerAddress | null>(null);
  const [qtyDialogProduct, setQtyDialogProduct] = useState<{
    id: string;
    name: string;
    stock: number;
    minOrder: number;
    unitWeightKg: number;
  } | null>(null);
  const [qtyInputVal, setQtyInputVal] = useState('');

  const hasValidAddress = useMemo(() => {
    const t = selectedAddressText.trim();
    return (
      savedAddresses.length > 0 &&
      t.length > 0 &&
      !t.startsWith('Alamat belum diatur') &&
      !t.startsWith('Memuat alamat') &&
      !t.startsWith('Gagal memuat')
    );
  }, [savedAddresses.length, selectedAddressText]);

  const hasAnyStockAvailable = useMemo(() => {
    for (const p of products) {
      const stock = Number(p.stock ?? 0);
      const minOrder = OrderService.resolveMinOrderQty(p, isActiveUmkm);
      if (stock >= minOrder && stock > 0) return true;
    }
    return false;
  }, [products, isActiveUmkm]);

  const loadUserAndAddresses = useCallback(async () => {
    let name = 'Mitra Kube';
    let cafeName = '';
    let primaryAddress = '';
    let primaryLat: number | null = null;
    let primaryLng: number | null = null;
    let extraAddresses: Array<Record<string, unknown>> = [];

    try {
      const profileData = await ProfileService.getMitraProfile();
      name = String(profileData.user.name ?? 'Mitra Kube').trim() || 'Mitra Kube';
      cafeName = String(profileData.consumer.cafe_name ?? '').trim();
      primaryAddress = String(profileData.consumer.address ?? '').trim();
      primaryLat =
        profileData.consumer.latitude != null
          ? Number(profileData.consumer.latitude)
          : null;
      primaryLng =
        profileData.consumer.longitude != null
          ? Number(profileData.consumer.longitude)
          : null;
    } catch (e) {
      setSelectedAddressLabel('Mitra Kube');
      setSelectedAddressText(
        `Gagal memuat profil: ${e instanceof Error ? e.message : String(e)}`,
      );
      setOrdererInfo('Pengguna Aktif');
      return;
    }

    try {
      extraAddresses = await OrderService.getConsumerAddresses();
    } catch {
      extraAddresses = [];
    }

    const combined: ConsumerAddress[] = [];
    let matchingPrimaryRow: Record<string, unknown> | null = null;

    if (primaryAddress) {
      for (const item of extraAddresses) {
        if (String(item.address ?? '').trim() === primaryAddress) {
          matchingPrimaryRow = item;
          break;
        }
      }

      const baseLabel = matchingPrimaryRow
        ? String(matchingPrimaryRow.label ?? cafeName).trim()
        : cafeName || 'Outlet Utama';

      combined.push({
        id: matchingPrimaryRow?.id != null ? String(matchingPrimaryRow.id) : null,
        raw_label: baseLabel,
        label: `${baseLabel} (Alamat Utama)`,
        address: primaryAddress,
        latitude:
          matchingPrimaryRow?.latitude != null
            ? Number(matchingPrimaryRow.latitude)
            : primaryLat,
        longitude:
          matchingPrimaryRow?.longitude != null
            ? Number(matchingPrimaryRow.longitude)
            : primaryLng,
        is_primary: true,
      });
    }

    for (const item of extraAddresses) {
      if (
        matchingPrimaryRow &&
        String(item.id ?? '') === String(matchingPrimaryRow.id ?? '')
      ) {
        continue;
      }
      const itemAddress = String(item.address ?? '').trim();
      if (primaryAddress && itemAddress === primaryAddress) continue;
      const lbl = String(item.label ?? 'Alamat Tambahan').trim();
      combined.push({
        id: item.id != null ? String(item.id) : null,
        raw_label: lbl,
        label: lbl,
        address: itemAddress,
        latitude: item.latitude != null ? Number(item.latitude) : null,
        longitude: item.longitude != null ? Number(item.longitude) : null,
        is_primary: false,
      });
    }

    setOrdererInfo(name);
    setSavedAddresses(combined);

    if (combined.length > 0) {
      const targetAddr = prefill?.initialAddress?.trim();
      let chosenIndex = -1;
      if (targetAddr) {
        chosenIndex = combined.findIndex((e) => e.address.trim() === targetAddr);
      }
      if (chosenIndex === -1) {
        chosenIndex = combined.findIndex(
          (e) =>
            (e.id ?? null) === selectedAddressId &&
            e.address === selectedAddressText,
        );
      }
      const chosen = chosenIndex !== -1 ? combined[chosenIndex] : combined[0];
      setSelectedAddressId(chosen.id ?? null);
      setSelectedAddressLabel(chosen.label);
      setSelectedAddressText(chosen.address);
    } else {
      setSelectedAddressId(null);
      setSelectedAddressLabel(cafeName || name);
      setSelectedAddressText('Alamat belum diatur (Ketuk untuk menambah alamat)');
    }
  }, [prefill?.initialAddress, selectedAddressId, selectedAddressText]);

  const loadProducts = useCallback(async (activeUmkmFlag: boolean) => {
    try {
      const list = await OrderService.getProducts();
      setProducts(list);
      setQuantities((prev) => {
        const next: Record<string, number> = { ...prev };
        for (const p of list) {
          const id = String(p.id);
          const stock = Number(p.stock ?? 0);
          const minOrder = OrderService.resolveMinOrderQty(p, activeUmkmFlag);
          const currentQty = next[id] ?? 0;

          if (stock < minOrder || stock <= 0) {
            next[id] = 0;
          } else if (currentQty > stock) {
            next[id] = stock;
          } else if (currentQty > 0 && currentQty < minOrder) {
            next[id] = minOrder;
          } else if (next[id] === undefined) {
            next[id] = 0;
          }
        }
        return next;
      });
    } catch {
      // ignore
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setIsLoadingData(true);
    let umkmFlag = false;
    try {
      const priv = await OrderService.getUserOrderPrivilege();
      umkmFlag = priv.is_active_umkm;
      setIsActiveUmkm(priv.is_active_umkm);
      setIsPendingUmkm(priv.is_pending_umkm);
    } catch {
      // ignore
    }

    await Promise.all([
      loadUserAndAddresses(),
      loadProducts(umkmFlag),
      (async () => {
        try {
          const methods = await OrderService.getPaymentMethods();
          if (methods.length > 0) setDefaultPaymentMethod(methods[0]);
        } catch {
          // ignore
        }
      })(),
    ]);

    setIsLoadingData(false);
  }, [loadProducts, loadUserAndAddresses]);

  useEffect(() => {
    void loadInitialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalBag = useMemo(
    () => Object.values(quantities).reduce((sum, q) => sum + (q || 0), 0),
    [quantities],
  );

  const totalWeightKg = useMemo(() => {
    return products.reduce((sum, p) => {
      const qty = quantities[String(p.id)] ?? 0;
      const weight = Number(p.unit_weight_kg ?? 10);
      return sum + qty * weight;
    }, 0);
  }, [products, quantities]);

  const totalPrice = useMemo(() => {
    return products.reduce((sum, p) => {
      const qty = quantities[String(p.id)] ?? 0;
      const effectivePrice = OrderService.resolveEffectiveUnitPrice(p, isActiveUmkm);
      return sum + qty * effectivePrice;
    }, 0);
  }, [products, quantities, isActiveUmkm]);

  const weightDisplay =
    totalWeightKg % 1 === 0 ? String(Math.round(totalWeightKg)) : totalWeightKg.toFixed(1);

  const openDirectQtyDialog = (p: Product) => {
    const stock = Number(p.stock ?? 0);
    const minOrder = OrderService.resolveMinOrderQty(p, isActiveUmkm);
    if (stock <= 0 || stock < minOrder) return;

    const id = String(p.id);
    const cur = quantities[id] ?? 0;
    setQtyInputVal(cur > 0 ? String(cur) : '');
    setQtyDialogProduct({
      id,
      name: p.name || 'Es Kristal',
      stock,
      minOrder,
      unitWeightKg: Number(p.unit_weight_kg ?? 10),
    });
  };

  const applyDirectQuantity = () => {
    if (!qtyDialogProduct) return;
    const { id, stock, minOrder } = qtyDialogProduct;
    const parsed = Number.parseInt(qtyInputVal.trim(), 10) || 0;
    setQtyDialogProduct(null);

    if (parsed <= 0) {
      setQuantities((prev) => ({ ...prev, [id]: 0 }));
      return;
    }
    if (parsed < minOrder) {
      setQuantities((prev) => ({ ...prev, [id]: minOrder }));
      showToast(
        `Minimal pemesanan mitra UMKM adalah ${minOrder} sak. Jumlah disesuaikan ke ${minOrder} sak.`,
        'warning',
      );
      return;
    }
    if (parsed > stock) {
      setQuantities((prev) => ({ ...prev, [id]: stock }));
      showToast(`Jumlah disesuaikan ke stok maksimal (${stock} sak).`, 'warning');
      return;
    }
    setQuantities((prev) => ({ ...prev, [id]: parsed }));
  };

  const handleOpenAddressPicker = () => {
    if (savedAddresses.length === 0) {
      setAddressFormState({ open: true, existing: null, isFirst: true });
      return;
    }
    setShowAddressPicker(true);
  };

  const handleDeleteAddress = async (item: ConsumerAddress) => {
    setAddressToDelete(null);
    try {
      await OrderService.deleteConsumerAddress({
        addressId: item.id,
        isPrimaryProfile: item.is_primary,
      });
      await loadUserAndAddresses();
      showToast('Alamat berhasil dihapus.', 'success');
    } catch (e) {
      showToast(
        `Gagal menghapus alamat: ${e instanceof Error ? e.message : String(e)}`,
        'error',
      );
    }
  };

  const handleSubmitOrder = async () => {
    if (totalBag <= 0 || isSubmitting || !hasAnyStockAvailable) return;

    if (!hasValidAddress) {
      showToast('Silakan lengkapi alamat pengiriman terlebih dahulu.', 'warning');
      setAddressFormState({ open: true, existing: null, isFirst: true });
      return;
    }

    setIsSubmitting(true);
    try {
      let initialPayment = defaultPaymentMethod;
      if (!initialPayment) {
        const methods = await OrderService.getPaymentMethods();
        if (methods.length > 0) {
          initialPayment = methods[0];
          setDefaultPaymentMethod(initialPayment);
        }
      }

      if (!initialPayment) {
        throw new Error('Metode pembayaran belum tersedia di sistem.');
      }

      const selectedItemsPayload: Array<{ product_id: string | number; quantity: number }> = [];
      const summaryItems: OrderSummaryPayload['orderedItems'] = [];

      for (const p of products) {
        const id = p.id;
        const qty = quantities[String(id)] ?? 0;
        const stock = Number(p.stock ?? 0);
        const minOrder = OrderService.resolveMinOrderQty(p, isActiveUmkm);

        if (qty > 0) {
          if (qty < minOrder) {
            throw new Error(
              `Minimal pemesanan mitra UMKM untuk "${p.name}" adalah ${minOrder} sak.`,
            );
          }
          if (qty > stock) {
            throw new Error(
              `Jumlah "${p.name}" melebihi stok tersisa (${stock} sak).`,
            );
          }
          const effectivePrice = OrderService.resolveEffectiveUnitPrice(p, isActiveUmkm);
          const subtotal = qty * effectivePrice;
          selectedItemsPayload.push({ product_id: id, quantity: qty });
          summaryItems.push({
            name: p.name,
            unit: 'sak',
            quantity: qty,
            price_per_unit: effectivePrice,
            subtotal,
          });
        }
      }

      const notesText = notes.trim();
      const createdOrder = await OrderService.createOrder({
        paymentMethodId: initialPayment.id,
        deliveryAddress: selectedAddressText,
        deliveryAddressId: selectedAddressId,
        deliveryType: 'instant',
        scheduledTime: null,
        totalAmount: totalPrice,
        items: selectedItemsPayload,
        notes: notesText || null,
      });

      const snapshotLabel = selectedAddressLabel;
      const snapshotAddress = selectedAddressText;

      setQuantities((prev) => {
        const reset: Record<string, number> = {};
        for (const k of Object.keys(prev)) reset[k] = 0;
        return reset;
      });
      setNotes('');
      await loadProducts(isActiveUmkm);

      onOrderCreated({
        orderId: (createdOrder.order_code ?? createdOrder.id) as string | number,
        dbOrderId: createdOrder.id as string | number,
        outletName: snapshotLabel,
        outletAddress: snapshotAddress,
        ordererInfo,
        deliveryScheduleLabel: 'Pengiriman Instan (Hari Ini)',
        paymentMethod: { ...initialPayment },
        orderedItems: summaryItems,
        totalAmount: Number(createdOrder.total_amount ?? totalPrice),
        notes: notesText || null,
        isActiveUmkm,
      });
    } catch (e) {
      await loadProducts(isActiveUmkm);
      showToast(
        e instanceof Error ? e.message.replace(/^Exception:\s*/, '') : String(e),
        'error',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const needsAddress = !isLoadingData && !hasValidAddress;
  const allOutOfStock = !isLoadingData && products.length > 0 && !hasAnyStockAvailable;
  const canOrder = totalBag > 0 && !isSubmitting && hasAnyStockAvailable;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      {/* Top AppBar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#D9D9D9]/70 px-4 h-14 flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="p-2 -ml-2 text-black hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-[18px] h-[18px]" />
        </button>
        <h1 className="font-inter text-lg font-bold text-black">Pesanan Baru</h1>
        <button
          type="button"
          onClick={() => void loadInitialData()}
          className="p-2 -mr-2 text-[#0EA5E9] hover:bg-slate-100 rounded-full transition-colors"
          aria-label="Muat ulang"
        >
          <RefreshCw className={`w-4 h-4 ${isLoadingData ? 'animate-spin' : ''}`} />
        </button>
      </header>

      <div className="flex-1 px-5 pt-5 pb-40 md:pb-28 space-y-5">
        {/* Info Layanan Pengiriman Instan */}
        <div className="p-3.5 rounded-[14px] bg-[#E0F2FE]/45 border border-[#0EA5E9]/30 flex items-center gap-3">
          <div className="p-2 rounded-[10px] bg-white shrink-0">
            <Zap className="w-[22px] h-[22px] text-[#0EA5E9]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-inter text-[13px] font-bold text-black">
                Pengiriman Instan
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#0EA5E9] text-[9px] font-bold text-white">
                Hari Ini
              </span>
            </div>
            <p className="mt-1 text-[11px] text-black/70 leading-snug">
              Pesan hari ini langsung diproses dan dikirim hari ini juga ke lokasi outletmu.
            </p>
          </div>
        </div>

        {/* Banner Status Harga & Tempo Khusus UMKM */}
        {!isLoadingData && isActiveUmkm && (
          <div className="px-3.5 py-2.5 rounded-xl bg-[#10B981]/[0.08] border border-[#10B981]/35 flex items-center gap-2.5">
            <BadgeCheck className="w-[18px] h-[18px] text-[#059669] shrink-0" />
            <p className="text-[11px] font-semibold text-[#065F46] leading-snug">
              Akun Mitra UMKM Aktif: Berlaku harga grosir UMKM &amp; opsi pembayaran Tempo (DP 50%).
            </p>
          </div>
        )}
        {!isLoadingData && !isActiveUmkm && isPendingUmkm && (
          <div className="px-3.5 py-2.5 rounded-xl bg-orange-500/[0.08] border border-orange-500/35 flex items-center gap-2.5">
            <Hourglass className="w-[18px] h-[18px] text-orange-800 shrink-0" />
            <p className="text-[11px] font-semibold text-orange-900 leading-snug">
              Akun Mitra UMKM masih menunggu verifikasi admin. Pemesanan saat ini menggunakan harga reguler.
            </p>
          </div>
        )}

        {/* ALAMAT & PEMESAN */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px]">
              ALAMAT &amp; PEMESAN
            </h2>
            <button
              type="button"
              onClick={handleOpenAddressPicker}
              className={`text-[11px] font-bold hover:underline ${
                needsAddress ? 'text-orange-800' : 'text-[#0EA5E9]'
              }`}
            >
              {needsAddress ? '+ Isi Alamat Wajib' : 'Kelola / Ubah Alamat'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleOpenAddressPicker}
            className={`w-full text-left p-3.5 rounded-2xl border transition-colors ${
              needsAddress
                ? 'bg-orange-500/[0.04] border-orange-500'
                : 'bg-white border-[#D9D9D9] hover:border-[#0EA5E9]/50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <MapPin
                className={`w-[22px] h-[22px] shrink-0 ${
                  needsAddress ? 'text-orange-800' : 'text-[#0EA5E9]'
                }`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-bold text-black truncate">
                  {selectedAddressLabel}
                </div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    needsAddress ? 'font-semibold text-orange-800' : 'text-black/50'
                  }`}
                >
                  {selectedAddressText}
                </div>
              </div>
              <ChevronRight
                className={`w-5 h-5 shrink-0 ${
                  needsAddress ? 'text-orange-800' : 'text-black/50'
                }`}
              />
            </div>

            <div className="my-2.5 border-t border-[#D9D9D9]" />

            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-[#0EA5E9] shrink-0" />
              <span className="text-xs text-black/50">Pemesan:</span>
              <span className="text-xs font-bold text-black truncate flex-1">
                {ordererInfo}
              </span>
            </div>
          </button>
        </section>

        {/* KATALOG ES BATU KRISTAL */}
        <section>
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[11px] font-bold text-black/50 tracking-[0.5px]">
              KATALOG ES BATU KRISTAL
            </h2>
            {!isLoadingData && products.length > 0 && (
              <button
                type="button"
                onClick={() => void loadProducts(isActiveUmkm)}
                className="flex items-center gap-1 text-[11px] font-bold text-[#0EA5E9] hover:underline"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Cek Stok</span>
              </button>
            )}
          </div>

          {allOutOfStock && (
            <div className="mb-3 p-3 rounded-xl bg-red-500/[0.08] border border-red-500/35 flex items-center gap-2.5">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
              <p className="text-[11px] font-semibold text-red-600">
                Stok es batu kristal sedang tidak tersedia atau belum mencukupi minimal pemesanan.
              </p>
            </div>
          )}

          {isLoadingData ? (
            <div className="py-8 flex justify-center">
              <Loader2 className="w-6 h-6 text-[#0EA5E9] animate-spin" />
            </div>
          ) : products.length === 0 ? (
            <div className="p-4 rounded-2xl bg-white border border-[#D9D9D9] text-center text-xs text-black/50">
              Belum ada produk es kristal tersedia.
            </div>
          ) : (
            <div className="space-y-3">
              {products.map((p) => {
                const id = String(p.id);
                const name = p.name || 'Es Kristal';
                const regularPrice = Number(p.price ?? 0);
                const umkmPrice = Number(p.umkm_price ?? 0);
                const hasUmkmDiscount =
                  isActiveUmkm && umkmPrice > 0 && umkmPrice !== regularPrice;
                const effectivePrice = OrderService.resolveEffectiveUnitPrice(
                  p,
                  isActiveUmkm,
                );
                const minOrder = OrderService.resolveMinOrderQty(p, isActiveUmkm);
                const unitWeightKg = Number(p.unit_weight_kg ?? 10);
                const weightLabel =
                  unitWeightKg % 1 === 0
                    ? String(Math.round(unitWeightKg))
                    : String(unitWeightKg);
                const stock = Number(p.stock ?? 0);
                const qty = quantities[id] ?? 0;

                const isInsufficientForMin = stock > 0 && stock < minOrder;
                const isOutOfStock = stock <= 0 || isInsufficientForMin;
                const isLowStock = !isOutOfStock && stock <= minOrder + 5;
                const canIncrement = !isOutOfStock && qty < stock;

                const stockBadgeCls = isOutOfStock
                  ? 'bg-red-500/10 text-red-700'
                  : isLowStock
                    ? 'bg-orange-500/15 text-orange-800'
                    : 'bg-[#10B981]/10 text-[#059669]';

                const stockLabel =
                  stock <= 0
                    ? 'Stok Habis'
                    : isInsufficientForMin
                      ? `Stok < Min (${stock}/${minOrder})`
                      : isLowStock
                        ? `Sisa ${stock} sak`
                        : `Stok: ${stock} sak`;

                return (
                  <div
                    key={id}
                    className={`p-3.5 rounded-2xl bg-white border flex items-center gap-3 transition-opacity ${
                      isOutOfStock
                        ? 'opacity-65 border-red-500/30'
                        : 'border-[#D9D9D9]'
                    }`}
                  >
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isOutOfStock ? 'bg-slate-100 text-black/50' : 'bg-[#E0F2FE] text-[#0EA5E9]'
                      }`}
                    >
                      <Snowflake className="w-[26px] h-[26px]" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[13px] font-bold text-black truncate">
                          {name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold shrink-0 ${stockBadgeCls}`}
                        >
                          {stockLabel}
                        </span>
                      </div>

                      {((isActiveUmkm && umkmPrice > 0) || minOrder > 1) && (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {isActiveUmkm && umkmPrice > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[9px] font-bold text-[#0EA5E9]">
                              Harga Mitra UMKM
                            </span>
                          )}
                          {minOrder > 1 && (
                            <span className="px-1.5 py-0.5 rounded bg-orange-500/10 text-[9px] font-bold text-orange-800">
                              Min. {minOrder} sak
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-1">
                        {hasUmkmDiscount && (
                          <div className="text-[10px] line-through text-black/50">
                            Rp. {formatRupiah(regularPrice)}
                          </div>
                        )}
                        <div className="text-xs">
                          <span
                            className={`font-inter text-[13px] font-bold ${
                              isOutOfStock ? 'text-black/50' : 'text-[#0EA5E9]'
                            }`}
                          >
                            Rp. {formatRupiah(effectivePrice)}{' '}
                          </span>
                          <span className="text-[11px] text-black/50">
                            / sak ({weightLabel} kg)
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity Stepper */}
                    <div className="flex items-center shrink-0">
                      <button
                        type="button"
                        disabled={isOutOfStock || qty <= 0}
                        onClick={() => {
                          if (qty <= 0) return;
                          setQuantities((prev) => ({
                            ...prev,
                            [id]: qty <= minOrder ? 0 : qty - 1,
                          }));
                        }}
                        aria-label={`Kurangi ${name}`}
                        className={`p-1.5 rounded-lg transition-colors ${
                          !isOutOfStock && qty > 0
                            ? 'bg-[#E0F2FE] text-black hover:bg-[#BAE6FD]'
                            : 'bg-[#F1F5F9] text-black/40 cursor-not-allowed'
                        }`}
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        disabled={isOutOfStock}
                        onClick={() => openDirectQtyDialog(p)}
                        className={`mx-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border font-inter text-[13px] font-bold min-w-[34px] text-center ${
                          isOutOfStock
                            ? 'border-[#D9D9D9] text-black/50 cursor-not-allowed'
                            : 'border-[#0EA5E9]/45 text-black hover:border-[#0EA5E9]'
                        }`}
                      >
                        {qty}
                      </button>

                      <button
                        type="button"
                        disabled={!canIncrement}
                        onClick={() => {
                          if (!canIncrement) return;
                          if (qty === 0) {
                            setQuantities((prev) => ({ ...prev, [id]: minOrder }));
                            if (minOrder > 1) {
                              showToast(
                                `Minimal pemesanan mitra UMKM untuk ${name} adalah ${minOrder} sak.`,
                                'info',
                              );
                            }
                          } else if (qty < stock) {
                            setQuantities((prev) => ({ ...prev, [id]: qty + 1 }));
                          } else {
                            showToast(
                              `Maksimal pemesanan sesuai sisa stok (${stock} sak).`,
                              'warning',
                            );
                          }
                        }}
                        aria-label={`Tambah ${name}`}
                        className={`p-1.5 rounded-lg text-white transition-colors ${
                          canIncrement
                            ? 'bg-[#0EA5E9] hover:bg-[#0284C7]'
                            : 'bg-[#D9D9D9] cursor-not-allowed'
                        }`}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* CATATAN PENGIRIMAN */}
        <section>
          <label
            htmlFor="order-notes"
            className="block text-[11px] font-bold text-black/50 tracking-[0.5px] mb-2"
          >
            CATATAN PENGIRIMAN (OPSIONAL)
          </label>
          <textarea
            id="order-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misal: Taruh di dalam freezer bagian belakang kafe"
            className="w-full bg-white border border-[#D9D9D9] rounded-xl p-3 text-xs text-black placeholder:text-black/50 focus:outline-none focus:border-[#0EA5E9]"
          />
        </section>
      </div>

      {/* Sticky Footer Bar */}
      <div className="fixed bottom-16 md:bottom-0 left-0 md:left-64 right-0 z-30 bg-white border-t border-[#D9D9D9]/70 shadow-[0_-4px_10px_rgba(0,0,0,0.05)]">
        <div className="max-w-5xl mx-auto px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-black/50 uppercase">
              TOTAL PESANAN ({totalBag} Sak · {weightDisplay} Kg)
            </div>
            <div className="font-inter text-lg font-bold text-black">
              Rp. {formatRupiah(totalPrice)}
            </div>
          </div>

          <button
            type="button"
            disabled={!canOrder}
            onClick={() => void handleSubmitOrder()}
            className={`h-11 px-6 rounded-xl font-bold text-sm text-white flex items-center justify-center transition-colors shrink-0 ${
              canOrder
                ? 'bg-[#0EA5E9] hover:bg-[#0284C7]'
                : 'bg-[#D9D9D9] cursor-not-allowed'
            }`}
          >
            {isSubmitting ? (
              <Loader2 className="w-[18px] h-[18px] animate-spin" />
            ) : allOutOfStock ? (
              'Stok Habis'
            ) : (
              'Pesan'
            )}
          </button>
        </div>
      </div>

      {/* Direct Quantity Modal */}
      {qtyDialogProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl">
            <h3 className="font-inter text-[15px] font-bold text-black">
              Jumlah Pesanan ({qtyDialogProduct.name})
            </h3>
            <p className="mt-2 text-xs text-black/70 leading-relaxed">
              {qtyDialogProduct.minOrder > 1
                ? `Masukkan jumlah sak (1 sak = ${qtyDialogProduct.unitWeightKg % 1 === 0 ? qtyDialogProduct.unitWeightKg : qtyDialogProduct.unitWeightKg} kg, min. ${qtyDialogProduct.minOrder} sak, maks. ${qtyDialogProduct.stock} sak):`
                : `Masukkan jumlah sak yang diinginkan (1 sak = ${qtyDialogProduct.unitWeightKg % 1 === 0 ? qtyDialogProduct.unitWeightKg : qtyDialogProduct.unitWeightKg} kg, maks. ${qtyDialogProduct.stock} sak):`}
            </p>
            <div className="mt-3 relative">
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                value={qtyInputVal}
                onChange={(e) => setQtyInputVal(e.target.value.replace(/\D/g, ''))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') applyDirectQuantity();
                }}
                placeholder={`Contoh: ${qtyDialogProduct.minOrder > 1 ? qtyDialogProduct.minOrder : 20}`}
                className="w-full bg-[#F8FAFC] border border-[#0EA5E9] rounded-xl px-3.5 py-3 pr-12 font-inter text-lg font-bold text-[#0EA5E9] focus:outline-none"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-black/50">
                sak
              </span>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQtyDialogProduct(null)}
                className="px-4 py-2 text-xs font-semibold text-black/50 hover:text-black"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={applyDirectQuantity}
                className="px-4 py-2 rounded-[10px] bg-[#0EA5E9] text-white text-xs font-bold hover:bg-[#0284C7]"
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Address Picker Sheet */}
      {showAddressPicker && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 p-0 md:p-4">
          <div className="w-full max-w-lg bg-white rounded-t-[20px] md:rounded-[20px] p-5 max-h-[85vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-inter text-base font-bold text-black">
                  Pilih atau Kelola Alamat
                </h3>
                <p className="text-xs text-black/50 mt-0.5">
                  Ketuk alamat untuk memilih, atau ubah/hapus alamat yang ada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressPicker(false)}
                className="p-1.5 text-black/50 hover:text-black rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
              {savedAddresses.map((item, index) => {
                const isSelected =
                  (item.id ?? null) === selectedAddressId &&
                  item.address === selectedAddressText;
                const hasCoords = item.latitude != null && item.longitude != null;

                return (
                  <div
                    key={item.id ?? `addr-${index}`}
                    className={`p-3.5 rounded-[14px] border flex items-start gap-2.5 transition-colors ${
                      isSelected
                        ? 'bg-[#E0F2FE]/45 border-[#0EA5E9]'
                        : 'bg-[#F8FAFC] border-[#D9D9D9]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAddressId(item.id ?? null);
                        setSelectedAddressLabel(item.label);
                        setSelectedAddressText(item.address);
                        setShowAddressPicker(false);
                      }}
                      className="flex-1 min-w-0 flex items-start gap-2.5 text-left"
                    >
                      {item.is_primary ? (
                        <Store className="w-[22px] h-[22px] text-[#0EA5E9] shrink-0 mt-0.5" />
                      ) : (
                        <MapPin className="w-[22px] h-[22px] text-[#0EA5E9] shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[13px] font-bold text-black">
                            {item.label}
                          </span>
                          {hasCoords && (
                            <span className="px-1.5 py-0.5 rounded-md bg-[#10B981]/10 text-[9px] font-bold text-[#059669]">
                              Titik GPS
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-black/70 leading-snug">
                          {item.address}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        title="Ubah Alamat"
                        onClick={() => {
                          setShowAddressPicker(false);
                          setAddressFormState({
                            open: true,
                            existing: item,
                            isFirst: false,
                          });
                        }}
                        className="p-1.5 text-[#0EA5E9] hover:bg-white rounded-lg"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Hapus Alamat"
                        onClick={() => {
                          setShowAddressPicker(false);
                          setAddressToDelete(item);
                        }}
                        className="p-1.5 text-red-600 hover:bg-white rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowAddressPicker(false);
                setAddressFormState({ open: true, existing: null, isFirst: false });
              }}
              className="mt-4 w-full h-11 rounded-xl border border-[#0EA5E9] text-[13px] font-bold text-[#0EA5E9] hover:bg-[#E0F2FE]/40 flex items-center justify-center gap-2 transition-colors"
            >
              <MapPin className="w-4 h-4" />
              <span>Tambah Alamat Baru (Titik Peta)</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete Address Confirmation Modal */}
      {addressToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 shadow-2xl">
            <h3 className="text-base font-bold text-black">Hapus Alamat?</h3>
            <p className="mt-2 text-[13px] text-black/70 leading-relaxed">
              {addressToDelete.is_primary
                ? 'Alamat ini adalah alamat utama di Profil kamu. Jika dihapus, alamat di Profil juga akan otomatis diperbarui atau dikosongkan. Lanjutkan?'
                : `Alamat "${addressToDelete.label}" akan dihapus dari daftar alamat tersimpan. Lanjutkan?`}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddressToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-black/50 hover:text-black"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteAddress(addressToDelete)}
                className="px-4 py-2 rounded-[10px] bg-red-600 text-white text-xs font-bold hover:bg-red-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Address Form Sheet */}
      {addressFormState.open && (
        <AddressFormSheet
          existingAddress={addressFormState.existing}
          isFirstAddress={addressFormState.isFirst}
          onClose={() =>
            setAddressFormState({ open: false, existing: null, isFirst: false })
          }
          onSaved={async (saved) => {
            const wasEdit = Boolean(addressFormState.existing);
            setAddressFormState({ open: false, existing: null, isFirst: false });
            setSelectedAddressId(saved.id != null ? String(saved.id) : null);
            setSelectedAddressLabel(String(saved.label ?? 'Alamat Pengiriman'));
            setSelectedAddressText(String(saved.address ?? ''));
            await loadUserAndAddresses();
            showToast(
              wasEdit
                ? 'Alamat berhasil diperbarui!'
                : 'Alamat baru berhasil disimpan & dijadikan alamat utama!',
              'success',
            );
          }}
        />
      )}
    </div>
  );
}
