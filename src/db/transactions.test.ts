import { runMigrations } from './migrate';
import { createTestDb, type TestDb } from './testing/sqliteAdapter';
import { createTransaction, listTransactions, updateTransaction } from './transactions';

let mockDb: TestDb;
jest.mock('./database', () => ({ getDatabase: async () => mockDb }));

beforeEach(async () => {
  mockDb = await createTestDb();
  await runMigrations(mockDb);
  await mockDb.execAsync(`
    INSERT INTO categories (id, type, name) VALUES ('cat_food', 'expense', 'Food');
    INSERT INTO payment_methods (id, name) VALUES ('pm_cash', 'Cash');
  `);
});

const base = {
  type: 'expense' as const,
  amount: { currency: 'INR', cents: 45000 },
  categoryId: 'cat_food',
  date: '2026-12-07',
};

describe('transactions repository', () => {
  it('stores what was bought and where, trimmed', async () => {
    const t = await createTransaction({ ...base, note: '  Rice and oil ', place: ' Bhatbhateni ' });
    expect(t.note).toBe('Rice and oil');
    expect(t.place).toBe('Bhatbhateni');
  });

  it('treats blank remarks as empty', async () => {
    const t = await createTransaction({ ...base, note: '   ', place: '' });
    expect(t.note).toBeUndefined();
    expect(t.place).toBeUndefined();
  });

  it('clears note, place and payment method when the edit sends them empty', async () => {
    const t = await createTransaction({ ...base, note: 'Rice', place: 'Shop', paymentMethodId: 'pm_cash' });
    const updated = await updateTransaction(t.id, { ...base, note: undefined, place: '', paymentMethodId: undefined });
    expect(updated?.note).toBeUndefined();
    expect(updated?.place).toBeUndefined();
    expect(updated?.paymentMethodId).toBeUndefined();
  });

  it('keeps fields that a partial update does not mention', async () => {
    const t = await createTransaction({ ...base, note: 'Rice', place: 'Shop', paymentMethodId: 'pm_cash' });
    const updated = await updateTransaction(t.id, { amount: { currency: 'INR', cents: 50000 } });
    expect(updated).toMatchObject({ note: 'Rice', place: 'Shop', paymentMethodId: 'pm_cash' });
    expect(updated?.amount.cents).toBe(50000);
  });

  it('searches by place as well as note', async () => {
    await createTransaction({ ...base, note: 'Momo', place: 'Thamel' });
    await createTransaction({ ...base, note: 'Bus fare' });
    const found = await listTransactions({ search: 'thamel' });
    expect(found.map((t) => t.note)).toEqual(['Momo']);
  });
});
