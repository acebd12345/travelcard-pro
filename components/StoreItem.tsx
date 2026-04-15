import React from 'react';
import { Store, QuotaType } from '../types';
import { MapPin, Phone, ExternalLink, ShieldAlert, Star, Info, Navigation } from 'lucide-react';

interface Props {
  store: Store;
  distance?: number; // Distance in kilometers
}

const StoreItem: React.FC<Props> = ({ store, distance }) => {
  return (
    <article className="bg-white rounded-xl shadow-sm p-4 mb-3 border border-gray-100 transition-all hover:shadow-md">
      <div className="flex justify-between items-start">
        {/* Store Info Header */}
        <div>
          <h3 className="font-bold text-gray-800 text-lg flex items-center">
            {store.name}
          </h3>
          <div className="flex items-center mt-1 space-x-2 flex-wrap gap-y-1">
            <span className="flex items-center text-yellow-500 text-sm font-medium" aria-label={`評分 ${store.rating} 顆星`}>
               <Star size={14} className="fill-current mr-1" aria-hidden="true" /> 
               {store.rating}
               {store.ratingLevel && <span className="text-xs text-gray-500 ml-1">({store.ratingLevel})</span>}
            </span>
            
            {store.price && (
              <>
                 <span className="text-gray-300" aria-hidden="true">|</span>
                 <span className="text-sm text-green-600 font-medium flex items-center">
                    {store.price}
                 </span>
              </>
            )}

            <span className="text-gray-300" aria-hidden="true">|</span>
            <span className="text-sm text-gray-500">{store.category}</span>
            {distance !== undefined && (
              <>
                <span className="text-gray-300" aria-hidden="true">|</span>
                <span className="flex items-center text-blue-600 text-sm font-medium" aria-label={`距離 ${distance < 1 ? (distance * 1000).toFixed(0) + '公尺' : distance.toFixed(1) + '公里'}`}>
                  <Navigation size={12} className="mr-1" aria-hidden="true" />
                  {distance < 1 
                    ? `${(distance * 1000).toFixed(0)}m` 
                    : `${distance.toFixed(1)}km`}
                </span>
              </>
            )}
          </div>
        </div>
        {/* Quota Tags */}
        <div className="flex flex-col items-end space-y-1" aria-label="額度類型">
          {store.quotaType.includes(QuotaType.TOURISM) && (
            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full font-medium">
              觀光額度
            </span>
          )}
          {store.quotaType.includes(QuotaType.GENERAL) && (
            <span className="bg-emerald-100 text-emerald-800 text-xs px-2 py-0.5 rounded-full font-medium">
              自行運用
            </span>
          )}
        </div>
      </div>

      {/* Address & Phone */}
      {/* SECURITY: External links use rel="noopener noreferrer" to prevent tabnabbing */}
      <div className="mt-3 space-y-2">
        <div className="flex items-start text-gray-600 text-sm">
          <MapPin size={16} className="mr-2 mt-0.5 flex-shrink-0" aria-hidden="true" />
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.name + ' ' + store.address)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline hover:text-blue-600"
            aria-label={`地址：${store.address}`}
          >
            {store.address}
          </a>
        </div>
        <div className="flex items-center text-gray-600 text-sm">
          <Phone size={16} className="mr-2 flex-shrink-0" aria-hidden="true" />
          <a href={`tel:${store.phone}`} className="hover:underline hover:text-blue-600" aria-label={`電話：${store.phone}`}>{store.phone}</a>
        </div>
      </div>

      {store.description && (
        <div className="mt-3 text-sm text-gray-600 bg-gray-50 p-2 rounded-lg flex items-start">
           <Info size={14} className="mr-2 mt-0.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
           <p className="line-clamp-3">{store.description}</p>
        </div>
      )}

      {store.warnings && (
        <div className="mt-3 bg-red-50 text-red-700 text-xs p-2 rounded-lg flex items-start" role="alert">
          <ShieldAlert size={14} className="mr-1.5 mt-0.5 flex-shrink-0" aria-hidden="true" />
          {store.warnings}
        </div>
      )}

      <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center">
        <div className="flex space-x-1 flex-wrap gap-y-1" role="list">
            {store.tags.map(tag => (
                <span key={tag} className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded" role="listitem">#{tag}</span>
            ))}
        </div>
        <div className="flex space-x-2 ml-2">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${store.lat},${store.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center bg-blue-600 text-white text-sm px-3 py-2 rounded-lg font-medium shadow-sm active:scale-95 transition-transform whitespace-nowrap"
          >
            <Navigation size={14} className="mr-1" aria-hidden="true" />
            導航
          </a>
          <a
            href={store.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center bg-gray-100 text-gray-800 text-sm px-3 py-2 rounded-lg font-medium shadow-sm active:scale-95 transition-transform whitespace-nowrap"
          >
            {store.category === 'HOTEL' ? '官網訂房' : '搜尋店家'}
            <ExternalLink size={14} className="ml-1" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
};

export default StoreItem;