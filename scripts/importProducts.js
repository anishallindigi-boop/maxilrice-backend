'use strict';

/**
 * Parses `product data.docx` (bilingual EN/AR rice catalogue) into MongoDB products,
 * sub-products and categories. Idempotent: products are upserted by slug.
 *
 *   npm run import:products          -> writes to MongoDB
 *   npm run import:products:dry      -> only prints what would be imported
 */

const path = require('path');
const mammoth = require('mammoth');
const { connectToDatabase, mongoose } = require('../src/db');
const { Product, ProductCategory } = require('../src/models');
const { slugify } = require('../src/utils');

const DOCX_PATH = path.resolve(__dirname, '../../product data.docx');
const DRY_RUN = process.argv.includes('--dry-run');

const PROCESS_TYPES = {
  base: '',
  raw: 'Raw',
  steam: 'Steam',
  'white-sella': 'White Sella',
  'creamy-sella': 'Creamy Sella',
  'golden-sella': 'Golden Sella',
};

const NOISE_RE = /^(ENQUIRE NOW|REQUEST A QUOTE|GET A QUOTE|CLICK HERE|Button \(same as|\*Actual specifications|Final grain length|MAXIL AGRO INDUSTRIES\s*[–-])/i;

function isArabic(text) {
  return /[\u0600-\u06FF]/.test(text);
}

function englishPart(line) {
  return line.split('|')[0].trim();
}

function isHeading(line) {
  if (!line.includes('|') || line.length > 180) return false;
  const right = line.split('|').slice(1).join('|');
  return isArabic(right);
}

function cleanHeading(line) {
  return englishPart(line)
    .replace(/^\(?\d+\)?[.)]?\s*/, '')
    .replace(/[:\-–\s]+$/, '')
    .trim();
}

function detectProduct(line) {
  const head = englishPart(line).toUpperCase();
  const code = (head.match(/\b\d{4}\b/) || [])[0];
  if (!code) return null;
  if (!/BASMATI|RICE|SELLA/.test(head)) return null;

  // A real product title is a short "1121 BASMATI RICE" / "1121 GOLDEN SELLA BASMATI RICE" line.
  const isTitle = /^\d{4}\s+(RAW\s+|STEAM\s+|WHITE SELLA\s+|CREAMY SELLA\s+|GOLDEN SELLA\s+)?BASMATI(\s+RICE)?$/.test(head);
  if (!isTitle) return null;

  let process = 'base';
  if (/CREAMY\s+SELLA/.test(head)) process = 'creamy-sella';
  else if (/WHITE\s+SELLA/.test(head)) process = 'white-sella';
  else if (/GOLDEN\s+SELLA/.test(head)) process = 'golden-sella';
  else if (/STEAM/.test(head)) process = 'steam';
  else if (/RAW/.test(head)) process = 'raw';

  const name = `${code} ${PROCESS_TYPES[process] ? `${PROCESS_TYPES[process]} ` : ''}Basmati Rice`.trim();
  return { code, process, key: `${code}-${process}`, name, slug: slugify(name) };
}

function sectionKind(title) {
  const t = title.toUpperCase();
  if (/SPECIFICATION/.test(t)) return 'specs';
  if (/EXPORT MARKET|MARKETS/.test(t)) return 'markets';
  if (/FAQ|FREQUENTLY ASKED|QUESTIONS/.test(t)) return 'faq';
  if (/FEATURE|HIGHLIGHT|BENEFIT|ADVANTAGE|WHY|STRENGTH/.test(t)) return 'features';
  return 'content';
}

function htmlFromLines(lines) {
  const english = lines.filter((l) => !isArabic(l) && l.length > 1);
  const arabic = lines.filter((l) => isArabic(l) && l.length > 1);
  const parts = [
    ...english.map((l) => `<p>${escapeHtml(l)}</p>`),
    ...arabic.map((l) => `<p dir="rtl" lang="ar">${escapeHtml(l)}</p>`),
  ];
  return parts.join('\n');
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function parseSpecs(lines) {
  const clean = lines.filter((l) => !NOISE_RE.test(l) && l.length > 1);
  if (clean[0] && /^specification$/i.test(clean[0])) clean.shift();
  if (clean[0] && /^details$/i.test(clean[0])) clean.shift();

  const rows = [];
  for (let i = 0; i + 1 < clean.length; i += 2) {
    const title = clean[i].trim();
    const value = clean[i + 1].trim();
    if (!title || !value || title.length > 60 || value.length > 120) continue;
    if (/^(actual|final grain length|note)/i.test(title)) break;
    if (isArabic(title) || isArabic(value)) continue;
    rows.push({ title, value });
  }
  return rows;
}

function parseFaq(lines) {
  const items = [];
  let question = '';
  let answer = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || isArabic(line) || NOISE_RE.test(line)) continue;
    if (line.endsWith('?')) {
      if (question) items.push({ question, answer: answer.join(' ') });
      question = line.replace(/^\d+[.)]?\s*/, '');
      answer = [];
    } else if (question) {
      answer.push(line);
    }
  }
  if (question) items.push({ question, answer: answer.join(' ') });
  return items;
}

function parseFeatures(lines) {
  const items = [];
  const clean = lines.filter((l) => !isArabic(l) && l.length > 2 && !NOISE_RE.test(l));
  for (let i = 0; i < clean.length; i += 2) {
    const title = clean[i].trim();
    const text = clean[i + 1] && !clean[i + 1].endsWith('.') ? clean[i + 1].trim() : '';
    if (title.length > 80) continue;
    items.push({ title, text: text === title ? '' : text });
    if (text && !clean[i + 1].endsWith('.')) i += 1;
  }
  return items.slice(0, 12);
}

async function parseDocument() {
  const { value } = await mammoth.extractRawText({ path: DOCX_PATH });
  const lines = value.split(/\r?\n/).map((l) => l.trim());
  const products = new Map();

  let current = null;
  let currentSection = null;

  for (const line of lines) {
    if (!line) continue;

    if (isHeading(line)) {
      const product = detectProduct(line);
      if (product) {
        if (!products.has(product.key)) {
          products.set(product.key, { ...product, intro: [], rawSections: [], headings: new Set() });
        }
        current = products.get(product.key);
        current.headings.add(cleanHeading(line));
        currentSection = null;
        continue;
      }

      if (current) {
        const title = cleanHeading(line);
        current.headings.add(title);
        currentSection = { kind: sectionKind(title), title, lines: [] };
        current.rawSections.push(currentSection);
      }
      continue;
    }

    if (NOISE_RE.test(line) || /^[\d\s\-–|]+$/.test(line)) continue;

    if (currentSection) currentSection.lines.push(line);
    else if (current) current.intro.push(line);
  }

  return products;
}

function buildProduct(draft, categoryId, parentId) {
  const introEnglish = draft.intro.filter((l) => !isArabic(l) && l.length > 40);
  const introArabic = draft.intro.filter((l) => isArabic(l) && l.length > 3);

  let specs = [];
  let exportMarkets = [];
  const contentSections = [];
  let featureItems = [];
  let faqItems = [];

  for (const raw of draft.rawSections) {
    if (raw.kind === 'specs') {
      const parsed = parseSpecs(raw.lines);
      if (parsed.length > specs.length) specs = parsed;
    } else if (raw.kind === 'markets') {
      const marketLine = raw.lines.find((l) => !isArabic(l) && l.includes('|')) || raw.lines[0];
      if (marketLine) {
        const parts = marketLine.split('|').map((p) => p.trim()).filter((p) => p && !isArabic(p));
        if (parts.length > exportMarkets.length) exportMarkets = parts;
      }
    } else if (raw.kind === 'faq') {
      const parsed = parseFaq(raw.lines);
      if (parsed.length > faqItems.length) faqItems = parsed;
    } else if (raw.kind === 'features') {
      const parsed = parseFeatures(raw.lines);
      if (parsed.length > featureItems.length) featureItems = parsed;
    } else {
      const content = htmlFromLines(raw.lines);
      if (content.length > 20) {
        contentSections.push({
          type: 'content',
          title: raw.title,
          content,
          settings: { dropCap: false, align: 'left' },
        });
      }
    }
  }

  const packaging = [];
  for (const row of specs) {
    if (/pack(ing| size| type)/i.test(row.title)) {
      row.value.split('/').map((v) => v.trim()).filter(Boolean).forEach((v) => {
        if (!packaging.includes(v)) packaging.push(v);
      });
    }
  }

  const aglRow = specs.find((s) => /grain length/i.test(s.title));
  const cardLabel = aglRow ? `AGL - ${aglRow.value.replace('*', '').trim()}` : '';
  const description = [
    ...introEnglish.map((l) => `<p>${escapeHtml(l)}</p>`),
    ...introArabic.map((l) => `<p dir="rtl" lang="ar">${escapeHtml(l)}</p>`),
    // Fallback: the schema requires a non-empty description.
    ...(introEnglish.length ? [] : [`<p>${escapeHtml(draft.name)} is a premium Indian Basmati rice variety.</p>`]),
  ].join('\n');
  const shortDescription = introEnglish[0] || `${draft.name} premium Indian Basmati rice, exported worldwide.`;

  const sections = [
    {
      type: 'hero',
      title: draft.name,
      content: `<p>${escapeHtml(shortDescription.slice(0, 220))}</p>`,
      images: [],
      settings: { backgroundImage: '/basmati-rice.png', height: 'md', overlay: true, showBreadcrumb: true },
      isVisible: true,
    },
    ...contentSections.map((s) => ({ ...s, images: [], isVisible: true })),
  ];

  if (specs.length) {
    sections.push({
      type: 'specifications',
      title: 'Rice Specifications',
      content: '',
      images: [],
      settings: {
        specSource: 'manual',
        rows: specs.map((s) => ({ label: s.title, value: s.value })),
      },
      isVisible: true,
    });
  }
  if (featureItems.length) {
    sections.push({
      type: 'features',
      title: 'Key Features',
      content: '',
      images: [],
      settings: { featureItems },
      isVisible: true,
    });
  }
  if (faqItems.length) {
    sections.push({
      type: 'faq',
      title: 'Frequently Asked Questions',
      content: '',
      images: [],
      settings: { items: faqItems },
      isVisible: true,
    });
  }
  if (draft.process === 'base') {
    sections.push({
      type: 'products',
      title: 'Our Variants',
      content: '',
      images: [],
      settings: { source: 'subProducts', cards: [], showEnquire: true, buttonText: 'Enquire Now' },
      isVisible: true,
    });
  }
  sections.push(
    {
      type: 'cta',
      title: 'We Make Every Grain Special',
      content: '',
      images: [],
      settings: {
        ctaText: `Looking for ${draft.name}? Get a custom export quote today.`,
        ctaButtonText: 'Contact Us',
        ctaButtonLink: '/contact-us',
      },
      isVisible: true,
    },
    {
      type: 'blog',
      title: 'Our Blog',
      content: '',
      images: [],
      settings: { limit: 2 },
      isVisible: true,
    },
    {
      type: 'contact',
      title: 'Send Enquiry',
      content: '',
      images: [],
      settings: {},
      isVisible: true,
    }
  );

  const keywords = Array.from(draft.headings)
    .filter((h) => /exporter|supplier|manufacturer|india|karnal|haryana/i.test(h))
    .flatMap((h) => h.split(','))
    .map((k) => k.trim())
    .filter((k) => k && k.length < 70)
    .slice(0, 12);
  if (!keywords.length) keywords.push(draft.name, `${draft.code} Basmati exporter`, 'India basmati rice');

  return {
    name: draft.name,
    slug: draft.slug,
    shortDescription: shortDescription.slice(0, 500),
    description,
    category: categoryId,
    parentProduct: parentId,
    featuredImage: '/basmati-rice.png',
    images: ['/basmati-rice.png'],
    specifications: specs,
    features: featureItems.map((f) => f.title),
    exportMarkets,
    packagingTypes: packaging.length ? packaging : ['PP / BOPP / Non-Woven / Jute / Plastic Pouch'],
    sections: sections.map((s, i) => ({ ...s, _id: `sec_${draft.slug}_${i}` })),
    cardLabel,
    metaTitle: `${draft.name} Exporter & Supplier India | Maxil Agro Industries`,
    metaDescription: shortDescription.slice(0, 160),
    keywords,
    isActive: true,
    featured: draft.process === 'base',
  };
}

async function ensureCategory(name, parentId) {
  const slug = slugify(name);
  let category = await ProductCategory.findOne({ slug });
  if (!category) {
    category = await ProductCategory.create({
      name,
      slug,
      parentCategory: parentId || null,
      isActive: true,
    });
  } else if (parentId && String(category.parentCategory || '') !== String(parentId)) {
    category.parentCategory = parentId;
    await category.save();
  }
  return category;
}

async function main() {
  const drafts = await parseDocument();
  console.log(`Parsed ${drafts.size} products from ${path.basename(DOCX_PATH)}:`);
  for (const draft of drafts.values()) {
    console.log(`  - ${draft.name} (${draft.rawSections.length} content blocks, ${draft.intro.length} intro lines)`);
  }

  if (DRY_RUN) {
    console.log('\nDry run complete — nothing was written to MongoDB.');
    return;
  }

  await connectToDatabase();

  const basmati = await ensureCategory('Basmati Rice', null);
  await ensureCategory('Non-Basmati Rice', null);
  await ensureCategory('Pesticide Residue Free Rice', null);

  const ordered = [...drafts.values()].sort((a, b) => {
    if (a.process === 'base' && b.process !== 'base') return -1;
    if (a.process !== 'base' && b.process === 'base') return 1;
    return a.slug.localeCompare(b.slug);
  });

  const categoryByCode = new Map();
  const idBySlug = new Map();
  let created = 0;
  let updated = 0;

  for (const draft of ordered) {
    // Thin variant mentions inside a parent document inherit the parent's
    // detail blocks so every sub-product still gets a complete page.
    const baseDraft = drafts.get(`${draft.code}-base`);
    if (draft.process !== 'base' && baseDraft && draft.rawSections.length < 3) {
      draft.rawSections.push(...baseDraft.rawSections.slice(0, 8));
      draft.intro.push(...baseDraft.intro.slice(0, 3));
    }

    if (!categoryByCode.has(draft.code)) {
      categoryByCode.set(draft.code, await ensureCategory(`${draft.code} Basmati`, basmati._id));
    }
    const categoryId = categoryByCode.get(draft.code)._id;
    const parentId = draft.process === 'base' ? null : (idBySlug.get(`${draft.code}-basmati-rice`) || null);
    const payload = buildProduct(draft, categoryId, parentId);

    const existing = await Product.findOne({ slug: payload.slug });
    if (existing) {
      await Product.findByIdAndUpdate(existing._id, payload, { runValidators: true });
      idBySlug.set(payload.slug, existing._id);
      updated += 1;
    } else {
      const doc = await Product.create(payload);
      idBySlug.set(payload.slug, doc._id);
      created += 1;
    }
    console.log(`${existing ? 'updated' : 'created'} ${payload.slug}${parentId ? ` (parent: ${draft.code} base)` : ''}`);
  }

  console.log(`\nDone. Created: ${created}, Updated: ${updated}.`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error('Import failed:', error);
  try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
  process.exit(1);
});
