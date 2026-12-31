const mockGetUser = jest.fn();
const mockSearch = jest.fn();
const mockList = jest.fn();
const mockCreatePortal = jest.fn();

jest.mock('@clerk/nextjs/server', () => ({
  auth: async () => ({ userId: 'user_1' }),
  clerkClient: async () => ({ users: { getUser: mockGetUser } }),
}));
jest.mock('stripe', () => ({
  __esModule: true,
  default: jest.fn(() => ({
    subscriptions: { search: mockSearch, list: mockList },
    billingPortal: { sessions: { create: mockCreatePortal } },
  })),
}));

import { getBillingPortalUrl } from './actions';

const subscription = (status: string, customer: string, created: number) => ({
  status,
  customer,
  created,
  metadata: { userId: 'user_1' },
});

async function portalCustomer() {
  await getBillingPortalUrl();
  return mockCreatePortal.mock.calls[0]?.[0].customer;
}

describe('getBillingPortalUrl', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetUser.mockResolvedValue({
      publicMetadata: { stripe: { customerId: 'cus_old' } },
    });
    mockSearch.mockResolvedValue({ data: [] });
    mockList.mockResolvedValue({ data: [] });
    mockCreatePortal.mockResolvedValue({ url: 'https://billing.stripe.test' });
  });

  it('opens the new customer for someone who canceled and started a new trial', async () => {
    mockSearch.mockResolvedValue({
      data: [
        subscription('canceled', 'cus_old', 1),
        subscription('trialing', 'cus_new', 2),
      ],
    });
    expect(await portalCustomer()).toBe('cus_new');
  });

  it('opens the newest running subscription', async () => {
    mockSearch.mockResolvedValue({ data: [subscription('active', 'cus_first', 1)] });
    mockList.mockResolvedValue({ data: [subscription('active', 'cus_second', 2)] });
    expect(await portalCustomer()).toBe('cus_second');
  });

  it('uses the stored customer when nothing is running', async () => {
    mockSearch.mockResolvedValue({ data: [subscription('past_due', 'cus_old', 1)] });
    expect(await portalCustomer()).toBe('cus_old');
  });

  it('uses the stored customer when the lookup fails', async () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    mockSearch.mockRejectedValue(new Error('Stripe search is down'));
    expect(await portalCustomer()).toBe('cus_old');
  });

  it('finds a customer from any subscription when none is stored', async () => {
    mockGetUser.mockResolvedValue({ publicMetadata: {} });
    mockSearch.mockResolvedValue({ data: [subscription('canceled', 'cus_past', 1)] });
    expect(await portalCustomer()).toBe('cus_past');
  });
});
