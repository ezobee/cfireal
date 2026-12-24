import hero1 from '../assets/hero/hero-1.jpg';
import hero2 from '../assets/hero/hero-2.jpg';
import hero3 from '../assets/hero/hero-3.jpg';
import hero4 from '../assets/hero/hero-4.jpg';
import hero5 from '../assets/hero/hero-5.jpg';
import hero6 from '../assets/hero/hero-6.jpg';

export interface HeroSlide {
  src: string;
  alt: string;
}

export interface EditableHeroSlide {
  url: string;
  alt: string;
}

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  { src: hero1, alt: 'CFi student lifting hand in worship' },
  { src: hero2, alt: 'CFi students dancing in joyful celebration' },
  { src: hero3, alt: 'CFi member smiling and praising with hands raised' },
  { src: hero4, alt: 'CFi student smiling in the auditorium' },
  { src: hero5, alt: 'CFi students worshipping passionately together' },
  { src: hero6, alt: 'CFi student celebrating joyously with friends' },
];

export const MAX_HERO_SLIDES = 10;

export function isSafeHeroImageUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    trimmed.startsWith('assets/') ||
    /^data:image\/(webp|jpeg|jpg|png|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return true;
  }
  return false;
}

/**
 * Parses `copy.home_hero_slides_json` into a clean list of editable slides.
 * Returns an empty array if unset or invalid.
 */
export function parseEditableHeroSlides(raw?: string): EditableHeroSlide[] {
  if (!raw || typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, MAX_HERO_SLIDES)
      .map((entry) => ({
        url: typeof entry?.url === 'string' ? entry.url.trim() : '',
        alt: typeof entry?.alt === 'string' ? entry.alt.trim().slice(0, 140) : '',
      }))
      .filter((entry) => isSafeHeroImageUrl(entry.url));
  } catch {
    return [];
  }
}

/**
 * Resolves which slides to render on the public homepage hero:
 * 1. Custom slideshow JSON (`home_hero_slides_json`) if non-empty
 * 2. Legacy single photo (`home_hero_image_url`) if set
 * 3. Bundled 6 default CFi fellowship photos
 */
export function resolveHomepageHeroSlides(copy: Record<string, string>): HeroSlide[] {
  const custom = parseEditableHeroSlides(copy.home_hero_slides_json);
  if (custom.length > 0) {
    return custom.map((slide, idx) => ({
      src: slide.url,
      alt: slide.alt || `CFi campus fellowship highlight ${idx + 1}`,
    }));
  }

  const single = (copy.home_hero_image_url ?? '').trim();
  if (isSafeHeroImageUrl(single)) {
    return [{ src: single, alt: 'Christian Fellowship International campus students' }];
  }

  return DEFAULT_HERO_SLIDES;
}
