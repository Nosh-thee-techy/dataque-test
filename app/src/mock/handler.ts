import type { HttpResult } from '../api/authRetry';
import type {
  InventoryItem,
  InventoryListQuery,
  InventoryWrite,
  LoginRequest,
  Paginated,
  RegisterRequest,
  TokenResponse,
} from '../api/types';
import { validateInventory } from '../validation/inventory';
import { validatePhone } from '../validation/phone';
import { validateNationalId, validatePassword } from '../validation/register';
import { centsToKesInput } from '../lib/money';
import {
  accounts,
  counties,
  findAccountByIdentifier,
  inventory,
  locationForWard,
  produceTypes,
  sessions,
  subCounties,
  wards,
} from './state';
import { mockJwt } from './tokens';

const ACCESS_TTL = 15 * 60;
const REFRESH_TTL = 7 * 24 * 60 * 60;

function json(status: number, body: unknown): HttpResult {
  return { status, body };
}

function error(status: number, message: string, details?: Record<string, string>) {
  return json(status, { error: { message, details } });
}

function parseQuery(path: string): { pathname: string; query: URLSearchParams } {
  const [pathname, search = ''] = path.split('?');
  return { pathname, query: new URLSearchParams(search) };
}

function farmerFromAccess(token: string | null) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.kind !== 'access') return null;
  return accounts.find((a) => a.farmer.id === session.farmerId)?.farmer ?? null;
}

function issueTokens(farmerId: string): TokenResponse {
  const access = mockJwt(farmerId, ACCESS_TTL);
  const refresh = mockJwt(farmerId, REFRESH_TTL);
  sessions.set(access, { farmerId, kind: 'access' });
  sessions.set(refresh, { farmerId, kind: 'refresh' });
  return {
    access_token: access,
    refresh_token: refresh,
    token_type: 'bearer',
    expires_in: ACCESS_TTL,
  };
}

export async function mockRequest(
  method: string,
  path: string,
  options: { token?: string | null; body?: unknown },
): Promise<HttpResult> {
  const { pathname, query } = parseQuery(path);
  const token = options.token ?? null;
  const body = options.body;

  if (method === 'POST' && pathname === '/auth/register') {
    return register(body as RegisterRequest);
  }
  if (method === 'POST' && pathname === '/auth/login') {
    return login(body as LoginRequest);
  }
  if (method === 'POST' && pathname === '/auth/refresh') {
    return refresh(body as { refresh_token?: string });
  }
  if (method === 'POST' && pathname === '/auth/logout') {
    if (token) sessions.delete(token);
    return json(204, null);
  }
  if (method === 'GET' && pathname === '/locations/counties') {
    return json(200, counties);
  }
  if (method === 'GET' && pathname === '/locations/sub-counties') {
    const countyId = query.get('county_id');
    return json(200, subCounties.filter((s) => s.county_id === countyId));
  }
  if (method === 'GET' && pathname === '/locations/wards') {
    const subId = query.get('sub_county_id');
    return json(200, wards.filter((w) => w.sub_county_id === subId));
  }
  if (method === 'GET' && pathname === '/produce-types') {
    return json(200, produceTypes);
  }

  const farmer = farmerFromAccess(token);
  if (!farmer) return error(401, 'Missing or invalid token');

  if (method === 'GET' && pathname === '/farmers/me') {
    return json(200, farmer);
  }
  if (method === 'GET' && pathname === '/inventory') {
    return listInventory(farmer.id, {
      page: Number(query.get('page') || '1'),
      page_size: Number(query.get('page_size') || '10'),
      produce_type_id: query.get('produce_type_id') || undefined,
      status: (query.get('status') as InventoryListQuery['status']) || '',
    });
  }
  if (method === 'POST' && pathname === '/inventory') {
    return createInventory(farmer.id, body as InventoryWrite);
  }

  const itemMatch = pathname.match(/^\/inventory\/([^/]+)$/);
  if (itemMatch) {
    const id = itemMatch[1];
    if (method === 'GET') return getInventory(farmer.id, id);
    if (method === 'PATCH') return patchInventory(farmer.id, id, body as Partial<InventoryWrite>);
    if (method === 'DELETE') return deleteInventory(farmer.id, id);
  }

  return error(404, 'Not found');
}

function register(input: RegisterRequest): HttpResult {
  const details: Record<string, string> = {};
  if (!input?.full_name?.trim()) details.full_name = 'Full name is required';
  const nationalId = validateNationalId(input?.national_id ?? '');
  if (nationalId) details.national_id = nationalId;
  const phone = validatePhone(input?.phone ?? '');
  if (phone) details.phone = phone;
  const password = validatePassword(input?.password ?? '');
  if (password) details.password = password;
  const loc = input?.ward_id ? wards.find((w) => w.id === input.ward_id) : undefined;
  if (!loc) details.ward_id = 'Select a valid ward';

  if (Object.keys(details).length) return error(422, 'Validation failed', details);
  if (accounts.some((a) => a.farmer.phone === input.phone.trim())) {
    return error(409, 'A farmer with this phone already exists');
  }
  if (accounts.some((a) => a.farmer.national_id === input.national_id.trim())) {
    return error(409, 'A farmer with this national ID already exists');
  }

  const names = locationForWard(input.ward_id);
  const id = `farmer-${Date.now()}`;
  const plotId = `plot-${Date.now()}`;
  const farmer = {
    id,
    full_name: input.full_name.trim(),
    national_id: input.national_id.trim(),
    phone: input.phone.trim(),
    email: `${input.phone.trim()}@farmers.coop`,
    status: 'active' as const,
    plots: [
      {
        id: plotId,
        name: input.plot_name?.trim() || 'Home plot',
        ward_id: names.ward.id,
        ward_name: names.ward.name,
        sub_county_name: names.sub.name,
        county_name: names.county.name,
      },
    ],
  };
  accounts.push({ password: input.password, farmer });
  return json(201, issueTokens(id));
}

function login(input: LoginRequest): HttpResult {
  const account = findAccountByIdentifier(input?.identifier ?? '');
  if (!account || account.password !== input.password) {
    return error(401, 'Invalid phone/email or password');
  }
  return json(200, issueTokens(account.farmer.id));
}

function refresh(input: { refresh_token?: string }): HttpResult {
  const token = input?.refresh_token;
  if (!token) return error(401, 'Refresh token missing');
  const session = sessions.get(token);
  if (!session || session.kind !== 'refresh') return error(401, 'Refresh token invalid');
  sessions.delete(token);
  return json(200, issueTokens(session.farmerId));
}

function ownedItems(farmerId: string): InventoryItem[] {
  const plotIds = accounts.find((a) => a.farmer.id === farmerId)?.farmer.plots.map((p) => p.id) ?? [];
  return inventory
    .filter((item) => plotIds.includes(item.plot_id))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function listInventory(farmerId: string, query: InventoryListQuery): HttpResult {
  const page = query.page && query.page > 0 ? query.page : 1;
  const pageSize = query.page_size && query.page_size > 0 ? query.page_size : 10;
  let rows = ownedItems(farmerId);
  if (query.produce_type_id) {
    rows = rows.filter((item) => item.produce_type_id === query.produce_type_id);
  }
  if (query.status) {
    rows = rows.filter((item) => item.status === query.status);
  }
  const start = (page - 1) * pageSize;
  const items = rows.slice(start, start + pageSize);
  const result: Paginated<InventoryItem> = {
    items,
    page,
    page_size: pageSize,
    total: rows.length,
  };
  return json(200, result);
}

function getInventory(farmerId: string, id: string): HttpResult {
  const item = ownedItems(farmerId).find((row) => row.id === id);
  if (!item) return error(404, 'Inventory item not found');
  return json(200, item);
}

function createInventory(farmerId: string, input: InventoryWrite): HttpResult {
  const farmer = accounts.find((a) => a.farmer.id === farmerId)?.farmer;
  const plot = farmer?.plots.find((p) => p.id === input.plot_id);
  if (!plot) return error(403, 'You can only add inventory to your own plots');
  const produce = produceTypes.find((p) => p.id === input.produce_type_id);
  if (!produce) return error(422, 'Unknown produce type');

  const fieldErrors = validateInventory({
    plot_id: input.plot_id,
    produce_type_id: input.produce_type_id,
    quantity: String(input.quantity),
    unit: input.unit,
    grade: input.grade,
    expected_harvest_date: input.expected_harvest_date,
    asking_price_kes: centsToKesInput(input.asking_price_cents),
  });
  if (Object.keys(fieldErrors).length) {
    return error(422, 'Validation failed', fieldErrors);
  }

  const created: InventoryItem = {
    id: `inv-${Date.now()}`,
    plot_id: plot.id,
    plot_name: plot.name,
    produce_type_id: produce.id,
    produce_type_name: produce.name,
    quantity: input.quantity,
    unit: input.unit,
    grade: input.grade,
    expected_harvest_date: input.expected_harvest_date,
    asking_price_cents: input.asking_price_cents,
    status: 'available',
    created_at: new Date().toISOString(),
  };
  inventory.unshift(created);
  return json(201, created);
}

function patchInventory(farmerId: string, id: string, input: Partial<InventoryWrite>): HttpResult {
  const item = ownedItems(farmerId).find((row) => row.id === id);
  if (!item) return error(404, 'Inventory item not found');
  if (item.status === 'sold') return error(409, 'Sold inventory cannot be edited');
  if (input.quantity !== undefined && input.quantity <= 0) {
    return error(422, 'Validation failed', { quantity: 'Quantity must be greater than zero' });
  }
  Object.assign(item, input);
  if (input.produce_type_id) {
    const produce = produceTypes.find((p) => p.id === input.produce_type_id);
    if (produce) item.produce_type_name = produce.name;
  }
  return json(200, item);
}

function deleteInventory(farmerId: string, id: string): HttpResult {
  const item = ownedItems(farmerId).find((row) => row.id === id);
  if (!item) return error(404, 'Inventory item not found');
  if (item.status === 'sold') return error(409, 'Sold inventory cannot be deleted');
  const index = inventory.findIndex((row) => row.id === id);
  if (index >= 0) inventory.splice(index, 1);
  return json(204, null);
}
