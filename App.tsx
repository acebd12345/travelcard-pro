import React, { useState, useEffect, useMemo } from 'react';
import { 
  Compass, 
  CreditCard, 
  Map as MapIcon, 
  User, 
  Plus, 
  MapPin, 
  X, 
  Crosshair, 
  List, 
  Loader2, 
  WifiOff, 
  RefreshCw,
  Filter,
  Star,
  MapPinOff
} from 'lucide-react';
import { QuotaStatus, QuotaType, Store, StoreCategory, Transaction, ViewState } from './types';
import { DEFAULT_QUOTA, FALLBACK_STORES } from './constants';
import QuotaVisualizer from './components/QuotaVisualizer';
import StoreItem from './components/StoreItem';
import LeafletMap from './components/LeafletMap';
import { parquetRead, parquetMetadata } from 'hyparquet';

// Utility for Distance Calculation (Haversine Formula)
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of the earth in km
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

const deg2rad = (deg: number) => deg * (Math.PI / 180);

const App = () => {
  // --- State Management ---
  
  // View State: 控制目前顯示的頁面 (儀表板、探索、個人設定)
  const [view, setView] = useState<ViewState>('DASHBOARD');
  
  // Transaction State: 儲存消費紀錄
  // SECURITY NOTE: Transactions are stored in localStorage which is vulnerable to XSS.
  // Sensitive financial data should essentially be encrypted or stored server-side in a real production app.
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // Quota State: 追蹤國旅卡額度使用情形 (觀光額度 vs 自行運用)
  const [quotaStatus, setQuotaStatus] = useState<QuotaStatus>({
    tourismUsed: 0,
    tourismTotal: DEFAULT_QUOTA.tourismTotal,
    generalUsed: 0,
    generalTotal: DEFAULT_QUOTA.generalTotal
  });

  // Data State: 儲存從 Parquet 檔案讀取的店家資料
  const [stores, setStores] = useState<Store[]>([]);
  const [isStoresLoading, setIsStoresLoading] = useState(true);
  const [isUsingFallbackData, setIsUsingFallbackData] = useState(false);

  // Search & Location State: 搜尋、篩選與定位
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<StoreCategory | 'ALL'>('ALL');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [exploreMode, setExploreMode] = useState<'LIST' | 'MAP'>('LIST');

  // Filter State: 進階篩選條件
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [minRating, setMinRating] = useState<number>(0); // 0 代表不限
  const [maxDistance, setMaxDistance] = useState<number | null>(null); // null 代表不限
  const [selectedPriceLevels, setSelectedPriceLevels] = useState<number[]>([]); // 空陣列代表全部

  // Modal State: 新增消費視窗控制
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [newTxAmount, setNewTxAmount] = useState('');
  const [newTxStore, setNewTxStore] = useState('');
  const [newTxType, setNewTxType] = useState<QuotaType>(QuotaType.TOURISM);

  // --- Effects ---
  useEffect(() => {
    // Initialization: Load transactions from LocalStorage
    // 初始化：從 LocalStorage 讀取歷史消費紀錄
    const savedTx = localStorage.getItem('transactions');
    if (savedTx) {
      try {
        const parsed = JSON.parse(savedTx);
        setTransactions(parsed);
        recalculateQuota(parsed);
      } catch (e) {
        console.error("Failed to parse transactions from local storage", e);
      }
    }

    // Initialization: Fetch Store Data
    // 初始化：讀取店家資料
    fetchStoresData();
  }, []);

  /**
   * Parse Parquet Buffer
   * 解析 Parquet 二進位資料為 Store 物件陣列
   */
  const parseParquetBuffer = (arrayBuffer: ArrayBuffer): Promise<Store[]> => {
    return new Promise((resolve, reject) => {
      try {
        // 1. Get Metadata to find column names
        const metadata = parquetMetadata(arrayBuffer);
        // Ensure we have schema
        if (!metadata.schema || metadata.schema.length < 2) {
             throw new Error("Invalid parquet schema");
        }
        
        // Map indices to column names. 
        // Schema[0] is root. Schema[1...] are columns for flat structure.
        const headers = metadata.schema.slice(1).map((field: any) => field.name);

        parquetRead({
          file: arrayBuffer,
          onComplete: (data: any[][]) => {
            try {
              // Guard clause for empty or malformed parquet data
              if (!data || data.length === 0) {
                  console.warn("Parquet data empty");
                  reject(new Error("Parquet data is empty"));
                  return;
              }

              // Create column name -> index map
              const colIdx: Record<string, number> = {};
              headers.forEach((name: string, i: number) => {
                  colIdx[name] = i;
              });

              const parsedStores: Store[] = [];

              for (let i = 0; i < data.length; i++) {
                 const row = data[i];
                 // Helper to safely get value by column name
                 const getVal = (key: string) => {
                     const idx = colIdx[key];
                     return idx !== undefined ? row[idx] : undefined;
                 };

                 const ind = getVal('ind');
                 const name = getVal('name');
                 const id = getVal('id') || `${name}-${i}`;
                 const city = getVal('city') || '';
                 const district = getVal('district') || '';
                 const addressDetails = getVal('address') || '';
                 const lat = parseFloat(getVal('lat'));
                 const lng = parseFloat(getVal('lng'));
                 const phone = getVal('phone') || '';
                 const description = getVal('review_summary');
                 const ratingStr = getVal('rating') || "0/5";
                 const hidden_tags = getVal('hidden_tags') || "";

                 // New fields
                 const price = getVal('price');
                 const ratingLevel = getVal('rating_level');

                 // Determine Price Level (1-4)
                 let calculatedPriceLevel = 0;
                 if (typeof price === 'string') {
                     // If it contains $, count them
                     if (price.includes('$')) {
                         calculatedPriceLevel = Math.min(price.replace(/[^$]/g, "").length, 4);
                     }
                     // Fallback: simple numeric check if raw data uses "1","2","3"
                     else if (!isNaN(parseInt(price, 10))) {
                         const p = parseInt(price, 10);
                         if (p > 0 && p <= 4) calculatedPriceLevel = p;
                     }
                 }

                 let category = StoreCategory.RETAIL;
                 let quotaType = [QuotaType.GENERAL];
                 let warnings = undefined;

                 if (ind === '旅宿業') {
                  category = StoreCategory.HOTEL;
                  quotaType = [QuotaType.TOURISM];
                  warnings = '請務必使用官網訂房，勿使用 Agoda/Booking 等第三方平台，以免無法核銷。';
                 } else if (ind === '其他業別-餐飲') {
                  category = StoreCategory.RESTAURANT;
                 } else if (ind === '其他業別-服飾') {
                  category = StoreCategory.RETAIL;
                 }

                 const rating = parseFloat(typeof ratingStr === 'string' ? ratingStr.split('/')[0] : ratingStr) || 0;

                 const tags = [];
                 if (hidden_tags && typeof hidden_tags === 'string' && hidden_tags.trim()) tags.push(hidden_tags.trim());
                 if (category === StoreCategory.HOTEL) tags.push("國旅卡特約");
                 if (category === StoreCategory.RESTAURANT) tags.push("美食");

                 const fullAddress = `${city}${district}${addressDetails}`;

                 if (!isNaN(lat) && !isNaN(lng)) {
                  parsedStores.push({
                    id,
                    name,
                    category,
                    address: fullAddress,
                    phone,
                    lat,
                    lng,
                    officialUrl: `https://www.google.com/search?q=${encodeURIComponent(name)}`,
                    rating,
                    ratingLevel,
                    price,
                    priceLevel: calculatedPriceLevel,
                    tags,
                    quotaType,
                    warnings,
                    description
                  });
                 }
              }

              resolve(parsedStores);
            } catch (err) {
              reject(err);
            }
          }
        });
      } catch (e) {
        console.error("Parquet parsing error:", e);
        reject(e);
      }
    });
  };

  /**
   * Fetch Stores Data
   * 下載並讀取店家資料。
   *
   * Data Source: Google Cloud Storage (CORS Enabled)
   */
  const fetchStoresData = async () => {
    setIsStoresLoading(true);
    setIsUsingFallbackData(false);
    
    // Remote Data Source
    const DATA_URL = 'https://storage.googleapis.com/govtravel-doit-digiinnova-labs-data/final_data.parquet';

    try {
      const response = await fetch(DATA_URL);
      if (!response.ok) throw new Error(`Fetch failed: ${response.statusText}`);
      
      const arrayBuffer = await response.arrayBuffer();
      
      if (arrayBuffer) {
        const data = await parseParquetBuffer(arrayBuffer);
        setStores(data);
      }
    } catch (error) {
      console.error("Failed to load stores, using fallback:", error);
      // Fallback to hardcoded constants if all network requests fail
      setStores(FALLBACK_STORES);
      setIsUsingFallbackData(true);
    } finally {
      setIsStoresLoading(false);
    }
  };

  /**
   * Recalculate Quota Usage
   * 根據交易紀錄重新計算已用額度
   */
  const recalculateQuota = (txs: Transaction[]) => {
    let tUsed = 0;
    let gUsed = 0;
    txs.forEach(tx => {
      if (tx.quotaType === QuotaType.TOURISM) tUsed += tx.amount;
      else gUsed += tx.amount;
    });
    setQuotaStatus({
      tourismUsed: tUsed,
      tourismTotal: DEFAULT_QUOTA.tourismTotal,
      generalUsed: gUsed,
      generalTotal: DEFAULT_QUOTA.generalTotal
    });
  };

  /**
   * Handle Add Transaction
   * 新增一筆消費紀錄並儲存至 LocalStorage
   */
  const handleAddTransaction = () => {
    if (!newTxAmount || !newTxStore) return;
    
    // Input Validation: Ensure amount is a number
    const amount = parseInt(newTxAmount, 10);
    if (isNaN(amount) || amount <= 0) {
        alert("請輸入有效的金額");
        return;
    }

    const newTx: Transaction = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      storeName: newTxStore,
      amount: amount,
      quotaType: newTxType
    };

    const updatedTxs = [newTx, ...transactions];
    setTransactions(updatedTxs);
    
    // Save to LocalStorage
    localStorage.setItem('transactions', JSON.stringify(updatedTxs));
    recalculateQuota(updatedTxs);
    
    // Reset form and close modal
    setNewTxAmount('');
    setNewTxStore('');
    setIsTxModalOpen(false);
  };

  /**
   * Handle Delete Transaction
   * 刪除指定的消費紀錄並更新 LocalStorage 與額度
   */
  const handleDeleteTransaction = (id: string) => {
    if (!window.confirm("確定要刪除這筆消費紀錄嗎？")) return;

    const updatedTxs = transactions.filter(tx => tx.id !== id);
    setTransactions(updatedTxs);
    localStorage.setItem('transactions', JSON.stringify(updatedTxs));
    recalculateQuota(updatedTxs);
  };

  const handleToggleLocation = () => {
    if (userLocation) {
      setUserLocation(null);
      return;
    }

    if (!navigator.geolocation) {
      alert("您的瀏覽器不支援地理定位");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        setIsLocating(false);
        // Automatically switch to Map mode if we are in Explore view
        if (view === 'EXPLORE') {
            setExploreMode('MAP');
            setSearchQuery(''); 
        }
      },
      (error) => {
        console.error(error);
        alert("無法獲取您的位置，請確認定位權限是否開啟");
        setIsLocating(false);
      }
    );
  };

  const togglePriceLevel = (level: number) => {
    setSelectedPriceLevels(prev =>
      prev.includes(level)
        ? prev.filter(l => l !== level)
        : [...prev, level]
    );
  };

  // --- Memoized Filtered Stores ---
  const displayStores = useMemo(() => {
    let result = stores.map(store => {
      let distance: number | undefined = undefined;
      if (userLocation) {
        distance = calculateDistance(userLocation.lat, userLocation.lng, store.lat, store.lng);
      }
      return { ...store, distance };
    });

    result = result.filter(store => {
      const matchesSearch = store.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            store.address.includes(searchQuery);
      const matchesCategory = activeCategory === 'ALL' || store.category === activeCategory;
      const matchesRating = store.rating >= minRating;
      const matchesDistance = maxDistance === null || (store.distance !== undefined && store.distance <= maxDistance);
      const matchesPrice = selectedPriceLevels.length === 0 ||
                           (store.priceLevel !== undefined && selectedPriceLevels.includes(store.priceLevel));
      return matchesSearch && matchesCategory && matchesRating && matchesDistance && matchesPrice;
    });

    if (userLocation && searchQuery === '') {
      result.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    }

    return result;
  }, [stores, userLocation, searchQuery, activeCategory, minRating, maxDistance, selectedPriceLevels]);

  const hasActiveFilters = minRating > 0 || maxDistance !== null || selectedPriceLevels.length > 0;

  // --- Views ---

  const renderDashboard = () => (
    <div className="pb-24 animate-[fadeIn_0.3s_ease-out]">
      <header className="bg-white p-4 shadow-sm sticky top-0 z-10">
        <h1 className="text-xl font-bold text-gray-800">TravelCard Pro</h1>
      </header>
      
      <main className="p-4">
        <QuotaVisualizer status={quotaStatus} />

        <div className="flex justify-between items-center mb-3">
          <h2 className="text-lg font-bold text-gray-800">最近消費</h2>
          <button 
            onClick={() => setIsTxModalOpen(true)}
            className="text-blue-600 text-sm font-medium flex items-center p-2 rounded hover:bg-blue-50"
            aria-label="新增消費記錄"
          >
            <Plus size={16} className="mr-1" aria-hidden="true" /> 記帳
          </button>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-8 text-gray-400 bg-white rounded-xl">
            <CreditCard size={48} className="mx-auto mb-2 opacity-50" aria-hidden="true" />
            <p>尚未有消費紀錄</p>
          </div>
        ) : (
          <div className="space-y-3" role="list">
            {transactions.map(tx => (
              <div key={tx.id} className="bg-white p-4 rounded-xl shadow-sm flex justify-between items-center" role="listitem">
                <div>
                  <div className="font-bold text-gray-800">{tx.storeName}</div>
                  <div className="text-xs text-gray-500">{tx.date}</div>
                </div>
                <div className="text-right">
                  <div className={`font-bold ${tx.quotaType === QuotaType.TOURISM ? 'text-blue-600' : 'text-emerald-600'}`}>
                    NT${tx.amount.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-400 mb-1">
                    {tx.quotaType === QuotaType.TOURISM ? '觀光' : '自行'}
                  </div>
                  <button
                    onClick={() => handleDeleteTransaction(tx.id)}
                    className="text-red-400 hover:text-red-600 p-1 -mr-1"
                    aria-label="刪除"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );

  const renderExplore = () => {
    return (
      <div className="flex flex-col h-screen pb-20 animate-[fadeIn_0.3s_ease-out]">
        <header className="bg-white p-4 shadow-sm z-10 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
             <div className="flex bg-gray-100 rounded-lg p-1" role="group" aria-label="檢視模式切換">
               <button 
                 onClick={() => setExploreMode('LIST')}
                 className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${exploreMode === 'LIST' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}
                 aria-pressed={exploreMode === 'LIST'}
               >
                 <List size={14} className="inline mr-1 -mt-0.5" aria-hidden="true" />列表
               </button>
               <button 
                 onClick={() => setExploreMode('MAP')}
                 className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${exploreMode === 'MAP' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500'}`}
                 aria-pressed={exploreMode === 'MAP'}
               >
                 <MapPin size={14} className="inline mr-1 -mt-0.5" aria-hidden="true" />地圖
               </button>
             </div>
             <button 
              onClick={handleToggleLocation}
              className={`p-2 rounded-lg transition-colors border ${userLocation ? 'bg-red-50 text-red-600 border-red-200' : 'bg-white text-gray-600 border-gray-200'}`}
              title={userLocation ? "取消定位" : "定位目前位置"}
              aria-label={userLocation ? "取消定位" : "定位目前位置"}
            >
              {isLocating ? (
                <Loader2 size={20} className="animate-spin" />
              ) : userLocation ? (
                <MapPinOff size={20} aria-hidden="true" />
              ) : (
                <Crosshair size={20} aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex gap-2 items-center">
            <div className="relative flex-1">
              <label htmlFor="store-search" className="sr-only">搜尋特約商店</label>
              <input 
                id="store-search"
                type="text" 
                placeholder={userLocation ? "已定位附近店家 (關鍵字過濾)" : "搜尋特約商店 (如: 礁溪)"} 
                className="w-full bg-gray-100 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Compass size={18} className="absolute left-3 top-2.5 text-gray-400" aria-hidden="true" />
            </div>
            <button 
              onClick={() => setIsFilterOpen(true)}
              className={`p-2 rounded-lg border transition-colors ${hasActiveFilters ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-gray-100 border-transparent text-gray-500'}`}
              aria-label="篩選"
              title="篩選條件"
            >
              <Filter size={20} className={hasActiveFilters ? "fill-current" : ""} aria-hidden="true" />
            </button>
          </div>
          
          <div className="flex space-x-2 mt-3 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="商店分類">
            {['ALL', 'HOTEL', 'RESTAURANT', 'RETAIL'].map(cat => (
              <button
                key={cat}
                role="tab"
                aria-selected={activeCategory === cat}
                onClick={() => setActiveCategory(cat as any)}
                className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                  activeCategory === cat 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {cat === 'ALL' ? '全部' : 
                 cat === 'HOTEL' ? '旅宿' : 
                 cat === 'RESTAURANT' ? '餐飲' : '零售'}
              </button>
            ))}
          </div>
          
          {isUsingFallbackData && (
            <div className="mt-2 text-xs text-orange-600 flex items-center justify-between bg-orange-50 p-2 rounded">
               <div className="flex items-center">
                 <WifiOff size={12} className="mr-1" />
                 <span>目前使用離線預設資料</span>
               </div>
               <button 
                 onClick={fetchStoresData} 
                 disabled={isStoresLoading}
                 className="flex items-center text-orange-700 font-bold px-2 py-0.5 hover:bg-orange-100 rounded transition-colors"
               >
                 <RefreshCw size={12} className={`mr-1 ${isStoresLoading ? 'animate-spin' : ''}`} />
                 {isStoresLoading ? '載入中...' : '重試'}
               </button>
            </div>
          )}
        </header>

        <div className="flex-1 overflow-y-auto bg-gray-50 relative">
          {isStoresLoading ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin mb-2 text-blue-600" />
              <p>正在載入全國特約商店資料...</p>
            </div>
          ) : exploreMode === 'LIST' ? (
            <div className="p-4 pb-24" role="list" aria-label="商店列表">
              {displayStores.map(store => (
                <div role="listitem" key={store.id}>
                  <StoreItem store={store} distance={store.distance} />
                </div>
              ))}
              {displayStores.length === 0 && (
                <div className="text-center py-10 text-gray-500 flex flex-col items-center" role="status">
                  <span className="mb-2 text-lg">找不到符合的特約商店</span>
                  {hasActiveFilters && (
                    <button 
                      onClick={() => { 
                        setMinRating(0); 
                        setMaxDistance(null); 
                        setSelectedPriceLevels([]);
                      }}
                      className="text-blue-600 text-sm font-bold hover:underline"
                    >
                      清除篩選條件
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="absolute inset-0 pb-0" aria-label="地圖模式">
               <LeafletMap stores={displayStores} userLocation={userLocation} />
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto shadow-2xl overflow-hidden relative">
      
      {/* Main Content Area */}
      <div className="h-full">
        {view === 'DASHBOARD' && renderDashboard()}
        {view === 'EXPLORE' && renderExplore()}
        {view === 'PROFILE' && (
           <main className="p-8 text-center text-gray-500">
             <User size={64} className="mx-auto mb-4 text-gray-300" aria-hidden="true" />
             <h2 className="text-xl font-bold mb-6">個人設定</h2>
             
             <div className="bg-white rounded-xl p-4 shadow-sm mb-6">
                <div className="font-bold text-gray-800 mb-2 text-left">資料管理</div>
                <button 
                  onClick={() => {
                    if (window.confirm('確定要清除所有記帳資料嗎？')) {
                      localStorage.removeItem('transactions');
                      setTransactions([]);
                      recalculateQuota([]);
                    }
                  }}
                  className="w-full bg-red-50 text-red-600 py-3 rounded-lg text-sm font-bold hover:bg-red-100 transition-colors"
                >
                  清除所有消費紀錄
                </button>
             </div>
             
             <div className="text-xs text-gray-300 mt-8">
               Version 1.2.0 (Lite)
             </div>
           </main>
        )}
      </div>

      {/* Filter Modal */}
      {isFilterOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-t-2xl sm:rounded-2xl w-full max-w-xs p-6 animate-[slideUp_0.2s_ease-out] sm:animate-[fadeIn_0.2s_ease-out]">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold flex items-center">
                <Filter size={20} className="mr-2" /> 篩選條件
              </h3>
              <button 
                onClick={() => setIsFilterOpen(false)} 
                className="text-gray-400 hover:text-gray-600 p-1 bg-gray-100 rounded-full"
                aria-label="關閉"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Rating Filter */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">最低評分</label>
                <div className="flex gap-2 flex-wrap">
                  {[0, 3, 4, 4.5].map((rating) => (
                    <button
                      key={rating}
                      onClick={() => setMinRating(rating)}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border flex items-center transition-colors ${
                        minRating === rating
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {rating === 0 ? '不限' : (
                        <>
                          {rating}<span className="text-xs ml-0.5">+</span> <Star size={12} className="ml-1 fill-current" />
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Filter (Buttons) */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">價格等級 (可多選)</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4].map(level => (
                    <button
                      key={level}
                      onClick={() => togglePriceLevel(level)}
                      className={`flex-1 py-2.5 rounded-lg text-sm font-bold border transition-all ${
                        selectedPriceLevels.includes(level)
                          ? 'bg-blue-600 text-white border-blue-600 shadow-md transform scale-[1.02]'
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      {'$'.repeat(level)}
                    </button>
                  ))}
                </div>
                <div className="flex justify-between text-[10px] text-gray-400 mt-1.5 px-1">
                   <span>平價</span>
                   <span>中價位</span>
                   <span>高價位</span>
                   <span>奢華</span>
                </div>
              </div>
              
              {/* Distance Filter */}
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-3">
                  距離範圍
                  {!userLocation && <span className="text-xs font-normal text-red-500 ml-2">(需開啟定位)</span>}
                </label>
                <div className="flex gap-2 flex-wrap">
                  {[null, 1, 3, 5, 10].map((dist) => (
                    <button
                      key={dist === null ? 'any' : dist}
                      onClick={() => setMaxDistance(dist)}
                      disabled={!userLocation}
                      className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                        maxDistance === dist
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-gray-600 border-gray-200'
                      } ${!userLocation ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-50'}`}
                    >
                      {dist === null ? '不限' : `${dist}km`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => {
                    setMinRating(0);
                    setMaxDistance(null);
                    setSelectedPriceLevels([]);
                  }}
                  className="flex-1 py-3 text-gray-600 font-bold text-sm bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
                >
                  重置
                </button>
                <button
                  onClick={() => setIsFilterOpen(false)}
                  className="flex-1 py-3 text-white font-bold text-sm bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                >
                  確認
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Modal for Add Transaction */}
      {isTxModalOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="bg-white rounded-2xl w-full max-w-xs p-6 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex justify-between items-center mb-4">
              <h3 id="modal-title" className="text-lg font-bold">新增消費</h3>
              <button 
                onClick={() => setIsTxModalOpen(false)} 
                className="text-gray-400 hover:text-gray-600 p-1"
                aria-label="關閉"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label htmlFor="tx-amount" className="block text-xs font-bold text-gray-500 mb-1">消費金額</label>
                <input 
                  id="tx-amount"
                  type="number" 
                  value={newTxAmount}
                  onChange={e => setNewTxAmount(e.target.value)}
                  className="w-full border rounded-lg p-2 text-lg font-mono"
                  placeholder="0"
                  autoFocus
                />
              </div>

              <div>
                <label htmlFor="tx-store" className="block text-xs font-bold text-gray-500 mb-1">店家名稱</label>
                <input 
                  id="tx-store"
                  type="text" 
                  value={newTxStore}
                  onChange={e => setNewTxStore(e.target.value)}
                  className="w-full border rounded-lg p-2"
                  placeholder="例如: 礁溪老爺"
                />
              </div>

              <div role="group" aria-labelledby="quota-type-label">
                <span id="quota-type-label" className="block text-xs font-bold text-gray-500 mb-1">額度類別</span>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    onClick={() => setNewTxType(QuotaType.TOURISM)}
                    className={`p-2 rounded-lg text-sm font-bold border ${newTxType === QuotaType.TOURISM ? 'bg-blue-50 border-blue-500 text-blue-600' : 'border-gray-200 text-gray-500'}`}
                    aria-pressed={newTxType === QuotaType.TOURISM}
                  >
                    觀光額度
                  </button>
                  <button 
                    onClick={() => setNewTxType(QuotaType.GENERAL)}
                    className={`p-2 rounded-lg text-sm font-bold border ${newTxType === QuotaType.GENERAL ? 'bg-emerald-50 border-emerald-500 text-emerald-600' : 'border-gray-200 text-gray-500'}`}
                    aria-pressed={newTxType === QuotaType.GENERAL}
                  >
                    自行運用
                  </button>
                </div>
              </div>

              <button 
                onClick={handleAddTransaction}
                className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl mt-2 active:scale-95 transition-transform"
              >
                儲存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe z-20 max-w-md mx-auto" role="navigation" aria-label="主選單">
        <div className="flex justify-around items-center h-16">
          <button 
            onClick={() => setView('DASHBOARD')}
            className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${view === 'DASHBOARD' ? 'text-blue-600' : 'text-gray-400'}`}
            aria-label="我的額度"
            aria-pressed={view === 'DASHBOARD'}
          >
            <CreditCard size={24} aria-hidden="true" />
            <span className="text-[10px] font-medium">我的額度</span>
          </button>
          
          <button 
             onClick={() => setView('EXPLORE')}
             className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${view === 'EXPLORE' ? 'text-blue-600' : 'text-gray-400'}`}
             aria-label="探索店家"
             aria-pressed={view === 'EXPLORE'}
          >
            <MapIcon size={24} aria-hidden="true" />
            <span className="text-[10px] font-medium">探索</span>
          </button>

          <button 
             onClick={() => setView('PROFILE')}
             className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${view === 'PROFILE' ? 'text-blue-600' : 'text-gray-400'}`}
             aria-label="設定"
             aria-pressed={view === 'PROFILE'}
          >
            <User size={24} aria-hidden="true" />
            <span className="text-[10px] font-medium">設定</span>
          </button>
        </div>
      </nav>
      
      {/* iOS Safe Area Spacer */}
      <div className="h-6 w-full bg-white fixed bottom-0 z-20 max-w-md mx-auto pointer-events-none md:hidden" aria-hidden="true" />
    </div>
  );
};

export default App;