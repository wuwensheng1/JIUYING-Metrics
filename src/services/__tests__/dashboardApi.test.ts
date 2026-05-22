import { dashboardApi } from '../dashboardApi';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
  apiDelete: vi.fn(() => Promise.resolve({})),
  PageResult: undefined,
}));

import { apiGet, apiPost, apiPut, apiDelete } from '../api';

describe('dashboardApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('list calls GET /dashboard/list', async () => {
    await dashboardApi.list();
    expect(apiGet).toHaveBeenCalledWith('/dashboard/list');
  });

  it('create calls POST /dashboard with data', async () => {
    const data = { name: 'test dashboard', description: 'desc' };
    await dashboardApi.create(data);
    expect(apiPost).toHaveBeenCalledWith('/dashboard', data);
  });

  it('updateLayout calls PUT /dashboard/:id/layout with data', async () => {
    const data = { layout: '{"cols":[]}' };
    await dashboardApi.updateLayout(1, data);
    expect(apiPut).toHaveBeenCalledWith('/dashboard/1/layout', data);
  });

  it('delete calls DELETE /dashboard/:id', async () => {
    await dashboardApi.delete(1);
    expect(apiDelete).toHaveBeenCalledWith('/dashboard/1');
  });

  it('getById calls GET /dashboard/:id', async () => {
    await dashboardApi.getById(1);
    expect(apiGet).toHaveBeenCalledWith('/dashboard/1');
  });

  it('updateCards calls PUT /dashboard/:id/cards with data', async () => {
    const data = { cards: '[]' };
    await dashboardApi.updateCards(1, data);
    expect(apiPut).toHaveBeenCalledWith('/dashboard/1/cards', data);
  });
});
