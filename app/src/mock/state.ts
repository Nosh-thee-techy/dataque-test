import type {
  County,
  FarmerMe,
  InventoryItem,
  ProduceType,
  SubCounty,
  Ward,
} from '../api/types';

export const DEMO_PHONE = '254712345678';
export const DEMO_PASSWORD = 'Farmer123!';
export const DEMO_EMAIL = '254712345678@farmers.coop';

export const counties: County[] = [
  { id: 'county-nairobi', name: 'Nairobi' },
  { id: 'county-kiambu', name: 'Kiambu' },
  { id: 'county-nakuru', name: 'Nakuru' },
];

export const subCounties: SubCounty[] = [
  { id: 'sc-westlands', name: 'Westlands', county_id: 'county-nairobi' },
  { id: 'sc-kiambu-town', name: 'Kiambu Town', county_id: 'county-kiambu' },
  { id: 'sc-naivasha', name: 'Naivasha', county_id: 'county-nakuru' },
];

export const wards: Ward[] = [
  { id: 'ward-kitisuru', name: 'Kitisuru', sub_county_id: 'sc-westlands' },
  { id: 'ward-township', name: 'Township', sub_county_id: 'sc-kiambu-town' },
  { id: 'ward-viwandani', name: 'Viwandani', sub_county_id: 'sc-naivasha' },
];

export const produceTypes: ProduceType[] = [
  { id: 'pt-maize', name: 'Maize' },
  { id: 'pt-beans', name: 'Beans' },
  { id: 'pt-tomato', name: 'Tomato' },
  { id: 'pt-potato', name: 'Potato' },
  { id: 'pt-avocado', name: 'Avocado' },
];

type Account = {
  password: string;
  farmer: FarmerMe;
};

function locationNames(wardId: string) {
  const ward = wards.find((w) => w.id === wardId)!;
  const sub = subCounties.find((s) => s.id === ward.sub_county_id)!;
  const county = counties.find((c) => c.id === sub.county_id)!;
  return { ward, sub, county };
}

const demoLoc = locationNames('ward-kitisuru');

export const accounts: Account[] = [
  {
    password: DEMO_PASSWORD,
    farmer: {
      id: 'farmer-demo',
      full_name: 'Mary Wanjiku',
      national_id: '23456789',
      phone: DEMO_PHONE,
      email: DEMO_EMAIL,
      status: 'active',
      plots: [
        {
          id: 'plot-demo-1',
          name: 'Home plot',
          ward_id: demoLoc.ward.id,
          ward_name: demoLoc.ward.name,
          sub_county_name: demoLoc.sub.name,
          county_name: demoLoc.county.name,
        },
      ],
    },
  },
];

function item(
  id: string,
  produce: ProduceType,
  quantity: number,
  unit: InventoryItem['unit'],
  grade: InventoryItem['grade'],
  date: string,
  cents: number,
  status: InventoryItem['status'],
  created: string,
): InventoryItem {
  return {
    id,
    plot_id: 'plot-demo-1',
    plot_name: 'Home plot',
    produce_type_id: produce.id,
    produce_type_name: produce.name,
    quantity,
    unit,
    grade,
    expected_harvest_date: date,
    asking_price_cents: cents,
    status,
    created_at: created,
  };
}

export const inventory: InventoryItem[] = [
  item('inv-1', produceTypes[0], 12, 'bag', 'A', '2026-11-20', 450000, 'available', '2026-10-01T08:00:00Z'),
  item('inv-2', produceTypes[1], 40, 'kg', 'B', '2026-11-12', 18000, 'available', '2026-10-03T08:00:00Z'),
  item('inv-3', produceTypes[2], 8, 'crate', 'A', '2026-11-08', 320000, 'available', '2026-10-05T08:00:00Z'),
  item('inv-4', produceTypes[3], 25, 'bag', 'C', '2026-11-18', 210000, 'available', '2026-10-06T08:00:00Z'),
  item('inv-5', produceTypes[4], 100, 'kg', 'A', '2026-11-25', 900000, 'available', '2026-10-07T08:00:00Z'),
  item('inv-6', produceTypes[0], 6, 'bag', 'B', '2026-10-30', 240000, 'sold', '2026-09-20T08:00:00Z'),
  item('inv-7', produceTypes[1], 15, 'kg', 'A', '2026-11-14', 12000, 'available', '2026-10-09T08:00:00Z'),
  item('inv-8', produceTypes[2], 3, 'crate', 'B', '2026-11-11', 90000, 'available', '2026-10-10T08:00:00Z'),
  item('inv-9', produceTypes[3], 10, 'bag', 'A', '2026-11-22', 150000, 'available', '2026-10-11T08:00:00Z'),
  item('inv-10', produceTypes[4], 50, 'kg', 'B', '2026-11-19', 400000, 'available', '2026-10-12T08:00:00Z'),
  item('inv-11', produceTypes[0], 2, 'bag', 'C', '2026-10-15', 60000, 'sold', '2026-09-01T08:00:00Z'),
  item('inv-12', produceTypes[1], 80, 'kg', 'A', '2026-11-28', 36000, 'available', '2026-10-14T08:00:00Z'),
];

export const sessions = new Map<string, { farmerId: string; kind: 'access' | 'refresh' }>();

export function findAccountByIdentifier(identifier: string): Account | undefined {
  const value = identifier.trim().toLowerCase();
  return accounts.find(
    (a) => a.farmer.phone === identifier.trim() || a.farmer.email.toLowerCase() === value,
  );
}

export function locationForWard(wardId: string) {
  return locationNames(wardId);
}
