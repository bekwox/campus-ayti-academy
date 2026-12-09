import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { ExternalLink, MapPin, Maximize2, Minimize2, Minus, Navigation, Plus } from 'lucide-react';
import { escapeHtml } from '../utils/sanitize';

interface LeafletMapProps {
  lat: number | null;
  lng: number | null;
  address: string;
  locationVerified?: boolean;
  interactivePick?: boolean;
  onPickCoordinates?: (lat: number, lng: number) => void;
  heightClass?: string;
}

// Regional view focus for Oltinko'l district, Andijan (used strictly as map viewport center when exact entrance coords are pending verification; no entrance marker is claimed)
const OLTINKOL_REGION_VIEW: [number, number] = [40.801, 72.163];

export const LeafletMap: React.FC<LeafletMapProps> = ({
  lat,
  lng,
  address,
  locationVerified = false,
  interactivePick = false,
  onPickCoordinates,
  heightClass = 'h-96',
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPickCoordinates);
  const [isFullscreen, setIsFullscreen] = useState(false);

  onPickRef.current = onPickCoordinates;

  const hasCoords =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng);

  const showVerifiedMarker = hasCoords && (locationVerified || interactivePick);

  useEffect(() => {
    if (!containerRef.current) return;

    const center: [number, number] = hasCoords
      ? [lat as number, lng as number]
      : OLTINKOL_REGION_VIEW;
    const zoom = hasCoords ? 16 : 12;

    if (!mapRef.current) {
      const map = L.map(containerRef.current, {
        center,
        zoom,
        zoomControl: false,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      if (interactivePick) {
        map.on('click', (e: L.LeafletMouseEvent) => {
          onPickRef.current?.(
            Number(e.latlng.lat.toFixed(6)),
            Number(e.latlng.lng.toFixed(6)),
          );
        });
      }

      mapRef.current = map;
    } else {
      mapRef.current.setView(center, zoom);
    }

    if (markerRef.current) {
      markerRef.current.remove();
      markerRef.current = null;
    }

    if (showVerifiedMarker) {
      const customIcon = L.divIcon({
        className: 'campus-custom-marker',
        iconSize: [38, 38],
        iconAnchor: [19, 19],
        popupAnchor: [0, -18],
        html: `
          <div style="position:relative;width:38px;height:38px;display:flex;align-items:center;justify-content:center;">
            <span class="campus-marker-pulse" style="position:absolute;inset:2px;border-radius:9999px;background:rgba(0,229,255,0.35);border:1px solid rgba(0,229,255,0.75);"></span>
            <span style="position:relative;width:18px;height:18px;border-radius:9999px;background:#00E5FF;border:3px solid #071329;box-shadow:0 0 16px #00E5FF,0 0 6px #1677FF;"></span>
          </div>
        `,
      });

      const marker = L.marker([lat as number, lng as number], { icon: customIcon }).addTo(
        mapRef.current,
      );

      const safeAddress = escapeHtml(
        address || 'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.',
      );

      marker.bindPopup(
        `<div style="font-family:system-ui,sans-serif;min-width:210px;padding:2px 0;">
          <div style="font-size:13px;font-weight:800;color:#00E5FF;letter-spacing:0.02em;">CAMPUS AYTI ACADEMY</div>
          <div style="font-size:12px;font-weight:600;color:#FFFFFF;margin-top:3px;">IT ta'lim va zamonaviy texnologiyalar akademiyasi</div>
          <div style="font-size:11px;color:#CBD5E1;margin-top:6px;line-height:1.45;">${safeAddress}</div>
        </div>`,
        { className: 'campus-leaflet-popup' },
      );

      markerRef.current = marker;
    }

    const timer = setTimeout(() => {
      mapRef.current?.invalidateSize();
    }, 180);

    return () => clearTimeout(timer);
  }, [hasCoords, showVerifiedMarker, lat, lng, address, interactivePick, isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
      setTimeout(() => mapRef.current?.invalidateSize(), 150);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      try {
        if (wrapperRef.current?.requestFullscreen) {
          await wrapperRef.current.requestFullscreen();
        }
      } catch {
        // Fallback to fixed viewport expansion inside sandboxed iframes
      }
      setIsFullscreen(true);
    } else {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
      setIsFullscreen(false);
    }
    setTimeout(() => mapRef.current?.invalidateSize(), 180);
  };

  const directionsHref = showVerifiedMarker
    ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        address || "IT Center Oltinko'l, Oltinko'l tumani, Andijon viloyati, O'zbekiston",
      )}`;

  return (
    <div
      ref={wrapperRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-[#050B18] p-4'
          : 'space-y-3'
      }
    >
      <div
        className={`relative overflow-hidden rounded-2xl border border-[#1677FF]/40 bg-[#071329] cyber-glow-border ${
          isFullscreen ? 'flex-1' : heightClass
        }`}
      >
        <div ref={containerRef} className="h-full w-full" />

        {/* Zoom & Fullscreen Controls */}
        <div className="absolute right-3 top-3 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Yaqinlashtirish"
            title="Yaqinlashtirish (+)"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1677FF]/50 bg-[#071329]/90 text-white backdrop-blur-md hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Uzoqlashtirish"
            title="Uzoqlashtirish (-)"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1677FF]/50 bg-[#071329]/90 text-white backdrop-blur-md hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "To'liq ekrandan chiqish" : "To'liq ekran xarita"}
            title={isFullscreen ? "To'liq ekrandan chiqish" : "To'liq ekran xarita"}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1677FF]/50 bg-[#071329]/90 text-white backdrop-blur-md hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>

        {/* Pending Verification Banner when exact entrance coords aren't confirmed yet */}
        {!showVerifiedMarker && !interactivePick && (
          <div className="pointer-events-none absolute bottom-3 left-3 right-14 z-[400] rounded-xl border border-[#00E5FF]/35 bg-[#050B18]/88 p-3.5 text-xs text-slate-200 backdrop-blur-md">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#00E5FF]" />
              <div>
                <p className="font-semibold text-white">
                  CAMPUS AYTI ACADEMY · Joylashuv tasdiqlanishi kutilmoqda
                </p>
                <p className="mt-0.5 text-slate-300">
                  {address || 'IT Center Oltinko‘l, Oltinko‘l tumani, Andijon viloyati, O‘zbekiston.'} — Administrator aniq koordinatalarni tasdiqlagach, kirish nuqtasi markerda ko‘rsatiladi.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {!interactivePick && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-[#1677FF]/30 bg-white dark:bg-[#071329]/90 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">
              CAMPUS AYTI ACADEMY
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
              {showVerifiedMarker
                ? `Tasdiqlangan koordinatalar: ${lat?.toFixed(6)}, ${lng?.toFixed(6)}`
                : "Aniq kirish koordinatalari tasdiqlanishi kutilmoqda"}
            </p>
          </div>
          <a
            href={directionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1677FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#00E5FF] hover:text-[#050B18] transition-colors whitespace-nowrap shrink-0"
          >
            <Navigation className="h-3.5 w-3.5" />
            Xaritada yo‘lni ko‘rish
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};
