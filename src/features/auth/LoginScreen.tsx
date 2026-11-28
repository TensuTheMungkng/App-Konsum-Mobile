import React, { useState } from 'react';
import {
  ArrowLeft,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  X,
} from 'lucide-react';
import { AuthService } from '../../services/authService';
import { useToast } from '../../components/ToastProvider';

interface LoginScreenProps {
  onBack?: () => void;
  onGoRegister: () => void;
  onLoginSuccess: () => void;
}

export function LoginScreen({
  onBack,
  onGoRegister,
  onLoginSuccess,
}: LoginScreenProps) {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isRememberMe, setIsRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetError, setResetError] = useState<string | null>(null);
  const [isSendingReset, setIsSendingReset] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      showToast('Email dan kata sandi wajib diisi!', 'error');
      return;
    }

    setIsLoading(true);
    try {
      const res = await AuthService.login({
        email: cleanEmail,
        password: cleanPass,
      });

      if (res.role === 'umkm' && res.account_status === 'pending') {
        showToast(
          'Selamat datang! Akun UMKM Anda masih menunggu verifikasi admin (tarif umum berlaku sementara).',
          'success',
        );
      } else {
        showToast('Selamat datang kembali!', 'success');
      }

      onLoginSuccess();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Gagal terhubung ke server.';
      showToast(`Gagal masuk: ${msg}`, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const openForgotModal = () => {
    setResetEmail(email.trim());
    setResetError(null);
    setShowForgotModal(true);
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = resetEmail.trim();
    if (!target || !target.includes('@')) {
      setResetError('Masukkan alamat email yang valid.');
      return;
    }

    setIsSendingReset(true);
    setResetError(null);
    try {
      await AuthService.sendPasswordResetEmail(target);
      setShowForgotModal(false);
      showToast(
        'Tautan reset kata sandi telah dikirim! Silakan buka email Anda dan klik tautan tersebut.',
        'success',
      );
    } catch (err) {
      setResetError(
        `Gagal mengirim tautan pemulihan: ${err instanceof Error ? err.message : String(err)}`,
      );
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0EA5E9] flex flex-col">
      <div className="px-3 py-4 flex items-center max-w-2xl w-full mx-auto">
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

      <div className="flex justify-center mb-8">
        <img
          src="/assets/images/logo-icon.png"
          alt="Logo Kube"
          className="h-16 w-16 object-contain"
        />
      </div>

      <div className="flex-1 w-full max-w-2xl mx-auto bg-white rounded-t-[32px] md:rounded-[32px] md:mb-10 px-6 pt-8 pb-9 shadow-xl">
        <form onSubmit={handleLogin} className="max-w-md mx-auto">
          <h1 className="font-inter text-2xl font-black text-black">Masuk</h1>
          <p className="mt-2 text-[13px] text-black/50 leading-relaxed">
            Selamat datang kembali! Silakan masukkan detail akun Anda untuk
            melanjutkan.
          </p>

          <div className="mt-6 space-y-4">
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
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={isPasswordVisible ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-11 pr-11 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                />
                <button
                  type="button"
                  onClick={() => setIsPasswordVisible((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-black/50 hover:text-black"
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                >
                  {isPasswordVisible ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRememberMe}
                  onChange={(e) => setIsRememberMe(e.target.checked)}
                  className="w-4 h-4 accent-[#0EA5E9] rounded border-[#D9D9D9]"
                />
                <span className="text-xs text-black/70">Ingat saya</span>
              </label>

              <button
                type="button"
                onClick={openForgotModal}
                className="text-xs font-bold text-[#0EA5E9] hover:underline"
              >
                Lupa Kata Sandi?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="mt-7 w-full h-12 rounded-xl bg-[#0EA5E9] text-white text-sm font-bold flex items-center justify-center hover:bg-[#0284C7] transition-colors disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Masuk'
            )}
          </button>

          <div className="mt-6 flex items-center justify-center gap-1 text-[13px]">
            <span className="text-black/50">Belum punya akun?</span>
            <button
              type="button"
              onClick={onGoRegister}
              className="font-bold text-[#0EA5E9] hover:underline"
            >
              Daftar
            </button>
          </div>
        </form>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 md:p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl md:rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-black">Lupa Kata Sandi</h2>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="p-1.5 text-black/50 hover:text-black rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-black/50 leading-relaxed">
              Masukkan email akun terdaftar Anda. Kami akan mengirimkan tautan
              pemulihan untuk mengatur ulang kata sandi.
            </p>

            {resetError && (
              <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600">
                {resetError}
              </div>
            )}

            <form onSubmit={handleSendReset} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-black mb-2">
                  Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-5 h-5 text-black/50 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="nama@gmail.com"
                    className="w-full pl-11 pr-4 py-3 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSendingReset}
                className="w-full h-12 rounded-xl bg-[#0EA5E9] text-white text-sm font-bold flex items-center justify-center hover:bg-[#0284C7] transition-colors disabled:opacity-60"
              >
                {isSendingReset ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  'Kirim Tautan Pemulihan'
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
