
export enum QuotaType {
  TOURISM = 'TOURISM', // 觀光額度
  GENERAL = 'GENERAL'  // 自行運用
}

export enum StoreCategory {
  HOTEL = 'HOTEL',
  RESTAURANT = 'RESTAURANT',
  RETAIL = 'RETAIL',
  TRAVEL_AGENCY = 'TRAVEL_AGENCY'
}

export interface Store {
  id: string;
  name: string;
  category: StoreCategory;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  officialUrl: string; // The guaranteed official link
  rating: number;
  ratingLevel?: string; // e.g. "超讚", "非常好"
  price?: string;       // e.g. "$", "$$$", "500-1000"
  priceLevel?: number;  // 1 to 4 (e.g. 1 = $, 4 = $$$$)
  tags: string[]; // e.g., "Official", "Discount"
  quotaType: QuotaType[]; // Supports one or both
  warnings?: string; // e.g., "刷卡機易故障", "不可用第三方訂房"
  description?: string; // Review summary or description
}

export interface Transaction {
  id: string;
  date: string;
  storeName: string;
  amount: number;
  quotaType: QuotaType;
  note?: string;
}

export interface QuotaStatus {
  tourismUsed: number;
  tourismTotal: number;
  generalUsed: number;
  generalTotal: number;
}

export type ViewState = 'DASHBOARD' | 'EXPLORE' | 'PROFILE';