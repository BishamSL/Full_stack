import { safeReturnUrl } from './return-url';

describe('safeReturnUrl (open-redirect protection)', () => {
  it('allows in-app paths, including query strings', () => {
    expect(safeReturnUrl('/orders')).toBe('/orders');
    expect(safeReturnUrl('/products?page=2')).toBe('/products?page=2');
  });

  it('falls back for empty values', () => {
    expect(safeReturnUrl(undefined)).toBe('/products');
    expect(safeReturnUrl(null)).toBe('/products');
    expect(safeReturnUrl('')).toBe('/products');
  });

  it('rejects anything that could leave the app', () => {
    for (const evil of [
      'https://evil.example',
      'http://evil.example/x',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      'orders',
    ]) {
      expect(safeReturnUrl(evil)).toBe('/products');
    }
  });
});
