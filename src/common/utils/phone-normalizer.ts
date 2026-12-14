export function normalizePhone(phone: string): string {
  // Basic normalization for Ethiopian numbers
  // Remove spaces, dashes, etc.
  let normalized = phone.replace(/[\s\-\(\)]/g, '');
  
  if (normalized.startsWith('0')) {
    normalized = '+251' + normalized.substring(1);
  } else if (normalized.startsWith('9')) {
    normalized = '+251' + normalized;
  }
  
  return normalized;
}
