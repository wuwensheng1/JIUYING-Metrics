import { authApi } from '../authApi';

vi.mock('../api', () => ({
  apiGet: vi.fn(() => Promise.resolve({})),
  apiPost: vi.fn(() => Promise.resolve({})),
  apiPut: vi.fn(() => Promise.resolve({})),
}));

import { apiGet, apiPost } from '../api';

describe('authApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('login calls POST /auth/login with correct params', async () => {
    const params = { username: 'admin', password: '123456' };
    await authApi.login(params);
    expect(apiPost).toHaveBeenCalledWith('/auth/login', params);
  });

  it('register calls POST /auth/register with correct data', async () => {
    const data = { username: 'newuser', password: 'pass', email: 'test@test.com' };
    await authApi.register(data);
    expect(apiPost).toHaveBeenCalledWith('/auth/register', data);
  });

  it('refreshToken calls POST /auth/refresh with correct params', async () => {
    const refreshToken = 'refresh-token-123';
    await authApi.refreshToken(refreshToken);
    expect(apiPost).toHaveBeenCalledWith('/auth/refresh', { refreshToken });
  });

  it('getMe calls GET /auth/me', async () => {
    await authApi.getMe();
    expect(apiGet).toHaveBeenCalledWith('/auth/me');
  });
});
