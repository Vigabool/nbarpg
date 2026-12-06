// Keeps coach-text.yaml in step with the "Practice coach text" Claude Doc, where the user edits the coach's words.
//
//   node prototypes/play-calling/coach-doc.mjs yaml <doc.md>   rewrite coach-text.yaml from the doc's text (markdown)
//   node prototypes/play-calling/coach-doc.mjs md              print the YAML as the doc's markdown (to compare or reseed)
//
// The doc's format: "## Section" headings, then a "### key" heading per tip, with **Title:**, **Button:** and **Text:**
// lines, extra **field:** lines for a tip's variants, and italic notes (_…_ or *…*) that become the YAML's comments.
// Anything before the first section with a tip in it (the doc's title and its "How to edit" part) is skipped.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const here = dirname(fileURLToPath(import.meta.url));
const yamlPath = join(here, 'coach-text.yaml');
const DOC = 'https://claude.ai/artifact/VNGgsmYsr7nsTXAqnPChsS';
const WIDTH = 120;

const HEADER = `# The Practice game's coach: the words of every tip, in the order the walkthrough shows them.
#
# Don't edit this file by hand: it's made from the "Practice coach text" doc, where the user edits the words:
# ${DOC}
# To apply the doc's words: read the doc, save its text as markdown, run
#   node prototypes/play-calling/coach-doc.mjs yaml <that file>
# then check the diff, build and republish (see docs/play-calling-handoff.md, "Coach text").
#
# - title: the tip's heading, after "Coach ·". text: the tip. button: the label of the tip's button, on tips that have
#   one. Other fields are variants the game picks between, or pieces it slots into the text.
# - {name} is filled in by the game; the comment above a tip lists what each one becomes.
# - The game looks each tip up by its key, and the build stops with a message if a tip it needs is missing.
`;

const unescape = (s) => s.replace(/\\([\\`*_{}[\]()#+\-.!>|~<])/g, '$1');
const italic = (s) => {
  const m = /^(?:_(.+)_|\*(.+)\*)$/.exec(s.trim());
  return m ? unescape(m[1] ?? m[2]).trim() : null;
};

function parseDoc(md) {
  const sections = [];
  let section = null;
  let tip = null;
  let note = null;
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    let m;
    if ((m = /^##\s+(?!#)(.+)$/.exec(line))) {
      section = { name: unescape(m[1]).trim(), tips: [] };
      sections.push(section);
      tip = null;
      note = null;
    } else if ((m = /^###\s+(.+)$/.exec(line))) {
      if (!section) throw new Error(`Tip "${m[1]}" comes before any ## section.`);
      tip = { key: unescape(m[1]).trim(), note: null, fields: [] };
      section.tips.push(tip);
      note = null;
    } else if (!tip) {
      continue;
    } else if ((m = /^\*\*([\w-]+):\*\*\s*(.*)$/.exec(line))) {
      const name = m[1].toLowerCase();
      tip.fields.push({ name, value: unescape(m[2]).trim(), note });
      note = null;
    } else if (italic(line) !== null) {
      if (tip.fields.length === 0) tip.note = italic(line);
      else note = italic(line);
    } else {
      // A line that carries on the field above it (a paragraph the doc split in two).
      const last = tip.fields.at(-1);
      if (!last) throw new Error(`Under "${tip.key}": "${line.slice(0, 40)}" isn't a Title:, Button:, Text: or note line.`);
      last.value = `${last.value} ${unescape(line)}`.trim();
    }
  }
  const tips = sections.filter((s) => s.tips.length);
  if (!tips.length) throw new Error('No tips found: expected ### key headings under ## sections.');
  for (const s of tips) {
    for (const t of s.tips) {
      if (!t.fields.some((f) => f.name === 'text')) throw new Error(`Tip "${t.key}" has no **Text:** line.`);
      if (!t.fields.some((f) => f.name === 'title')) throw new Error(`Tip "${t.key}" has no **Title:** line.`);
    }
  }
  return tips;
}

function wrap(text, indent) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    if (line && indent.length + line.length + 1 + w.length > WIDTH) {
      lines.push(indent + line);
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  if (line) lines.push(indent + line);
  return lines.join('\n');
}

const plain = (s) => /^[A-Za-z][^:#'"]*$/.test(s) && !/:\s/.test(s) && !/\s$/.test(s);
const scalar = (s) => (plain(s) ? s : JSON.stringify(s));
const ORDER = ['title', 'button', 'text'];

function toYaml(sections) {
  const out = [HEADER];
  for (const s of sections) {
    const head = `# ── ${s.name} `;
    out.push(`\n${head}${'─'.repeat(Math.max(3, WIDTH - head.length))}\n`);
    for (const t of s.tips) {
      out.push('');
      if (t.note) out.push(wrap(t.note, '# '));
      out.push(`${t.key}:`);
      const rank = (f) => (ORDER.includes(f.name) ? ORDER.indexOf(f.name) : ORDER.length);
      const fields = [...t.fields].sort((a, b) => rank(a) - rank(b));
      for (const f of fields) {
        if (f.note) out.push(wrap(f.note, '  # '));
        if (f.name === 'title' || f.name === 'button') out.push(`  ${f.name}: ${scalar(f.value)}`);
        else out.push(`  ${f.name}: >-\n${wrap(f.value, '    ')}`);
      }
    }
  }
  return (
    out
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^(# ──.*)\n\n\n?/gm, '$1\n\n')
      .trimEnd() + '\n'
  );
}

// The YAML's comments don't survive parsing, so md reads them from the file's lines.
function fromYaml(src) {
  const data = parseYaml(src);
  const sections = [];
  let section = null;
  let pending = [];
  let tip = null;
  const comments = {}; // key -> { note, fields: { name: note } }
  for (const line of src.split('\n')) {
    let m;
    if ((m = /^# ── (.+?) ─+$/.exec(line))) {
      section = { name: m[1], keys: [] };
      sections.push(section);
      pending = [];
    } else if ((m = /^(\s*)# ?(.*)$/.exec(line)) && section) {
      pending.push(m[2]);
    } else if ((m = /^([\w-]+):/.exec(line)) && section) {
      tip = m[1];
      section.keys.push(tip);
      comments[tip] = { note: pending.join(' ') || null, fields: {} };
      pending = [];
    } else if ((m = /^ {2}([\w-]+):/.exec(line)) && tip) {
      if (pending.length) comments[tip].fields[m[1]] = pending.join(' ');
      pending = [];
    }
  }
  return sections.map((s) => ({
    name: s.name,
    tips: s.keys.map((key) => ({
      key,
      note: comments[key].note,
      fields: Object.entries(data[key]).map(([name, value]) => ({
        name,
        value: String(value).replace(/\s+/g, ' ').trim(),
        note: comments[key].fields[name] ?? null,
      })),
    })),
  }));
}

function toMd(sections) {
  const out = [];
  for (const s of sections) {
    out.push(`## ${s.name}`, '');
    for (const t of s.tips) {
      out.push(`### ${t.key}`, '');
      if (t.note) out.push(`_${t.note}_`, '');
      for (const f of t.fields) {
        if (f.note) out.push(`_${f.note}_`, '');
        const label = ORDER.includes(f.name) ? f.name[0].toUpperCase() + f.name.slice(1) : f.name;
        out.push(`**${label}:** ${f.value}`, '');
      }
    }
  }
  return out.join('\n');
}

const [cmd, file] = process.argv.slice(2);
if (cmd === 'yaml' && file) {
  const sections = parseDoc(readFileSync(file, 'utf8'));
  writeFileSync(yamlPath, toYaml(sections));
  const n = sections.reduce((k, s) => k + s.tips.length, 0);
  console.log(`coach-text.yaml: ${n} tips in ${sections.length} sections, from ${file}`);
} else if (cmd === 'md') {
  process.stdout.write(toMd(fromYaml(readFileSync(yamlPath, 'utf8'))));
} else {
  console.error('Usage: node prototypes/play-calling/coach-doc.mjs yaml <doc.md> | md');
  process.exit(1);
}
