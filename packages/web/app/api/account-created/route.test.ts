const mockCurrentUser = jest.fn();
const mockCapture = jest.fn().mockResolvedValue(undefined);
let mockEnabled = true;

jest.mock('@clerk/nextjs/server', () => ({
  currentUser: () => mockCurrentUser(),
}));
jest.mock('@/lib/server-analytics', () => ({
  captureServerEvent: (...args: unknown[]) => mockCapture(...args),
}));
jest.mock('@/lib/user-management', () => ({
  isUserManagementEnabled: () => mockEnabled,
}));

import { POST } from './route';

const newUser = (overrides = {}) => ({
  id: 'user_new',
  createdAt: Date.now() - 60_000,
  privateMetadata: {},
  ...overrides,
});

describe('POST /api/account-created', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEnabled = true;
  });

  it('records a new web account with its creation time', async () => {
    const user = newUser();
    mockCurrentUser.mockResolvedValue(user);
    expect((await POST()).status).toBe(204);
    expect(mockCapture).toHaveBeenCalledWith(
      'web_account_created',
      {},
      'user_new',
      { uuid: expect.any(String), timestamp: new Date(user.createdAt) }
    );
  });

  it('sends the same event id every time, and a different one per account', async () => {
    const user = newUser();
    mockCurrentUser.mockResolvedValue(user);
    await POST();
    await POST();
    mockCurrentUser.mockResolvedValue(newUser({ id: 'user_other' }));
    await POST();
    const [first, second, other] = mockCapture.mock.calls.map((c) => c[3]);
    expect(second).toEqual(first);
    expect(other.uuid).not.toBe(first.uuid);
  });

  it.each([
    ['an older account', { createdAt: Date.now() - 48 * 60 * 60 * 1000 }],
    ['an account made in the plugin', { privateMetadata: { createdVia: 'plugin' } }],
  ])('ignores %s', async (_name, overrides) => {
    mockCurrentUser.mockResolvedValue(newUser(overrides));
    expect((await POST()).status).toBe(204);
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('refuses a signed-out request', async () => {
    mockCurrentUser.mockResolvedValue(null);
    expect((await POST()).status).toBe(401);
    expect(mockCapture).not.toHaveBeenCalled();
  });

  it('does nothing when self-hosted', async () => {
    mockEnabled = false;
    expect((await POST()).status).toBe(204);
    expect(mockCurrentUser).not.toHaveBeenCalled();
  });
});
