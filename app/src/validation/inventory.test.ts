import { validateInventory, validateQuantity } from './inventory';

describe('inventory validation', () => {
  test('blocks negative and zero quantities', () => {
    expect(validateQuantity('0')).toMatch(/greater than zero/);
    expect(validateQuantity('-4')).toMatch(/greater than zero/);
    expect(validateQuantity('12')).toBeUndefined();
  });

  test('requires produce, harvest date and a positive price', () => {
    const errors = validateInventory({
      plot_id: 'plot-1',
      produce_type_id: '',
      quantity: '10',
      unit: 'kg',
      grade: 'A',
      expected_harvest_date: '11/02/2026',
      asking_price_kes: '0',
    });
    expect(errors.produce_type_id).toBeDefined();
    expect(errors.expected_harvest_date).toMatch(/YYYY-MM-DD/);
    expect(errors.asking_price_kes).toMatch(/greater than zero/);
  });
});
