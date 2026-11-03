export type Role = 'farmer' | 'officer' | 'admin';
export type FarmerStatus = 'active' | 'inactive';
export type InventoryStatus = 'available' | 'sold';
export type Unit = 'kg' | 'bag' | 'crate';
export type Grade = 'A' | 'B' | 'C';

export type County = {
  id: string;
  name: string;
};

export type SubCounty = {
  id: string;
  name: string;
  county_id: string;
};

export type Ward = {
  id: string;
  name: string;
  sub_county_id: string;
};

export type ProduceType = {
  id: string;
  name: string;
};

export type Plot = {
  id: string;
  name: string;
  ward_id: string;
  ward_name: string;
  sub_county_name: string;
  county_name: string;
};

export type FarmerMe = {
  id: string;
  full_name: string;
  national_id: string;
  phone: string;
  email: string;
  status: FarmerStatus;
  plots: Plot[];
};

export type InventoryItem = {
  id: string;
  plot_id: string;
  plot_name: string;
  produce_type_id: string;
  produce_type_name: string;
  quantity: number;
  unit: Unit;
  grade: Grade;
  expected_harvest_date: string;
  asking_price_cents: number;
  status: InventoryStatus;
  created_at: string;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  page_size: number;
  total: number;
};

export type TokenResponse = {
  access_token: string;
  refresh_token: string;
  token_type: 'bearer';
  expires_in: number;
};

export type RegisterRequest = {
  full_name: string;
  national_id: string;
  phone: string;
  password: string;
  ward_id: string;
  plot_name?: string;
};

export type LoginRequest = {
  identifier: string;
  password: string;
};

export type InventoryWrite = {
  plot_id: string;
  produce_type_id: string;
  quantity: number;
  unit: Unit;
  grade: Grade;
  expected_harvest_date: string;
  asking_price_cents: number;
};

export type InventoryListQuery = {
  page?: number;
  page_size?: number;
  produce_type_id?: string;
  status?: InventoryStatus | '';
};
