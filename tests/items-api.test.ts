import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { NextRequest } from 'next/server';

// Mocks
const dbConnectMock = vi.fn();
const getCurrentUserMock = vi.fn();
const findMock = vi.fn();
const countDocumentsMock = vi.fn();
const categoryFindByIdMock = vi.fn();
const saveMock = vi.fn();
const populateMock = vi.fn();

// Reusable chain for Item.find
const findChain = {
  populate: vi.fn(() => findChain),
  sort: vi.fn(() => findChain),
  skip: vi.fn(() => findChain),
  limit: vi.fn(() => findChain),
  lean: vi.fn(),
};

vi.mock('@/lib/mongodb', () => ({
  __esModule: true,
  default: (...args: unknown[]) => dbConnectMock(...args),
}));

vi.mock('@/lib/auth', () => ({
  getCurrentUser: (...args: unknown[]) => getCurrentUserMock(...args),
}));

vi.mock('@/lib/models/Item', () => {
  const ItemMock = vi.fn().mockImplementation((data) => ({
    ...data,
    save: saveMock,
    populate: populateMock,
    toObject: () => ({ ...data, securityAnswerHash: 'hidden' }),
  }));

  return {
    Item: Object.assign(ItemMock, {
      find: (...args: unknown[]) => findMock(...args),
      countDocuments: (...args: unknown[]) => countDocumentsMock(...args),
    }),
    STATUS_TRANSITIONS: {
      found: ['claimed', 'returned'],
      claimed: ['returned'],
      returned: [],
    },
    TERMINAL_STATUSES: ['returned'],
  };
});

vi.mock('@/lib/models/Category', () => ({
  Category: {
    findById: (...args: unknown[]) => categoryFindByIdMock(...args),
  },
}));

// Handlers under test
import { GET as getItems, POST as createItem } from '@/app/api/items/route';

function makeRequest(url: string, body?: unknown): Partial<NextRequest> {
  return {
    url,
    headers: new Headers(),
    json: body ? async () => body : async () => ({}),
  };
}

describe('Items API route', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    dbConnectMock.mockResolvedValue(undefined);
    getCurrentUserMock.mockResolvedValue({ _id: 'user1', role: 'user' });
    findMock.mockReturnValue(findChain);
    findChain.lean.mockResolvedValue([
      { _id: '1', title: 'Wallet', securityAnswerHash: 'secret' },
    ]);
    countDocumentsMock.mockResolvedValue(1);
    categoryFindByIdMock.mockResolvedValue({ _id: 'cat1', name: 'Category' });
    saveMock.mockResolvedValue(undefined);
    populateMock.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('GET returns paginated items and strips sensitive fields', async () => {
    const res = await getItems(makeRequest('http://localhost/api/items?page=1&limit=1') as NextRequest);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.items[0].securityAnswerHash).toBeUndefined();
    expect(body.data.pagination).toMatchObject({ page: 1, limit: 1, total: 1 });
  });

  it('GET returns 500 when database connection fails', async () => {
    dbConnectMock.mockRejectedValueOnce(new Error('db fail'));
    const res = await getItems(makeRequest('http://localhost/api/items') as NextRequest);
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.code).toBe('DATABASE_ERROR');
  });

  it('POST rejects unauthenticated requests', async () => {
    getCurrentUserMock.mockResolvedValueOnce(null);
    const res = await createItem(
      makeRequest('http://localhost/api/items', {
        title: 'Watch',
        description: 'Black watch',
        categoryId: 'cat1',
        location: 'Library',
      }) as NextRequest
    );
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe('UNAUTHORIZED');
  });

  it('POST enforces image limit validation', async () => {
    const res = await createItem(
      makeRequest('http://localhost/api/items', {
        title: 'Watch',
        description: 'Black watch',
        categoryId: 'cat1',
        location: 'Library',
        images: ['a', 'b', 'c', 'd'],
      }) as NextRequest
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('POST creates an item and returns sanitized payload', async () => {
    const res = await createItem(
      makeRequest('http://localhost/api/items', {
        title: 'Watch',
        description: 'Black watch',
        categoryId: 'cat1',
        location: 'Library',
      }) as NextRequest
    );

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.data.item.title).toBe('Watch');
    expect(body.data.item.securityAnswerHash).toBeUndefined();
    expect(categoryFindByIdMock).toHaveBeenCalledWith('cat1');
    expect(saveMock).toHaveBeenCalled();
  });
});

