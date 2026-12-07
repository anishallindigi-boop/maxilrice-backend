/**
 * One-off script: give the 1121 Basmati parent product a section layout that
 * mirrors skrmindia.com, and create sidebar blocks matching the reference nav.
 *
 * Run: node scripts/seedSections.mjs
 */
import mongoose from 'mongoose';
import fs from 'node:fs';

const env = Object.fromEntries(
  fs
    .readFileSync('.env', 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

await mongoose.connect(env.MONGODB_URI, { dbName: env.MONGODB_DB_NAME });

const db = mongoose.connection.db;

const descriptionHtml = `
<p>121 Basmati Rice has the world's longest grain, before as well as after cooking and gives 30% more volume than any other Basmati variety. 1121 Basmati Rice grade is known worldwide for its long length, excellent cooking qualities, unique aroma, special sweet taste and high nutritional value.</p>
<p>India is very famous for its traditional food and when it comes to basmati rice, people just feel blessed to be a part of this country. India has a variety of basmati rice to serve people with a delicate taste. Every basmati rice is different from others and has unique qualities. Some rice has longer grain, some has an amazing aroma and some are just more than the beauty. But all basmati rice has one thing in common &ndash; Taste. Whether you eat any brand, any grain of rice, the rich taste will be the same.</p>
<p>When it comes to the longest grain and fine dining, people always choose 1121 basmati rice. No matter if you are a biryani lover or Italian foodie, your plate and your stomach will be incomplete without a bowl of 1121 basmati rice. Here we describe some of the great features which make this basmati rice top choice among rice lovers:</p>
<p>This variety of rice is very light and easy to digest by anyone. People who are suffering from chronic constipation and heartburn always prefer this variety in their plate.</p>
<p>1121 Basmati Rice always serves delicious taste in every bite. As per a survey, children mostly love to have this rice variety.</p>
<p>It&rsquo;s easy to cook process is loved by house makers, as it does not require any specific time or method.</p>
`.trim();

const faqHtml = (a) => `<p>${a}</p>`;

const sections = [
  {
    _id: 'sec_1121_hero',
    type: 'hero',
    title: '1121 BASMATI RICE',
    subtitle: 'The world&rsquo;s longest grain basmati rice',
    content: '',
    images: [],
    settings: { backgroundImage: '/hero-bg.png', height: 'md', overlay: true, showBreadcrumb: true },
    isVisible: true,
  },
  {
    _id: 'sec_1121_content',
    type: 'content',
    title: '1121 BASMATI RICE',
    subtitle: '',
    content: descriptionHtml,
    images: [],
    settings: { dropCap: true, align: 'left' },
    isVisible: true,
  },
  {
    _id: 'sec_1121_gallery',
    type: 'gallery',
    title: 'Our Gallery',
    subtitle: '',
    content: '',
    images: [],
    settings: { columns: 3, lightbox: true },
    isVisible: true,
  },
  {
    _id: 'sec_1121_products',
    type: 'products',
    title: '',
    subtitle: '',
    content: '',
    images: [],
    settings: { source: 'subProducts', cards: [], showEnquire: true, buttonText: 'Enquire Now' },
    isVisible: true,
  },
  {
    _id: 'sec_1121_specs',
    type: 'specifications',
    title: 'Specifications',
    subtitle: '',
    content: '',
    images: [],
    settings: { specSource: 'product', rows: [] },
    isVisible: true,
  },
  {
    _id: 'sec_1121_faq',
    type: 'faq',
    title: 'Frequently Asked Questions',
    subtitle: '',
    content: '',
    images: [],
    settings: {
      items: [
        {
          question: 'What is the average grain length of 1121 Basmati Rice?',
          answer: faqHtml(
            'Raw 1121 Basmati averages 8.35 mm and after cooking it elongates to roughly 20&ndash;21 mm, which is why it is considered the longest-grain basmati variety.'
          ),
        },
        {
          question: 'What forms of 1121 Basmati Rice do you supply?',
          answer: faqHtml(
            'We supply 1121 Raw, 1121 Steam, 1121 Sella (White Sella) and 1121 Golden Sella in 1&ndash;50 kg PP, BOPP, non-woven, jute and private-label packaging.'
          ),
        },
        {
          question: 'Do you offer pesticide residue free 1121?',
          answer: faqHtml(
            'Yes. 1121 Basmati is also available in pesticide residue free grades compliant with EU, UK and US (USFDA) residue limits.'
          ),
        },
        {
          question: 'What is your minimum order quantity?',
          answer: faqHtml(
            'MOQ is one 20 ft container (roughly 20&ndash;25 MT) depending on the bag weight you choose. BOPP and private-label pouch orders typically need 2&ndash;8 containers.'
          ),
        },
      ],
    },
    isVisible: true,
  },
  {
    _id: 'sec_1121_cta',
    type: 'cta',
    title: 'We Make Every Grain Special',
    subtitle: '',
    content: '',
    images: [],
    settings: {
      ctaText: 'Bulk orders, private labelling and export documentation handled end to end.',
      ctaButtonText: 'Send Enquiry',
      ctaButtonLink: '/contact-us',
    },
    isVisible: true,
  },
  {
    _id: 'sec_1121_blog',
    type: 'blog',
    title: 'Our Blog',
    subtitle: '',
    content: '',
    images: [],
    settings: { limit: 2 },
    isVisible: true,
  },
  {
    _id: 'sec_1121_contact',
    type: 'contact',
    title: 'Send Enquiry',
    subtitle: 'Tell us the form, packaging and destination you need.',
    content: '',
    images: [],
    settings: {},
    isVisible: true,
  },
];

const result = await db.collection('products').updateOne(
  { slug: '1121-basmati-rice' },
  {
    $set: {
      sections,
      metaTitle: '1121 Basmati Rice Manufacturer, Supplier Exporters from India',
      metaDescription:
        'SKRM India is a well-known 1121 Basmati Rice Supplier, Exporters supply varieties of Golden, Sella, Raw, Steam 1121 Basmati Rice as per buyer\'s choice.',
      keywords: [
        '1121 Basmati Rice',
        '1121 longest grain basmati rice',
        '1121 basmati rice supplier',
        '1121 basmati rice exporters',
        'indian basmati rice 1121',
        '1121 basmati rice manufacturers in India',
        '1121 basmati rice in Dubai',
        '1121 basmati rice in Saudi Arabia',
        '1121 basmati rice in United Arab Emirates',
      ],
      updatedAt: new Date(),
    },
  }
);

console.log('1121 Basmati product update:', result.modifiedCount, 'doc modified');

/* ── Sidebar blocks ── */
const categories = await db.collection('productcategories').find({}).toArray();
const byName = (n) => categories.find((c) => c.name.toLowerCase().includes(n.toLowerCase()));

const blocksSpec = [
  { title: 'Basmati Rice', categoryName: 'basmati' },
  { title: 'Indian Non-Basmati', categoryName: 'non-basmati' },
  { title: 'Pesticide Residue Free', categoryName: null },
];

const blocks = [];

for (const [i, spec] of blocksSpec.entries()) {
  const cat = spec.categoryName ? byName(spec.categoryName) : null;
  blocks.push({
    title: spec.title,
    category: cat ? cat._id : null,
    links:
      i === 2
        ? [
            { label: 'Pesticide Residue Free Raw Rice', url: '/products', children: [] },
            { label: 'Pesticide Residue Free Steam Rice', url: '/products', children: [] },
            { label: 'Pesticide Residue Free Sella Rice', url: '/products', children: [] },
            { label: 'Pesticide Residue Free Golden Sella Rice', url: '/products', children: [] },
          ]
        : [],
    isActive: true,
    order: i,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

await db.collection('sidebarblocks').deleteMany({});
await db.collection('sidebarblocks').insertMany(blocks);
console.log('Inserted', blocks.length, 'sidebar blocks');

await mongoose.disconnect();
console.log('Done');