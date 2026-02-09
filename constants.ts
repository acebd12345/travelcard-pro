
import { QuotaType, Store, StoreCategory } from './types';

export const DEFAULT_QUOTA = {
  tourismTotal: 8000,
  generalTotal: 8000
};

export const FALLBACK_STORES: Store[] = [
  {
    id: '001_108_0009_00000',
    name: 'HATAGO+THEALLEY (範例)',
    category: StoreCategory.HOTEL,
    address: '台北市萬華區西寧南路105號',
    phone: '(02)25713212',
    lat: 25.0451473,
    lng: 121.5067514,
    officialUrl: 'https://www.google.com/search?q=HATAGO%2BTHEALLEY',
    rating: 3.0,
    price: '$$',
    priceLevel: 2,
    tags: ['國旅卡特約'],
    quotaType: [QuotaType.TOURISM],
    warnings: '請務必使用官網訂房，勿使用 Agoda/Booking 等第三方平台，以免無法核銷。',
    description: '位於西門町核心地段，距離捷運站步行僅需幾分鐘。飯店設計結合了工業風與現代感。'
  },
  {
    id: '001_108_0009_00002',
    name: '宿之酒店 (範例)',
    category: StoreCategory.HOTEL,
    address: '台北市萬華區環河南路一段51號',
    phone: '(02)23755511',
    lat: 25.0635865,
    lng: 121.5088501,
    officialUrl: 'https://www.google.com/search?q=%E5%AE%BF%E4%B9%8B%E9%85%92%E5%BA%97',
    rating: 4.4,
    price: '$$$$',
    priceLevel: 4,
    tags: ['國旅卡特約'],
    quotaType: [QuotaType.TOURISM],
    warnings: '請務必使用官網訂房，勿使用 Agoda/Booking 等第三方平台，以免無法核銷。',
    description: '坐擁淡水河畔第一排美景，主打高質感與精品設計的豪華飯店。'
  },
  {
      id: '001_115_0008_00000',
      name: '1010湘-南軟園區店 (範例)',
      category: StoreCategory.RESTAURANT,
      address: '台北市南港區經貿二路186之1號',
      phone: '(02)27820866',
      lat: 25.0584898,
      lng: 121.6149128,
      officialUrl: 'https://www.google.com/search?q=1010%E6%B9%98-%E5%8D%97%E8%BB%9F%E5%9C%92%E5%8D%80%E5%BA%97',
      rating: 4.4,
      price: '$$',
      priceLevel: 2,
      tags: ['美食'],
      quotaType: [QuotaType.GENERAL],
      description: '瓦城集團旗下的精緻湘菜品牌，位於南港軟體園區中信金融園區內。'
  },
  {
      id: '001_106_0025_00003',
      name: 'a la sha 信義東門門市 (範例)',
      category: StoreCategory.RETAIL,
      address: '台北市大安區信義路二段130-1號',
      phone: '(02)26592198',
      lat: 25.03373,
      lng: 121.5283046,
      officialUrl: 'https://www.google.com/search?q=a+la+sha',
      rating: 4.2,
      price: '$',
      priceLevel: 1,
      tags: [],
      quotaType: [QuotaType.GENERAL],
      description: '知名台灣設計師品牌，以富有童趣的插畫、拼接剪裁與獨特版型聞名。'
  }
];