import React, { useState } from 'react';
import {
  ArrowLeft,
  User,
  Store,
  Mail,
  Phone,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  BadgeCheck,
  Maximize2,
  X,
} from 'lucide-react';
import { AuthService } from '../../services/authService';
import {
  DEFAULT_PURWOKERTO,
  LeafletMapPicker,
  type LatLngPoint,
  reverseGeocodeNominatim,
} from '../../components/LeafletMapPicker';
import { useToast } from '../../components/ToastProvider';

interface RegisterScreenProps {
  onBack?: () => void;
  onGoLogin: () => void;
}

export function RegisterScreen({ onBack, onGoLogin }: RegisterScreenProps) {
  const { showToast } = useToast();

  const [isUmkm, setIsUmkm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  const [isAgreed, setIsAgreed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [selectedPoint, setSelectedPoint] =
    useState<LatLngPoint>(DEFAULT_PURWOKERTO);
  const [hasPinCoordinate, setHasPinCoordinate] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);

  const [showFullMapModal, setShowFullMapModal] = useState(false);
  const [modalTempPoint, setModalTempPoint] =
    useState<LatLngPoint>(DEFAULT_PURWOKERTO);
  const [modalTempHasPin, setModalTempHasPin] = useState(false);

  const handleMapPointChanged = async (pt: LatLngPoint) => {
    setSelectedPoint(pt);
    setHasPinCoordinate(true);
    setIsReverseGeocoding(true);
    const resolved = await reverseGeocodeNominatim(pt);
    setAddress(resolved);
    setIsReverseGeocoding(false);
  };

  const openFullMapModal = () => {
    setModalTempPoint(selectedPoint);
    setModalTempHasPin(hasPinCoordinate);
    setShowFullMapModal(true);
  };

  const confirmFullMapPoint = async () => {
    setSelectedPoint(modalTempPoint);
    setHasPinCoordinate(true);
    setShowFullMapModal(false);
    setIsReverseGeocoding(true);
    const resolved = await reverseGeocodeNominatim(modalTempPoint);
    setAddress(resolved);
    setIsReverseGeocoding(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (!cleanName || !cleanEmail || !cleanPhone || !cleanAddress || !password) {
      showToast('Semua kolom wajib diisi!', 'error');
      return;
    }
    if (cleanPhone.length < 9) {
      showToast('Masukkan nomor HP / WhatsApp yang valid.', 'error');
      return;
    }
    if (password.length < 6) {
      showToast('Kata sandi minimal 6 karakter.', 'error');
      return;
    }
    if (password !== confirmPassword) {
      showToast('Konfirmasi kata sandi tidak cocok.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await AuthService.registerAccount({
        isUmkm,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        address: cleanAddress,
        latitude: hasPinCoordinate ? selectedPoint.lat : null,
        longitude: hasPinCoordinate ? selectedPoint.lng : null,
        password,
      });

      await AuthService.logout();

      showToast(
        isUmkm
          ? 'Pendaftaran Mitra UMKM berhasil! Akun menunggu verifikasi admin untuk tarif khusus.'
          : 'Akun berhasil dibuat! Silakan masuk.',
        'success',
      );
      onGoLogin();
    } catch (err) {
      showToast(
        `Gagal mendaftarkan akun: ${err instanceof Error ? err.message : String(err)}`,
        'error',
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0EA5E9] flex flex-col">
      <div className="px-3 py-3 flex items-center max-w-2xl w-full mx-auto">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="p-2.5 text-white hover:bg-white/10 rounded-full transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="h-10" />
        )}
      </div>

      <div className="flex justify-center mb-6">
        <img
          src="/assets/images/logo-icon.png"
          alt="Logo Kube"
          className="h-15 w-15 object-contain"
        />
      </div>

      <div className="flex-1 w-full max-w-2xl mx-auto bg-white rounded-t-[32px] md:rounded-[32px] md:mb-10 px-6 pt-7 pb-10 shadow-xl">
        <form onSubmit={handleRegister} className="max-w-lg mx-auto">
          <h1 className="font-inter text-2xl font-bold text-black">
            Buat Akun
          </h1>
          <p className="mt-2 text-[13px] text-black/50 leading-relaxed">
            Pilih jenis akun dan lengkapi data pengiriman untuk mulai memesan es
            batu kristal.
          </p>

          {/* Role Selector */}
          <div className="mt-5">
            <label className="block text-xs font-bold text-black mb-2">
              Daftar Sebagai
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setIsUmkm(false)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  !isUmkm
                    ? 'bg-[#E0F2FE] border-[#0EA5E9] ring-1 ring-[#0EA5E9]/40'
                    : 'bg-[#F8FAFC] border-[#D9D9D9]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <User
                    className={`w-5 h-5 ${!isUmkm ? 'text-[#0EA5E9]' : 'text-black/50'}`}
                  />
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      !isUmkm ? 'border-[#0EA5E9]' : 'border-[#D9D9D9]'
                    }`}
                  >
                    {!isUmkm && (
                      <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" />
                    )}
                  </span>
                </div>
                <p
                  className={`mt-2 text-xs font-bold ${
                    !isUmkm ? 'text-[#0EA5E9]' : 'text-black'
                  }`}
                >
                  Konsumen Umum
                </p>
                <p className="mt-0.5 text-[10px] text-black/50">
                  Rumah tangga / acara
                </p>
              </button>

              <button
                type="button"
                onClick={() => setIsUmkm(true)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  isUmkm
                    ? 'bg-[#E0F2FE] border-[#0EA5E9] ring-1 ring-[#0EA5E9]/40'
                    : 'bg-[#F8FAFC] border-[#D9D9D9]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Store
                    className={`w-5 h-5 ${isUmkm ? 'text-[#0EA5E9]' : 'text-black/50'}`}
                  />
                  <span
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                      isUmkm ? 'border-[#0EA5E9]' : 'border-[#D9D9D9]'
                    }`}
                  >
                    {isUmkm && (
                      <span className="w-2 h-2 rounded-full bg-[#0EA5E9]" />
                    )}
                  </span>
                </div>
                <p
                  className={`mt-2 text-xs font-bold ${
                    isUmkm ? 'text-[#0EA5E9]' : 'text-black'
                  }`}
                >
                  Mitra UMKM
                </p>
                <p className="mt-0.5 text-[10px] text-black/50">
                  Kafe, warung &amp; kedai
                </p>
              </button>
            </div>

            {isUmkm && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-[#E0F2FE] border border-[#0EA5E9]/30 flex items-start gap-2">
                <BadgeCheck className="w-4 h-4 text-[#0EA5E9] shrink-0 mt-0.5" />
                <p className="text-[11px] text-[#0EA5E9] leading-snug">
                  Akun Mitra UMKM akan diverifikasi admin untuk mendapatkan harga
                  khusus mitra.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-bold text-black mb-2">
                {isUmkm ? 'Nama Kafe / Usaha' : 'Nama Lengkap'}
              </label>
              <div className="relative">
                {isUmkm ? (
                  <Store className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                ) : (
                  <User className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                )}
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    isUmkm
                      ? 'Contoh: Kopi Senja Purwokerto'
                      : 'Contoh: Rizky Julianto'
                  }
                  className="w-full pl-11 pr-4 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Email
              </label>
              <div className="relative">
                <Mail className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@gmail.com"
                  className="w-full pl-11 pr-4 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Nomor HP / WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full pl-11 pr-4 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            {/* Interactive Map Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-black">
                  {isUmkm
                    ? 'Lokasi & Alamat Outlet'
                    : 'Lokasi & Alamat Pengiriman'}
                </label>
                <button
                  type="button"
                  onClick={openFullMapModal}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0EA5E9] hover:underline"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Perbesar Peta</span>
                </button>
              </div>

              <LeafletMapPicker
                point={selectedPoint}
                hasPin={hasPinCoordinate}
                heightClassName="h-[175px]"
                zoom={15}
                onChangePoint={handleMapPointChanged}
              />

              {isReverseGeocoding && (
                <p className="mt-1.5 text-[11px] text-[#0EA5E9] font-semibold">
                  Mengambil nama jalan dari titik peta...
                </p>
              )}

              <div className="relative mt-2.5">
                <MapPin className="w-5 h-5 text-black/50 absolute left-3.5 top-3.5" />
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Alamat lengkap otomatis terisi dari peta atau ketik manual..."
                  className="w-full pl-11 pr-3 py-2.5 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={isPasswordVisible ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full pl-11 pr-11 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black/50"
                >
                  {isPasswordVisible ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-black mb-2">
                Konfirmasi Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={isConfirmVisible ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full pl-11 pr-11 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setIsConfirmVisible((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black/50"
                >
                  {isConfirmVisible ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-3 py-1 cursor-pointer">
              <input
                type="checkbox"
                checked={isAgreed}
                onChange={(e) => setIsAgreed(e.target.checked)}
                className="w-4 h-4 accent-[#0EA5E9] rounded border-[#D9D9D9]"
              />
              <span className="text-xs text-black/70">
                Saya setuju dengan Syarat &amp; Ketentuan
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={!isAgreed || isLoading}
            className="mt-6 w-full h-12 rounded-xl bg-[#0EA5E9] text-white text-sm font-bold flex items-center justify-center hover:bg-[#0284C7] transition-colors disabled:bg-[#D9D9D9] disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isUmkm ? (
              'Daftar Sebagai Mitra UMKM'
            ) : (
              'Daftar Sekarang'
            )}
          </button>

          <div className="mt-6 flex items-center justify-center gap-1 text-[13px]">
            <span className="text-black/50">Sudah punya akun?</span>
            <button
              type="button"
              onClick={onGoLogin}
              className="font-bold text-[#0EA5E9] hover:underline py-1.5 px-1"
            >
              Masuk
            </button>
          </div>
        </form>
      </div>

      {/* Full Map Picker Modal */}
      {showFullMapModal && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 md:p-4">
          <div className="w-full max-w-xl bg-white rounded-t-[22px] md:rounded-[22px] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="font-inter text-base font-bold text-black">
                  Tentukan Titik Lokasi Pengiriman
                </h2>
                <p className="text-[11px] text-black/50">
                  Ketuk pada peta atau gunakan GPS agar koordinat pengiriman akurat.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowFullMapModal(false)}
                className="p-1.5 text-black/50 hover:text-black rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-3">
              <LeafletMapPicker
                point={modalTempPoint}
                hasPin={modalTempHasPin}
                heightClassName="h-[320px]"
                zoom={16}
                onChangePoint={(p) => {
                  setModalTempPoint(p);
                  setModalTempHasPin(true);
                }}
              />
            </div>

            <button
              type="button"
              onClick={confirmFullMapPoint}
              className="mt-4 w-full h-12 rounded-xl bg-[#0EA5E9] text-white text-sm font-bold hover:bg-[#0284C7] transition-colors"
            >
              Gunakan Titik Lokasi Ini
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
