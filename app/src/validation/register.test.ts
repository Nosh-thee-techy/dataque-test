import { validatePhone } from './phone';
import { validateNationalId, validatePassword, validateRegister } from './register';

describe('register validation', () => {
  test('accepts a Kenya mobile number in 2547XXXXXXXX form', () => {
    expect(validatePhone('254712345678')).toBeUndefined();
  });

  test('rejects local 07 numbers and short ids', () => {
    expect(validatePhone('0712345678')).toMatch(/2547/);
    expect(validatePhone('25471234567')).toMatch(/12 digits/);
    expect(validateNationalId('12345')).toMatch(/7 or 8/);
  });

  test('requires dependent location fields and a strong enough password', () => {
    const errors = validateRegister({
      full_name: 'Mary Wanjiku',
      national_id: '23456789',
      phone: '254712345678',
      county_id: '',
      sub_county_id: '',
      ward_id: '',
      password: 'short',
    });
    expect(errors.county_id).toBeDefined();
    expect(errors.ward_id).toBeDefined();
    expect(validatePassword('short')).toMatch(/8 characters/);
  });
});
