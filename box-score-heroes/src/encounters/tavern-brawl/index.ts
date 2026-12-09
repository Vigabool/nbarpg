// The Tavern Brawl: grab a chair (see docs/concept-tavern-brawl.md). An entry encounter: every item on the floor is one of
// the game's own keywords (Crit, a heal, Pierce, Armor, Disabled, Exposed), one new item a quarter.
import type { EncounterDef } from '../types';
import { CLASS_INFO } from '../../content';
import { brawlValue } from './bot';
import { ITEMS, atTipOff, brawlOf, eyeItem, finisherTarget, itemFor, mostHurt, balladDue } from './rules';
import { brawlEnd, brawlStrikeBonus, brawlTurn, brawlTurnStart, throwOut } from './turn';
import { activeHeroes, calledHero, onField, snapshot } from '../../engine';

export const tavernBrawl: EncounterDef = {
  id: 'tavern-brawl',
  seedSalt: 517203,
  minionHp: (t) => t.brawlerHp,
  minionPoints: (t) => t.brawlerPoints,
  // A few brawlers at tip-off; more stagger in every enemy turn (turn.ts).
  minionCount: (_teams, t) => t.brawlStart,
  minionsAtTipOff: true,
  openers: ['hexer'],
  champion(e, _c, t) {
    if (e.kind === 'cutthroat') e.quick = true;
    if (e.kind === 'ogre') e.armor = t.brawlWrestlerArmor;
    if (e.kind === 'bouncer') e.armor = t.brawlGrogArmor;
    if (e.kind === 'shaman') e.fuse = t.brawlBalladEvery;
  },
  // Brick from tip-off; the Pickpocket on P2 (held to Q2 and called in early); the Arm-Wrestler and Knives in Q2;
  // Lute in Q3. Grog wades in at halftime.
  quarters: (rest, t) =>
    rest.forEach((e) => (e.quarter = e.quarter || { cutthroat: t.brawlPickpocketP > 1 ? 2 : 1, ogre: 2, sharpshooter: 2, shaman: 3 }[e.kind as string] || 1)),
  beforeArrivals(g, q) {
    if (g.possession >= g.tuning.brawlPickpocketP - 1)
      for (const e of g.enemies) if (e.kind === 'cutthroat' && !e.arrived && e.hp > 0 && e.quarter > q) e.quarter = q;
  },
  bossQuarter: 3,
  initialState: (t) => ({
    brawl: {
      floor: atTipOff(t),
      met: atTipOff(t),
      rot: 0,
      armed: 0,
      ballad: false,
      out: {},
      used: {},
      brickGot: 0,
      damagesPts: 0,
      balladPts: 0,
      throwPts: 0,
      throws: 0,
      thrown: 0,
      broken: 0,
    },
  }),
  standIns: true,
  destroyedText: { what: 'closing time', why: 'the Prancing Griffin is quiet, and everyone else is out cold' },
  sanctuaryText: () => 'the brawlers are held back from the furniture and every hero has Armor +3, this enemy turn and the next',
  // The finisher grabs an item off the floor: its keyword goes on the shot.
  onShot(g, cls, parts, shot) {
    const b = g.brawl;
    const item = b && itemFor(g, shot);
    if (!b || !item) return;
    b.floor = b.floor.filter((i) => i !== item);
    b.used[item] = (b.used[item] ?? 0) + 1;
    if (b.eyed === item) b.eyed = undefined;
    const t = g.tuning;
    const name = `${ITEMS[item].icon} ${ITEMS[item].name}`;
    const did = (what: string) => (b.grab = { item, cls, what });
    switch (item) {
      case 'chair':
        parts.push(`grabs the ${name}: Crit`);
        did('Crit');
        return { crit: true };
      case 'poker':
        parts.push(`grabs the ${name}: Pierce`);
        did('Pierce');
        return { pierce: true };
      case 'mug': {
        const h = mostHurt(g);
        if (h) {
          const healed = Math.min(t.brawlMugHeal, h.maxHp - h.hp);
          h.hp += healed;
          parts.push(`the ${name} heals the ${CLASS_INFO[h.cls].name} ${healed}`);
          did(`heals the ${CLASS_INFO[h.cls].name} ${healed}`);
        } else {
          parts.push(`grabs the ${name}: nobody needs it`);
          did('nobody needed healing');
        }
        return;
      }
      case 'lid': {
        const h = calledHero(g);
        if (h && activeHeroes(g).includes(h)) {
          h.armor += t.brawlLidArmor;
          parts.push(`tosses the ${name}: the ${CLASS_INFO[h.cls].name} has Armor +${t.brawlLidArmor}`);
          did(`Armor +${t.brawlLidArmor} on the ${CLASS_INFO[h.cls].name}`);
        } else {
          parts.push(`grabs the ${name}: nobody to cover`);
          did('nobody to cover');
        }
        return;
      }
      case 'bottle':
        b.bottle = true;
        parts.push(`swings the ${name}: Disable`);
        did('Disables the target');
        return;
      case 'rug':
        for (const e of onField(g)) e.exposed = Math.max(1, e.exposed);
        parts.push(`pulls the ${name}: every enemy Exposed`);
        did('every enemy Exposed');
        return;
    }
  },
  // The Bottle: the finisher's target is Disabled once the shot lands.
  afterStep(g, frames, step) {
    const b = g.brawl;
    if (!b?.bottle || !step.fin) return;
    b.bottle = false;
    const f = [...frames].reverse().find((x) => x.kind === 'step');
    const e = f && g.enemies.find((x) => x.id === f.target && x.hp > 0);
    if (e) {
      e.disabled = true;
      if (e.kind === 'shaman' && e.fuse === 1) e.fuse = g.tuning.brawlBalladEvery;
    }
  },
  onFinisher(g, cls) {
    if (g.brawl) g.brawl.lastFinisher = cls;
  },
  // The rival who swings in the new call eyes an item on the floor.
  onHordeCall: (g) => {
    if (g.brawl) eyeItem(g);
  },
  heroTarget: (g, rule, heroes) => (rule === 'finisher' ? finisherTarget(g, heroes) : undefined),
  hordeStep(g, kind, actor, call, frames) {
    if (kind === 'throw') throwOut(g, actor, call, frames);
  },
  strikeBonus: (g, actor) => brawlStrikeBonus(g, actor),
  // Any damage on Lute while he's about to play breaks off the Ballad.
  afterHit(g, e, dealt, _by, note) {
    if (g.brawl && dealt > 0 && balladDue(e)) {
      e.fuse = g.tuning.brawlBalladEvery;
      note(`the ${e.name}’s Ballad breaks off`);
    }
  },
  onTakedown(g, e, _by, k) {
    if (!g.brawl) return;
    if (e.kind === 'bouncer') {
      brawlOf(g).grogDownAt = g.possession;
      k.text += ': no more brawlers stagger in';
    } else if (e.champ && !e.boss && !e.returned && e.returnAt === undefined && g.tuning.brawlComeback > 0) {
      // Nobody dies in a bar fight: a rival knocked out cold staggers back up once.
      e.returnAt = g.possession + g.tuning.brawlComeback;
      k.text += ` (out cold: back up in ${g.tuning.brawlComeback} possession${g.tuning.brawlComeback === 1 ? '' : 's'})`;
    }
  },
  // A rival back up after being out cold: half HP, and his second takedown is worth half.
  returns(g, e, frames) {
    if (!g.brawl) return false;
    e.returned = true;
    e.hp = Math.ceil(e.maxHp / 2);
    e.points = Math.ceil(e.points / 2);
    frames.push({
      game: snapshot(g),
      text: `${e.name} staggers back up with ${e.hp} HP (worth ${e.points} now).`,
      side: 'horde',
      actor: e.id,
      tag: { ev: 'returns', who: e.name, hp: e.hp },
    });
    return true;
  },
  turnStart: (g, frames) => {
    brawlTurnStart(g, frames);
  },
  objective: (g, t) => brawlTurn(g, t.frames),
  endOfPossession: (g, frames) => {
    brawlEnd(g, frames);
  },
  objectiveValue: brawlValue,
};
