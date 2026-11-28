import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { LocateFixed, Loader2 } from 'lucide-react';
import { useToast } from './ToastProvider';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export const DEFAULT_PURWOKERTO: LatLngPoint = {
  lat: -7.4244,
  lng: 109.2302,
};

export async function reverseGeocodeNominatim(point: LatLngPoint): Promise<string> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6000);
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${point.lat}&lon=${point.lng}&accept-language=id`,
      {
        headers: {
          Accept: 'application/json',
        },
        signal: controller.signal,
      },
    );
    window.clearTimeout(timer);

    if (resp.ok) {
      const data = (await resp.json()) as { display_name?: string };
      const displayName = (data.display_name ?? '').trim();
      if (displayName.length > 0) return displayName;
    }
  } catch {
    // Fallback to coordinate string below
  }
  return `Titik Lokasi (${point.lat.toFixed(5)}, ${point.lng.toFixed(5)})`;
}

interface LeafletMapPickerProps {
  point: LatLngPoint;
  hasPin: boolean;
  heightClassName?: string;
  zoom?: number;
  onChangePoint: (point: LatLngPoint) => void;
  onLocatedGps?: (point: LatLngPoint) => void;
}

export function LeafletMapPicker({
  point,
  hasPin,
  heightClassName = 'h-[200px]',
  zoom = 16,
  onChangePoint,
  onLocatedGps,
}: LeafletMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [point.lat, point.lng],
      zoom,
      zoomControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const redPinIcon = L.divIcon({
      className: 'kube-map-pin',
      html: `<svg width="36" height="36" viewBox="0 0 24 24" fill="#EF4444" stroke="#FFFFFF" stroke-width="1.5" style="filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`,
      iconSize: [36, 36],
      iconAnchor: [18, 34],
    });

    const marker = L.marker([point.lat, point.lng], { icon: redPinIcon }).addTo(map);

    map.on('click', (ev: L.LeafletMouseEvent) => {
      const next = { lat: ev.latlng.lat, lng: ev.latlng.lng };
      marker.setLatLng([next.lat, next.lng]);
      onChangePoint(next);
    });

    mapRef.current = map;
    markerRef.current = marker;

    window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (markerRef.current && mapRef.current) {
      markerRef.current.setLatLng([point.lat, point.lng]);
      mapRef.current.setView([point.lat, point.lng], mapRef.current.getZoom(), {
        animate: true,
      });
    }
  }, [point.lat, point.lng]);

  const handleLocateMe = () => {
    if (isLocating) return;
    if (!navigator.geolocation) {
      showToast('Browser tidak mendukung layanan lokasi GPS.', 'warning');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([next.lat, next.lng]);
          mapRef.current.setView([next.lat, next.lng], 17, { animate: true });
        }
        onChangePoint(next);
        if (onLocatedGps) onLocatedGps(next);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        showToast(
          'Izin lokasi ditolak atau GPS tidak aktif. Ketuk peta untuk menandai titik secara manual.',
          'warning',
        );
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  return (
    <div
      className={`relative w-full ${heightClassName} rounded-[14px] overflow-hidden border border-[#D9D9D9] bg-slate-100`}
    >
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      <div className="absolute top-2.5 left-2.5 z-[400] bg-black/70 text-white text-[10px] font-medium px-2 py-1 rounded-lg pointer-events-none tabular-nums">
        {hasPin
          ? `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`
          : 'Ketuk peta untuk tandai titik'}
      </div>

      <button
        type="button"
        onClick={handleLocateMe}
        disabled={isLocating}
        className="absolute bottom-2.5 right-2.5 z-[400] inline-flex items-center gap-1.5 bg-white text-[#0EA5E9] border border-[#0EA5E9] rounded-full px-3 py-1.5 text-[11px] font-bold shadow-md hover:bg-[#E0F2FE] transition-colors disabled:opacity-60"
      >
        {isLocating ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <LocateFixed className="w-3.5 h-3.5" />
        )}
        <span>{isLocating ? 'Mencari GPS...' : 'Titik Sekarang'}</span>
      </button>
    </div>
  );
}
