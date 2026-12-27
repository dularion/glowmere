import { PATTERNS, WORDS } from './de.ts';

/**
 * The game's texts are written in English in the code. German comes from a dictionary keyed by the
 * English text (de.ts), looked up where a text is put on the screen. A text without an entry stays English.
 */
export type Lang = 'en' | 'de';

const KEY = 'glimmerholt.lang';
const saved = localStorage.getItem(KEY);
export const lang: Lang = saved === 'en' || saved === 'de' ? saved : navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';

/** Remembers the language on this device. It takes effect when the page is loaded again. */
export function setLang(next: Lang): void {
  localStorage.setItem(KEY, next);
}

/** The text in the player's language. */
export function tr(text: string): string {
  if (lang === 'en' || !text) return text;
  const word = WORDS[text];
  if (word !== undefined) return word;
  for (const [pattern, build] of PATTERNS) {
    const match = pattern.exec(text);
    if (match) return build(match, tr);
  }
  return text;
}

/** Translates what is written into the page itself: elements marked data-tr, and marked attributes. */
export function translatePage(): void {
  document.documentElement.lang = lang;
  for (const element of document.querySelectorAll<HTMLElement>('[data-tr]')) element.textContent = tr((element.textContent ?? '').trim());
  for (const element of document.querySelectorAll<HTMLElement>('[data-tr-label]')) element.setAttribute('aria-label', tr(element.getAttribute('aria-label') ?? ''));
  for (const element of document.querySelectorAll<HTMLInputElement>('[data-tr-placeholder]')) element.placeholder = tr(element.placeholder);
  document.title = tr(document.title);
}
