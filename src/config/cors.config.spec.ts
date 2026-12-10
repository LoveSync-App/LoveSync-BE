import { isOriginAllowed, parseCorsOrigins } from './cors.config';

describe('CORS allowlist config (LSV2-3)', () => {
  it('parses comma-separated origins cleanly', () => {
    expect(
      parseCorsOrigins('https://app.lovesync.vn, https://admin.lovesync.vn , '),
    ).toEqual(['https://app.lovesync.vn', 'https://admin.lovesync.vn']);
  });

  it('allows requests without Origin header (mobile native clients)', () => {
    expect(isOriginAllowed(undefined, ['https://app.lovesync.vn'], 'production')).toBe(
      true,
    );
  });

  it('allows only configured origins when allowlist is set', () => {
    const allowlist = ['https://app.lovesync.vn'];
    expect(isOriginAllowed('https://app.lovesync.vn', allowlist, 'production')).toBe(
      true,
    );
    expect(isOriginAllowed('https://evil.example.com', allowlist, 'production')).toBe(
      false,
    );
  });

  it('blocks unknown browser origins in production when allowlist is empty', () => {
    expect(isOriginAllowed('http://localhost:3000', [], 'production')).toBe(
      false,
    );
    expect(isOriginAllowed('http://localhost:3000', [], 'development')).toBe(
      true,
    );
    expect(isOriginAllowed('https://evil.example.com', [], 'development')).toBe(
      false,
    );
  });
});
