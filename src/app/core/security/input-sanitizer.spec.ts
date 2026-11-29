import {
  hasValidImageMagicBytes,
  isAllowedImageMime,
  isSafeImageSource,
  isSafeSlug,
  isValidStoredGarment,
  sanitizePlainText,
} from './input-sanitizer';

describe('input-sanitizer security utilities', () => {
  it('strips HTML tags, control characters, and enforces max length', () => {
    const dirty = '  <script>alert(1)</script> Traje\u0000 Azul\u200B  ';
    expect(sanitizePlainText(dirty, 100)).toBe('scriptalert(1)/script Traje Azul');
    expect(sanitizePlainText('Traje largo', 5)).toBe('Traje');
  });

  it('allows only safe local catalog images and raster base64 data URLs', () => {
    expect(isSafeImageSource('images/catalog/traje-cruzado-azul.jpg')).toBe(true);
    expect(isSafeImageSource('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageSource('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);

    // Must block XSS vectors, SVG scripts, and external URLs
    expect(isSafeImageSource('javascript:alert(1)')).toBe(false);
    expect(isSafeImageSource('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
    expect(isSafeImageSource('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isSafeImageSource('https://evil.example/tracker.jpg')).toBe(false);
    expect(isSafeImageSource('../etc/passwd')).toBe(false);
  });

  it('validates slugs strictly to block PostgREST query operator injection', () => {
    expect(isSafeSlug('traje-cruzado-azul-medianoche')).toBe(true);
    expect(isSafeSlug('traje.or.(1=1)')).toBe(false);
    expect(isSafeSlug('slug;drop-table')).toBe(false);
    expect(isSafeSlug('')).toBe(false);
  });

  it('validates real image binary magic bytes and rejects spoofed files', async () => {
    const validPngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const validPng = new File([validPngBytes], 'foto.png', { type: 'image/png' });
    expect(await hasValidImageMagicBytes(validPng)).toBe(true);

    const fakeJpg = new File(['<svg onload="alert(1)"></svg>'], 'fake.jpg', {
      type: 'image/jpeg',
    });
    expect(await hasValidImageMagicBytes(fakeJpg)).toBe(false);
    expect(isAllowedImageMime('image/svg+xml')).toBe(false);
  });

  it('rejects tampered localStorage garment records with unsafe image URLs', () => {
    expect(
      isValidStoredGarment({
        id: '1',
        code: 'EX-1',
        slug: 'traje-seguro',
        section: 'creadas',
        name: 'Traje Seguro',
        subtitle: 'Descripcion',
        category: 'trajes-a-medida',
        year: 2026,
        images: [{ url: 'javascript:alert(1)', alt: 'xss', isPrimary: true }],
      }),
    ).toBe(false);
  });
});
