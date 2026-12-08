/** The Practice coach's words, from coach-text.yaml (see `coachText` in vite.config.ts). */
declare module 'virtual:coach-text' {
  const text: Record<string, Record<string, string>>;
  export default text;
}
