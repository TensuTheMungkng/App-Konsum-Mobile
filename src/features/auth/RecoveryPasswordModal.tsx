import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { AuthService } from '../../services/authService';

interface RecoveryPasswordModalProps {
  onCompleted: () => void;
}

export function RecoveryPasswordModal({
  onCompleted,
}: RecoveryPasswordModalProps) {
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [isNewVisible, setIsNewVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.trim().length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }
    if (newPass.trim() !== confirmPass.trim()) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await AuthService.updateNewPassword(newPass);
      onCompleted();
    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg(
        `Gagal memperbarui kata sandi: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-md bg-white rounded-[20px] p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-black">Buat Kata Sandi Baru</h2>
        <p className="mt-1.5 text-xs text-black/50 leading-relaxed">
          Verifikasi tautan pemulihan berhasil. Silakan masukkan kata sandi baru
          untuk akun Anda.
        </p>

        {errorMsg && (
          <div className="mt-3 p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <div>
            <label className="block text-xs font-bold text-black mb-1">
              Kata Sandi Baru
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-black/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={isNewVisible ? 'text' : 'password'}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                onClick={() => setIsNewVisible((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black/50"
              >
                {isNewVisible ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-black mb-1">
              Konfirmasi Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-black/50 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={isConfirmVisible ? 'text' : 'password'}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-[#D9D9D9] rounded-xl focus:outline-none focus:border-[#0EA5E9]"
              />
              <button
                type="button"
                onClick={() => setIsConfirmVisible((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-black/50"
              >
                {isConfirmVisible ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full h-11 rounded-xl bg-[#0EA5E9] text-white text-sm font-bold flex items-center justify-center hover:bg-[#0284C7] transition-colors disabled:opacity-60 mt-2"
          >
            {isSubmitting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              'Simpan Kata Sandi'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
