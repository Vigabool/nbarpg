/**
 * Built-page check: plays seeded games on the built page in a browser and records the text of every screen, so a
 * refactor can show that the player sees exactly what they saw before. A companion to check:game (the engine and the
 * summary pages in Node) and check:random (random play): this one covers what only the App renders (the plan,
 * scouting, the board and Horde calls, the ? help, pop-ups, halftime, the final screen and its logs).
 *
 *   npm run check:page                    build this checkout, play, and save the screens (scripts/.page-check/here.json)
 *   npm run check:page -- --base main     also build and play that commit (a git worktree), and compare
 *   npm run check:page -- --no-build      use the page already in dist/ (for this checkout)
 *   npm run check:page -- --only crypt    one encounter (goblin-horde, crypt, dragon-lair)
 *
 * Each encounter's Quick game is played twice with Coach's Call every possession: on the default settings (the Simple
 * board and the compact summary), then on the Full board with the Detailed summary. On the first possession it opens
 * the scouting report, every ? help label, every enemy and hero card and Horde calls; at halftime and at the end,
 * every tab and both logs. Math.random is seeded (the game's salt) and the clock stands still (the seconds per
 * possession), so two runs of the same page give the same screens; the only differences are real ones.
 *
 * Needs Playwright and Chromium (the session's are found automatically; set CHROMIUM to another binary).
 */
import { execFileSync, execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const BASE = arg('--base');
const ONLY = arg('--only');
const NO_BUILD = args.includes('--no-build');
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const dir = 'prototypes/play-calling';
const outDir = join(root, dir, 'scripts/.page-check');
mkdirSync(outDir, { recursive: true });

const ENCOUNTERS = [
  ['goblin-horde', 'Goblin Raid'],
  ['crypt', 'The Crypt'],
  ['dragon-lair', 'Dragon’s Lair'],
].filter(([id]) => !ONLY || id === ONLY);

// ---------- Playing one page ----------

/** Seeds Math.random (mulberry32) and stops the clock, before the page's own script runs. */
const INIT = `(() => {
  let a = 0x2545f491;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  performance.now = () => 0;
})();`;

/** The visible text of the page (or one element), a line per block, spaces squeezed. */
async function textOf(page, selector = 'body') {
  const t = await page.locator(selector).first().innerText();
  return t
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

async function visible(page, selector) {
  return page
    .locator(selector)
    .first()
    .isVisible()
    .catch(() => false);
}

/** Closes whatever pop-up is open: its Close or Done button, else Escape. */
async function closePopups(page) {
  await page.keyboard.press('Escape');
  await page.waitForTimeout(60);
  for (const s of ['[role=dialog] button:text-is("Close")', 'button:text-is("Done")', 'button:text-is("Close")'])
    if (await visible(page, s)) {
      await page.locator(s).first().click();
      await page.waitForTimeout(60);
    }
}

async function playPage(file) {
  const browser = await chromium.launch(
    existsSync('/opt/pw-browsers/chromium') || process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM ?? '/opt/pw-browsers/chromium' } : {},
  );
  const screens = {};
  const errors = [];
  for (const [id, name] of ENCOUNTERS)
    for (const mode of ['simple', 'detailed']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.addInitScript(INIT);
      page.on('pageerror', (e) => errors.push(`${id}/${mode}: ${e.message}`));
      await page.goto(`file://${file}`);
      await page.waitForSelector('.enc-tile');
      const shots = [];
      const shot = async (label, selector) => shots.push({ label, text: await textOf(page, selector) });
      const click = async (selector) => {
        await page.locator(selector).first().click();
        await page.waitForTimeout(80);
      };
      if (id === ENCOUNTERS[0][0] && mode === 'simple') await shot('title');
      await click(`.enc-tile:has-text("${name}")`);
      await click(`button:text-is("Play ${name}")`);
      await shot('plan');
      await click('button:has-text("Scouting report")');
      await shot('plan: scouting report');
      await click('button:text-is("Tip off")');
      if (mode === 'detailed') {
        await click('button:text-is("Menu")');
        await click('button:text-is("Full")');
        await click('button:text-is("Detailed")');
        await shot('menu');
        await closePopups(page);
      }
      // The first possession: the help, the cards and Horde calls.
      await click('button:text-is("?")');
      await shot('help');
      // Every label's card (a card can cover the labels below it, so click them in the page).
      const tags = await page.locator('.help-layer .help-tag').allInnerTexts();
      for (let i = 0; i < tags.length; i++) {
        await page
          .locator('.help-layer .help-tag')
          .nth(i)
          .evaluate((el) => el.click());
        await page.waitForTimeout(80);
        await shot(`help: ${tags[i].trim()}`, '.help-layer');
      }
      await closePopups(page);
      const cards = await page.locator('button.hcard, button.ecard, button.gob').count();
      for (let i = 0; i < cards; i++) {
        const c = page.locator('button.hcard, button.ecard, button.gob').nth(i);
        if (!(await c.isVisible().catch(() => false))) continue;
        await c.click();
        await page.waitForTimeout(80);
        await shot(`card ${i + 1}`);
        await closePopups(page);
      }
      if (await visible(page, 'button.callsum')) {
        await click('button.callsum');
        await shot('horde calls');
        await closePopups(page);
      }
      // Coach's Call every possession, to the end.
      let p = 0;
      for (let guard = 0; guard < 200; guard++) {
        if (await visible(page, 'button:has-text("Coach’s Call")')) {
          p++;
          await shot(`P${p} board`);
          await click('button:has-text("Coach’s Call")');
          await shot(`P${p} called`);
          await click('button:has-text("Run ▸")');
          await shot(`P${p} summary`);
          continue;
        }
        if (await visible(page, 'button:has-text("Next ▸")')) {
          await click('button:has-text("Next ▸")');
          await shot(`P${p} summary, next`);
          continue;
        }
        if (await visible(page, 'button:has-text("Halftime ▸")')) {
          await click('button:has-text("Halftime ▸")');
          for (const tab of ['Team', 'Heroes', 'Plays']) {
            await click(`button:text-is("${tab}")`);
            await shot(`halftime: ${tab}`);
          }
          await click('button:has-text("Keep the game plan")');
          continue;
        }
        if (await visible(page, 'button:has-text("Final ▸")')) {
          await click('button:has-text("Final ▸")');
          for (const tab of ['Team', 'Heroes', 'Plays']) {
            await click(`button:text-is("${tab}")`);
            await shot(`final: ${tab}`);
          }
          await click('button:text-is("Every beat")');
          await shot('final: every beat');
          break;
        }
        await shot('stuck');
        errors.push(`${id}/${mode}: stuck after P${p} (no button to go on; see the "stuck" screen)`);
        break;
      }
      screens[`${id}/${mode}`] = shots;
      await page.close();
    }
  await browser.close();
  return { screens, errors };
}

// ---------- Building ----------

function build(cwd) {
  console.log(`Building ${cwd === root ? 'this checkout' : cwd}…`);
  execSync(`node ${dir}/build.mjs`, { cwd, stdio: ['ignore', 'ignore', 'inherit'] });
  return join(cwd, dir, 'dist/page.html');
}

function worktree(rev) {
  const wt = join(tmpdir(), `nbarpg-page-check-${rev}`);
  if (!existsSync(wt)) {
    execFileSync('git', ['worktree', 'add', '--detach', wt, rev], { cwd: root, stdio: 'ignore' });
    symlinkSync(join(root, 'node_modules'), join(wt, 'node_modules'));
  }
  return wt;
}

// ---------- Compare ----------

function report(name, run) {
  const n = Object.values(run.screens).reduce((s, x) => s + x.length, 0);
  console.log(`${name}: ${Object.keys(run.screens).length} games, ${n} screens${run.errors.length ? `, ${run.errors.length} errors` : ''}.`);
  for (const e of run.errors.slice(0, 5)) console.log(`  error: ${e}`);
}

/** The screens that differ, with the first lines that differ on each. */
function compare(a, b) {
  let bad = 0;
  for (const game of new Set([...Object.keys(a.screens), ...Object.keys(b.screens)])) {
    const x = a.screens[game] ?? [];
    const y = b.screens[game] ?? [];
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const sa = x[i];
      const sb = y[i];
      if (JSON.stringify(sa) === JSON.stringify(sb)) continue;
      bad++;
      if (bad > 8) continue;
      console.log(`DIFF ${game} · ${sa?.label ?? '(none)'} / ${sb?.label ?? '(none)'}`);
      const la = sa?.text ?? [];
      const lb = sb?.text ?? [];
      let shown = 0;
      for (let k = 0; k < Math.max(la.length, lb.length) && shown < 4; k++)
        if (la[k] !== lb[k]) {
          shown++;
          console.log(`  line ${k + 1}\n    base: ${la[k] ?? '(none)'}\n    now:  ${lb[k] ?? '(none)'}`);
        }
    }
  }
  if (JSON.stringify(a.errors) !== JSON.stringify(b.errors)) {
    bad++;
    console.log('DIFF page errors\n  base: ' + JSON.stringify(a.errors) + '\n  now:  ' + JSON.stringify(b.errors));
  }
  return bad;
}

const herePage = NO_BUILD ? join(root, dir, 'dist/page.html') : build(root);
const here = await playPage(herePage);
writeFileSync(join(outDir, 'here.json'), JSON.stringify(here, null, 1) + '\n');
report('This checkout', here);

if (BASE) {
  const rev = execFileSync('git', ['rev-parse', '--short', BASE], { encoding: 'utf8', cwd: root }).trim();
  const base = await playPage(build(worktree(rev)));
  writeFileSync(join(outDir, `base-${rev}.json`), JSON.stringify(base, null, 1) + '\n');
  report(`Base ${rev}`, base);
  const bad = compare(base, here);
  if (bad) {
    console.log(`${bad} screens differ from ${rev}. The full screens are in ${dir}/scripts/.page-check/.`);
    process.exit(1);
  }
  console.log(`Every screen matches ${rev}.`);
}
process.exit(here.errors.length ? 1 : 0);
