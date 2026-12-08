import TEXT from 'virtual:coach-text';

/*
 * The Practice coach's words live in coach-text.yaml, so the user can edit them without touching code. A tip's text is
 * looked up by its key; `{name}` placeholders are filled from `vars` (an empty one drops out cleanly), the YAML's line
 * breaks become spaces, and straight apostrophes become curly ones to match the rest of the game.
 */
type Vars = Record<string, string | number | undefined>;

/** One piece of a tip: 'key' for its text, 'key.field' for another line in its entry. */
export function coach(path: string, vars: Vars = {}): string {
  const [key, field = 'text'] = path.split('.');
  const raw = TEXT[key]?.[field];
  if (raw === undefined) return `[coach-text.yaml: no ${path}]`;
  return raw
    .replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k] ?? '') : m))
    .replace(/'/g, '’')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * A coach step's words: its title and text, and its button label when the step has a button (`button`: the code decides
 * which steps have one; the YAML only names it, Next by default).
 */
export function tip(key: string, vars: Vars = {}, button = false): { title?: string; text: string; ok?: string } {
  const e = TEXT[key];
  const curly = (x?: string) => x?.replace(/'/g, '’');
  return { title: curly(e?.title), text: coach(key, vars), ...(button ? { ok: curly(e?.button) ?? 'Next' } : {}) };
}
