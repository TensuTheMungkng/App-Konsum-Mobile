export function formatRupiah(amount: number): string {
  const intVal = Math.round(amount || 0);
  return intVal.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatWeightKg(weight: number): string {
  return weight % 1 === 0 ? `${Math.round(weight)} Kg` : `${weight} Kg`;
}

export function getInitials(name: string, fallback = 'MK'): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) {
    return parts[0].slice(0, parts[0].length >= 2 ? 2 : 1).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 4 && hour < 11) return 'Selamat Pagi';
  if (hour >= 11 && hour < 15) return 'Selamat Siang';
  if (hour >= 15 && hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

export function formatOrderDate(isoDate?: string | null): string {
  if (!isoDate) return '-';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '-';

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const orderDay = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());

  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');

  if (orderDay.getTime() === today.getTime()) return `Hari ini, ${hh}.${mm}`;
  if (orderDay.getTime() === yesterday.getTime()) return `Kemarin, ${hh}.${mm}`;
  return `${dt.getDate()}/${dt.getMonth() + 1}/${dt.getFullYear()}, ${hh}.${mm}`;
}

export function formatHistoryDate(isoStr?: string | null): string {
  if (!isoStr) return '-';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = String(dt.getDate()).padStart(2, '0');
  const mon = months[dt.getMonth()];
  const hour = String(dt.getHours()).padStart(2, '0');
  const min = String(dt.getMinutes()).padStart(2, '0');
  return `${day} ${mon} ${dt.getFullYear()}, ${hour}:${min}`;
}

export function formatDateTimeWib(isoStr?: string | null): string {
  if (!isoStr) return '-';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return isoStr;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${dt.getDate()} ${months[dt.getMonth()]} ${dt.getFullYear()}, ${hh}:${mm} WIB`;
}

export function formatTimeOnly(isoStr?: string | null): string {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeAgo(isoStr?: string | null): string {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';

  const diffMs = Date.now() - dt.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Baru saja';
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;

  const day = String(dt.getDate()).padStart(2, '0');
  const month = String(dt.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${dt.getFullYear()}`;
}
