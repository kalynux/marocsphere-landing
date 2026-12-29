import { TestBed } from '@angular/core/testing';
import { PhotoSizes } from '@core/models/catalog';
import { Photo, photoSrcset } from './photo';

const size = (name: string, width: number) => ({ url: `https://img.test/${name}.webp`, width, height: width / 2 });
const SIZES: PhotoSizes = { card: size('card', 480), page: size('page', 960), full: size('full', 1600) };

function render(inputs: Record<string, unknown>) {
  const fixture = TestBed.createComponent(Photo);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  fixture.detectChanges();
  const img = (fixture.nativeElement as HTMLElement).querySelector('img')!;
  return { fixture, img };
}

describe('Photo', () => {
  it('offers the three sizes with their widths', () => {
    const { img } = render({ sizes: SIZES, url: SIZES.full.url, alt: 'Tapis' });
    expect(img.getAttribute('srcset')).toBe(
      'https://img.test/card.webp 480w, https://img.test/page.webp 960w, https://img.test/full.webp 1600w',
    );
    expect(img.src).toBe(SIZES.card.url);
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.alt).toBe('Tapis');
  });

  it('lists once a width that two sizes share', () => {
    const small = size('small', 300);
    expect(photoSrcset({ card: small, page: small, full: small })).toBe('https://img.test/small.webp 300w');
  });

  it('shows the address alone when there are no sizes', () => {
    const { img } = render({ sizes: null, url: 'https://img.test/old.jpg' });
    expect(img.src).toBe('https://img.test/old.jpg');
    expect(img.hasAttribute('srcset')).toBe(false);
  });

  it('falls back to the stand-in without a photo and when it fails', () => {
    expect(render({ url: null }).img.getAttribute('src')).toBe('/images/marrakech1.png');
    const { fixture, img } = render({ sizes: SIZES, url: SIZES.full.url });
    img.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(img.getAttribute('src')).toBe('/images/marrakech1.png');
    expect(img.hasAttribute('srcset')).toBe(false);
  });

  it('loads the first photo of a page at once', () => {
    const { img } = render({ sizes: SIZES, first: true });
    expect(img.hasAttribute('loading')).toBe(false);
    expect(img.getAttribute('fetchpriority')).toBe('high');
  });
});
