/** Kenya mobile numbers as specified: 2547XXXXXXXX */
export const PHONE_REGEX = /^2547\d{8}$/;

export function validatePhone(value: string): string | undefined {
  const phone = value.trim();
  if (!phone) return 'Phone number is required';
  if (!PHONE_REGEX.test(phone)) {
    return 'Use 2547XXXXXXXX (Kenya mobile, 12 digits)';
  }
  return undefined;
}
