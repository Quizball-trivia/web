import { describe, expect, it } from 'vitest';
import { isLongWord, withBreaks } from '../zoneMatch.words';

const shown = (name: string) => withBreaks(name).replaceAll('\u00ad', '-');

describe('words on small tiles', () => {
  it('gives long Georgian words places to break between syllables', () => {
    expect(shown('ნიდერლანდები')).toBe('ნიდერ-ლან-დები');
    expect(shown('მანჩესტერ სიტი')).toBe('მან-ჩეს-ტერ სიტი');
  });
  it('never starts a line with a Russian sign or й', () => {
    for (const name of ['Премьер-лига', 'межрайонный']) expect(shown(name)).not.toMatch(/-[ьъй]/);
  });
  it('leaves short words and Latin names as they are', () => {
    for (const name of ['სერია A', 'Goalkeepers', 'World Cup']) expect(withBreaks(name)).toBe(name);
  });
  it('knows a word too long for a pill', () => {
    expect(isLongWord('არასწორია')).toBe(true);
    expect(isLongWord('Thinking…')).toBe(false);
    expect(isLongWord('სწორია', 8)).toBe(true);
    expect(isLongWord('სწორია', 10)).toBe(false);
  });
});
