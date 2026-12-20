import { handleInvoicePaymentFailed } from './invoice-payment-failed';

const mockUpdateSet = jest.fn();
const mockClerk = jest.fn();
const mockLoops = jest.fn();

jest.mock('@/drizzle/schema', () => ({
  UserUsageTable: { userId: 'userId' },
  db: {
    update: jest.fn(() => ({
      set: (s: any) => {
        mockUpdateSet(s);
        return { where: jest.fn().mockResolvedValue(undefined) };
      },
    })),
  },
}));

jest.mock('@/lib/services/clerk', () => ({
  updateClerkMetadata: (...args: any[]) => mockClerk(...args),
}));

jest.mock('@/lib/services/loops', () => ({
  trackLoopsEvent: (...args: any[]) => mockLoops(...args),
}));

function failedInvoice(extra: Record<string, unknown>) {
  return {
    id: 'evt_1',
    type: 'invoice.payment_failed',
    data: {
      object: {
        id: 'in_1',
        customer: 'cus_1',
        customer_email: 'user@example.com',
        amount_due: 1500,
        status: 'open',
        metadata: { userId: 'user_1' },
        ...extra,
      },
    },
  } as any;
}

describe('handleInvoicePaymentFailed', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockClerk.mockResolvedValue(undefined);
    mockLoops.mockResolvedValue(undefined);
  });

  it('keeps access when a subscription renewal fails, since Stripe retries it', async () => {
    const result = await handleInvoicePaymentFailed(
      failedInvoice({ subscription: 'sub_1' })
    );

    expect(result.success).toBe(true);
    expect(mockUpdateSet).not.toHaveBeenCalled();
    expect(mockClerk).not.toHaveBeenCalled();
    expect(mockLoops).toHaveBeenCalledWith(
      expect.objectContaining({ eventName: 'invoice_payment_failed' })
    );
  });

  it('recognises a subscription invoice from the newer parent field', async () => {
    await handleInvoicePaymentFailed(
      failedInvoice({
        subscription: null,
        parent: { subscription_details: { subscription: 'sub_1' } },
      })
    );

    expect(mockUpdateSet).not.toHaveBeenCalled();
  });

  it('ends access when a one-off invoice fails', async () => {
    await handleInvoicePaymentFailed(failedInvoice({ subscription: null }));

    expect(mockUpdateSet).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentStatus: 'payment_failed',
        maxTokenUsage: 0,
      })
    );
    expect(mockLoops).toHaveBeenCalled();
  });
});
