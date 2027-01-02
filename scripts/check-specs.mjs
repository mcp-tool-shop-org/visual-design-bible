#!/usr/bin/env node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const failures = [];

function fail(msg) {
  failures.push(msg);
}

function readDoc(relPath) {
  const absPath = path.join(rootDir, relPath);
  if (!existsSync(absPath)) {
    fail(`Missing required document: ${relPath}`);
    return '';
  }
  const content = readFileSync(absPath, 'utf8');
  if (content.trim().length === 0) {
    fail(`Document is empty: ${relPath}`);
  }
  return content;
}

const markdownFiles = [
  'DESIGN_BIBLE_TEMPLATE.md',
  'HANDOFF.md',
  'README.md',
  'CHANGELOG.md',
  'SECURITY.md',
];

const docs = new Map();
for (const relPath of markdownFiles) {
  const text = readDoc(relPath);
  docs.set(relPath, text);
  if (!text) continue;

  // 1. Conflict markers
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^```/.test(line)) {
      inFence = !inFence;
    }
    if (/^(<<<<<<< |=======$|>>>>>>> )/.test(line)) {
      fail(`${relPath}:${i + 1}: unresolved git conflict marker`);
    }
  }
  if (inFence) {
    fail(`${relPath}: unclosed fenced code block`);
  }

  // 2. Relative markdown links
  const linkRe = /\[[^\]]+\]\(([^)]+)\)/g;
  let match;
  while ((match = linkRe.exec(text)) !== null) {
    const rawTarget = match[1].trim();
    if (
      !rawTarget ||
      rawTarget.startsWith('#') ||
      /^(https?:|mailto:)/i.test(rawTarget)
    ) {
      continue;
    }
    const targetPath = rawTarget.split('#')[0].split('?')[0];
    if (!targetPath) continue;
    const resolved = path.resolve(path.dirname(path.join(rootDir, relPath)), targetPath);
    if (!existsSync(resolved)) {
      fail(`${relPath}: broken relative link target "${rawTarget}"`);
    }
  }
}

const template = docs.get('DESIGN_BIBLE_TEMPLATE.md') ?? '';
const handoff = docs.get('HANDOFF.md') ?? '';

// 3. Required sections in DESIGN_BIBLE_TEMPLATE.md
const requiredTemplateHeadings = [
  '## SECTION 0: PROJECT META',
  '## SECTION 1: GLOBAL ART PILLARS',
  '## SECTION 2: FACTION IDENTITY CARDS',
  '## SECTION 3: CROSS-FACTION DESIGN RULES',
  '## SECTION 4: MASTER COMPARISON SHEETS',
  '## SECTION 5: VALIDATION CHECKLIST',
  '## APPENDIX A: PROMPT COMPOSITION FORMULA',
  '## APPENDIX B: GENERATION INFRASTRUCTURE CHECKLIST',
  '## APPENDIX C: DOWNSTREAM CONTRACT MAPPING',
];

for (const heading of requiredTemplateHeadings) {
  if (!template.includes(heading)) {
    fail(`DESIGN_BIBLE_TEMPLATE.md: missing required heading "${heading}"`);
  }
}

// 4. Section 5 validation checklist count matches HANDOFF.md gate count
const section5Match = template.match(
  /## SECTION 5: VALIDATION CHECKLIST[\s\S]*?(?=\n## APPENDIX A:|$)/
);
if (!section5Match) {
  fail('DESIGN_BIBLE_TEMPLATE.md: could not extract Section 5 block');
} else {
  const checklistItems = section5Match[0].match(/^- \[ \] \*\*[^*]+\*\*/gm) ?? [];
  const expectedCount = 12;
  if (checklistItems.length !== expectedCount) {
    fail(
      `DESIGN_BIBLE_TEMPLATE.md: Section 5 has ${checklistItems.length} checklist items (expected ${expectedCount})`
    );
  }
  const gateMentions = [...handoff.matchAll(/(\d+)-point gate/g)].map((m) => Number(m[1]));
  if (gateMentions.length === 0) {
    fail('HANDOFF.md: missing "<N>-point gate" reference for Section 5');
  }
  for (const count of gateMentions) {
    if (count !== checklistItems.length) {
      fail(
        `HANDOFF.md: references "${count}-point gate" but DESIGN_BIBLE_TEMPLATE.md Section 5 has ${checklistItems.length} items`
      );
    }
  }
}

// 5. Appendix A prompt composition slots match HANDOFF.md and environment_fragment rule
const appendixAMatch = template.match(
  /## APPENDIX A: PROMPT COMPOSITION FORMULA[\s\S]*?(?=\n## APPENDIX B:|$)/
);
if (!appendixAMatch) {
  fail('DESIGN_BIBLE_TEMPLATE.md: could not extract Appendix A block');
} else {
  const requiredSlots = [
    'STYLE PREFIX',
    'SPECIES FRAGMENT',
    'CLOTHING FRAGMENT',
    'EQUIPMENT FRAGMENT',
    'POSE',
    'BACKGROUND / ENVIRONMENT',
    'MOOD FRAGMENT',
  ];
  for (const slot of requiredSlots) {
    if (!appendixAMatch[0].includes(slot)) {
      fail(`DESIGN_BIBLE_TEMPLATE.md: Appendix A missing required prompt slot "${slot}"`);
    }
  }
  if (!appendixAMatch[0].includes('environment_fragment')) {
    fail(
      'DESIGN_BIBLE_TEMPLATE.md: Appendix A must document environment_fragment usage alongside BACKGROUND'
    );
  }
}

const handoffAppendixALine = handoff
  .split(/\r?\n/)
  .find((line) => line.includes('Appendix A: Prompt Composition Formula'));
if (!handoffAppendixALine) {
  fail('HANDOFF.md: missing Appendix A summary bullet');
} else {
  for (const token of [
    'style prefix',
    'species',
    'clothing',
    'equipment',
    'pose',
    'background/environment',
    'mood',
  ]) {
    if (!handoffAppendixALine.toLowerCase().includes(token)) {
      fail(`HANDOFF.md: Appendix A summary missing slot "${token}"`);
    }
  }
}

if (!handoff.includes('environment_fragment')) {
  fail('HANDOFF.md: must document environment_fragment alignment with isolated sprite backgrounds');
}

// 6. Appendix C downstream contract mapping covers prompt-craft and portrait-forge
const appendixCMatch = template.match(/## APPENDIX C: DOWNSTREAM CONTRACT MAPPING[\s\S]*$/);
if (!appendixCMatch) {
  fail('DESIGN_BIBLE_TEMPLATE.md: could not extract Appendix C block');
} else {
  for (const token of ['prompt-craft', 'portrait-forge', 'must_have', 'must_not', 'identity_ref', 'EntityDescription']) {
    if (!appendixCMatch[0].includes(token)) {
      fail(`DESIGN_BIBLE_TEMPLATE.md: Appendix C mapping missing "${token}"`);
    }
  }
}

if (failures.length > 0) {
  console.error('Spec consistency check FAILED:');
  for (const f of failures) {
    console.error(`  - ${f}`);
  }
  process.exit(1);
}

console.log(
  `Spec consistency check OK (${markdownFiles.length} Markdown docs, 12-point gate, 7 prompt slots, downstream contract mapping).`
);
