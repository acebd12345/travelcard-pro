import React, { useEffect, useRef, useState } from 'react';
// We import L for types, but at runtime we rely on window.L for global plugins
import { Store, StoreCategory, QuotaType } from '../types';
import { 
  X, 
  Navigation, 
  Phone, 
  MapPin, 
  Star, 
  Info,
  ExternalLink,
  ShieldAlert
} from 'lucide-react';

interface Props {
  stores: Store[];
  userLocation: { lat: number; lng: number } | null;
}

// Declare global L to avoid TS errors
declare global {
  interface Window {
    L: any;
  }
}

const LeafletMap: React.FC<Props> = ({ stores, userLocation }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<any>(null); // MarkerClusterGroup
  const userMarkerRef = useRef<any>(null);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const L = window.L;

    // Default center (Taiwan center roughly) if no user location
    const initialCenter: [number, number] = userLocation 
      ? [userLocation.lat, userLocation.lng] 
      : [23.97565, 120.973882];
    
    const initialZoom = userLocation ? 14 : 8;

    mapRef.current = L.map(mapContainerRef.current, {
      zoomControl: false,
      attributionControl: false
    }).setView(initialCenter, initialZoom);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
      subdomains: 'abcd',
      maxZoom: 19,
    }).addTo(mapRef.current);

    // Initialize MarkerClusterGroup
    if (L.markerClusterGroup) {
      markersRef.current = L.markerClusterGroup({
        maxClusterRadius: 50,
        showCoverageOnHover: false,
        disableClusteringAtZoom: 16
      });
      mapRef.current.addLayer(markersRef.current);
    } else {
      console.warn("MarkerCluster plugin not found, falling back to FeatureGroup");
      markersRef.current = L.featureGroup().addTo(mapRef.current);
    }

    // Map click closes the card
    mapRef.current.on('click', () => {
      setSelectedStore(null);
    });

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  // Handle Stores (Markers)
  // 當店家資料改變時，更新地圖上的標記
  useEffect(() => {
    if (!mapRef.current || !markersRef.current) return;
    const L = window.L;

    markersRef.current.clearLayers();

    stores.forEach(store => {
      let color = '#6b7280'; // gray
      if (store.category === StoreCategory.HOTEL) color = '#2563eb'; // blue
      if (store.category === StoreCategory.RESTAURANT) color = '#f97316'; // orange
      if (store.category === StoreCategory.RETAIL) color = '#10b981'; // green

      // Custom Pin Marker
      // SECURITY NOTE: L.divIcon uses innerHTML.
      // Ensure 'color' variable is derived from trusted sources (StoreCategory enum) to prevent XSS.
      const icon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="
          background-color: ${color};
          width: 30px;
          height: 30px;
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          border: 2px solid white;
          box-shadow: 0 3px 6px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          justify-content: center;
        ">
          <div style="
            width: 8px;
            height: 8px;
            background: white;
            border-radius: 50%;
            transform: rotate(45deg);
          "></div>
        </div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 30], // Tip of the pin
        popupAnchor: [0, -30]
      });

      const marker = L.marker([store.lat, store.lng], { icon });
      
      // On click, show bottom sheet
      marker.on('click', (e: any) => {
        L.DomEvent.stopPropagation(e);
        setSelectedStore(store);
        // Center map slightly above the point to accommodate the card
        const targetLat = store.lat - 0.002; 
        mapRef.current.flyTo([targetLat, store.lng], 16, { duration: 0.5 });
      });

      markersRef.current.addLayer(marker);
    });
  }, [stores]);

  // Handle User Location Updates
  useEffect(() => {
    if (!mapRef.current) return;
    const L = window.L;

    if (userLocation) {
      if (!userMarkerRef.current) {
        const userIcon = L.divIcon({
          className: 'user-location-icon',
          html: '<div class="user-location-pulse"></div>',
          iconSize: [20, 20],
          iconAnchor: [10, 10]
        });
        
        userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], { 
          icon: userIcon,
          zIndexOffset: 1000 
        }).addTo(mapRef.current);
      } else {
        userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
      }

      mapRef.current.flyTo([userLocation.lat, userLocation.lng], 14, {
        duration: 1.5
      });
    } else {
      // If userLocation is null (cleared), remove the marker
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
    }
  }, [userLocation]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <div ref={mapContainerRef} className="w-full h-full z-0" aria-label="地圖" role="application" />
      
      {/* Slide-up Info Card */}
      <div 
        className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl shadow-2xl z-[1001] transition-transform duration-300 ease-in-out transform ${selectedStore ? 'translate-y-0' : 'translate-y-full'}`}
        style={{ maxHeight: '70vh', display: 'flex', flexDirection: 'column' }}
        role="dialog"
        aria-modal="false" // Non-blocking
        aria-labelledby="store-name"
      >
        {selectedStore && (
          <div className="flex flex-col h-full max-h-full">
            {/* Header / Drag Handle */}
            <div 
              className="pt-3 pb-1 flex justify-center flex-shrink-0 cursor-pointer" 
              onClick={() => setSelectedStore(null)}
              role="button"
              tabIndex={0}
              aria-label="關閉資訊卡"
              onKeyDown={(e) => { if(e.key === 'Enter' || e.key === ' ') setSelectedStore(null); }}
            >
               <div className="w-12 h-1.5 bg-gray-200 rounded-full"></div>
            </div>

            {/* Close Button */}
            <button 
              onClick={() => setSelectedStore(null)}
              className="absolute top-4 right-4 p-2 bg-gray-100 rounded-full text-gray-500 hover:bg-gray-200 z-10"
              aria-label="關閉"
            >
              <X size={20} aria-hidden="true" />
            </button>

            {/* Scrollable Content */}
            <div className="p-5 pt-2 overflow-y-auto no-scrollbar">
              <div className="mb-4 pr-8">
                <h2 id="store-name" className="text-xl font-bold text-gray-900 leading-tight mb-1">{selectedStore.name}</h2>
                <div className="flex items-center space-x-2 text-sm flex-wrap gap-y-1">
                   <span className="text-blue-600 font-bold">{selectedStore.category}</span>
                   <span className="text-gray-300" aria-hidden="true">|</span>
                   <span className="flex items-center text-yellow-500 font-bold" aria-label={`評分 ${selectedStore.rating} 顆星`}>
                     <Star size={14} className="fill-current mr-1" aria-hidden="true" /> 
                     {selectedStore.rating}
                     {selectedStore.ratingLevel && <span className="text-xs text-gray-500 ml-1">({selectedStore.ratingLevel})</span>}
                   </span>
                   {selectedStore.price && (
                     <>
                        <span className="text-gray-300" aria-hidden="true">|</span>
                        <span className="text-green-600 font-bold">{selectedStore.price}</span>
                     </>
                   )}
                </div>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-4" role="list">
                 {selectedStore.quotaType.includes(QuotaType.TOURISM) && (
                    <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium" role="listitem">觀光額度</span>
                 )}
                 {selectedStore.quotaType.includes(QuotaType.GENERAL) && (
                    <span className="bg-emerald-100 text-emerald-800 text-xs px-2.5 py-1 rounded-full font-medium" role="listitem">自行運用</span>
                 )}
                 {selectedStore.tags.map(tag => (
                   <span key={tag} className="bg-gray-100 text-gray-600 text-xs px-2.5 py-1 rounded-full" role="listitem">#{tag}</span>
                 ))}
              </div>

              {/* Warnings */}
              {selectedStore.warnings && (
                <div className="mb-4 bg-red-50 text-red-700 text-xs p-3 rounded-lg flex items-start leading-relaxed" role="alert">
                  <ShieldAlert size={16} className="mr-2 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  {selectedStore.warnings}
                </div>
              )}

              {/* Description / Review */}
              {selectedStore.description && (
                <div className="mb-4 bg-gray-50 p-3 rounded-lg border-l-4 border-blue-500 text-sm text-gray-600 leading-relaxed max-h-32 overflow-y-auto">
                   {selectedStore.description}
                </div>
              )}

              {/* Info Lines */}
              <div className="space-y-3 mb-6">
                <div className="flex items-start">
                  <MapPin size={18} className="text-gray-400 mr-3 mt-0.5 flex-shrink-0" aria-hidden="true" />
                  <span className="text-sm text-gray-600">{selectedStore.address}</span>
                </div>
                <div className="flex items-center">
                  <Phone size={18} className="text-gray-400 mr-3 flex-shrink-0" aria-hidden="true" />
                  <a href={`tel:${selectedStore.phone}`} className="text-sm text-blue-600 hover:underline" aria-label={`電話：${selectedStore.phone}`}>{selectedStore.phone}</a>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 mt-auto">
                <a 
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedStore.lat},${selectedStore.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold text-center flex items-center justify-center active:scale-95 transition-transform"
                >
                  <Navigation size={18} className="mr-2" aria-hidden="true" /> 導航
                </a>
                
                {selectedStore.officialUrl && (
                  <a 
                    href={selectedStore.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-gray-100 text-gray-800 py-3 rounded-xl font-bold text-center flex items-center justify-center hover:bg-gray-200 active:scale-95 transition-transform"
                  >
                    <ExternalLink size={18} className="mr-2" aria-hidden="true" /> 
                    {selectedStore.category === 'HOTEL' ? '官網訂房' : '搜尋'}
                  </a>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default LeafletMap;