/* Sidekick catalogue + quiz data */
const PRODUCTS = [
  {
    id: 'cloudhopper',
    name: 'Cloudhopper 01',
    price: 145,
    cat: 'lifestyle',
    catLabel: 'Lifestyle',
    badge: 'AI fave',
    badgeType: 'ai',
    colorway: 'Cloud / Solar',
    img: 'assets/products/cloudhopper.jpg',
    alt: 'Cloudhopper 01 — white and grey chunky sneaker with yellow pods, floating against a pale blue backdrop',
    rating: '4.9',
    reviews: 412,
    desc: 'Our chunkiest everyday runner. Cloud-soft foam, breathable grey mesh and sunny yellow pods that quietly steal the show. The pair Sidekick reaches for most.',
    fit: 'Runs true to size. A roomy toe box makes it a dream for wider feet and long days on your feet.',
    scores: [96, 94, 88],
    why: 'it is the easiest yes in the line-up — clean enough for every day, with just enough yellow to feel like you actually tried.'
  },
  {
    id: 'pacemaker',
    name: 'Pacemaker',
    price: 138,
    cat: 'running',
    catLabel: 'Running',
    badge: 'New drop',
    badgeType: 'new',
    colorway: 'Volt / Marine',
    img: 'assets/products/pacemaker.jpg',
    alt: 'Pacemaker — blue and lime green running shoes on a lime green backdrop',
    rating: '4.8',
    reviews: 287,
    desc: 'A featherweight daily trainer with springy foam and a grippy lugged sole. Built for tempo days, long roads and slow Sunday strolls alike.',
    fit: 'True to size with a slightly snug midfoot. Between sizes or wide feet? Go up half a size.',
    scores: [92, 95, 85],
    why: 'it is loud, light and seriously cushioned — the pair that turns a run into a whole moment.'
  },
  {
    id: 'afterhours',
    name: 'After Hours',
    price: 168,
    cat: 'limited',
    catLabel: 'Limited',
    badge: 'Limited run',
    badgeType: 'limited',
    colorway: 'Ash / Amber',
    img: 'assets/products/afterhours.jpg',
    alt: 'After Hours — grey knit high-top sneakers with amber details on a dark charcoal backdrop',
    rating: '4.9',
    reviews: 198,
    desc: 'A knit high-top with just enough flash. Hand-finished amber details, all-day cushioning and a silhouette that owns the room — without shouting.',
    fit: 'Snug through the midfoot. Wide-footed? Size up half a size for a comfier feel.',
    scores: [90, 89, 94],
    why: 'it is the quiet flex — dark, elevated and comfy enough to close the place down.'
  },
  {
    id: 'peachfuzz',
    name: 'Peach Fuzz',
    price: 148,
    cat: 'lifestyle',
    catLabel: 'Lifestyle',
    badge: 'Best seller',
    badgeType: 'best',
    colorway: 'Pastel patchwork',
    img: 'assets/products/peachfuzz.jpg',
    alt: 'Peach Fuzz — pastel patchwork low-top sneaker on a pink and lilac backdrop',
    rating: '4.9',
    reviews: 531,
    desc: 'Pastel panels, buttery overlays and a low-profile sole. The little serotonin boost your rotation has been missing, with a sole that goes with everything.',
    fit: 'Runs slightly roomy. Narrow feet can size down half a size; everyone else, stay true.',
    scores: [93, 84, 86],
    why: 'it is soft, sunny and impossible to be in a bad mood around — a certified compliment magnet.'
  },
  {
    id: 'static',
    name: 'Static',
    price: 158,
    cat: 'running',
    catLabel: 'Running',
    badge: 'New drop',
    badgeType: 'new',
    colorway: 'Bone / Signal',
    img: 'assets/products/static.jpg',
    alt: 'Static — white running sneaker with signal orange overlays, floating on a soft grey backdrop',
    rating: '4.8',
    reviews: 224,
    desc: 'A featherlight, air-cushioned runner with a clean bone upper and a hit of signal orange. Fast-looking, faster-feeling, with support where high arches need it.',
    fit: 'True to size with supportive arch cushioning. High arches, this one is your match.',
    scores: [88, 97, 82],
    why: 'it is sleek, springy and stable — the one your knees and your camera roll will both thank you for.'
  },
  {
    id: 'redalert',
    name: 'Red Alert',
    price: 172,
    cat: 'limited',
    catLabel: 'Limited',
    badge: 'Limited run',
    badgeType: 'limited',
    colorway: 'Solar Red / Teal',
    img: 'assets/products/redalert.jpg',
    alt: 'Red Alert — red knit running sneakers leaning against a sunlit wall',
    rating: '4.9',
    reviews: 163,
    desc: 'Sunset-gradient knit, reflective details and a stacked foam sole. Made in small numbers for people who would rather not blend in.',
    fit: 'True to size with a snug heel. Wide feet, size up half a size and thank us later.',
    scores: [95, 88, 90],
    why: 'it is a whole entrance — impossible to ignore, limited in numbers and comfy enough to keep on all night.'
  }
];

const QUIZ_QUESTIONS = [
  {
    key: 'vibe',
    q: "First things first — what's your vibe?",
    hint: "Pick the one that sounds most like your camera roll.",
    options: [
      { value: 'clean', emoji: '🤍', label: 'Clean & classic', sub: 'Minimal, crisp, goes with everything' },
      { value: 'loud', emoji: '⚡', label: 'Loud & chunky', sub: 'Big soles, bright colours, main character' },
      { value: 'sporty', emoji: '🏁', label: 'Sporty & sleek', sub: 'Fast lines, technical, always ready' }
    ]
  },
  {
    key: 'occasion',
    q: 'Where will they live?',
    hint: 'Be honest — where do your sneakers actually spend their time?',
    options: [
      { value: 'everyday', emoji: '☕', label: 'Everyday rotation', sub: 'Coffee runs, commute, weekend wandering' },
      { value: 'motion', emoji: '🏃', label: 'Roads, gym & long walks', sub: 'Cushion and energy return are non-negotiable' },
      { value: 'night', emoji: '🌙', label: 'Nights out & moments', sub: 'Need compliments by the door' }
    ]
  },
  {
    key: 'budget',
    q: "What's the damage?",
    hint: 'We will only show pairs that respect your limit.',
    options: [
      { value: 'under150', emoji: '💸', label: 'Under $150', sub: 'Smart shoes, smart price' },
      { value: 'mid', emoji: '🎯', label: '$150 – $170', sub: 'The sweet spot' },
      { value: 'open', emoji: '🚀', label: "Sky's the limit", sub: 'Show me the good stuff' }
    ]
  }
];

const QUIZ_WEIGHTS = {
  vibe: {
    clean: { cloudhopper: 3, peachfuzz: 2, static: 1 },
    loud: { pacemaker: 3, redalert: 3, cloudhopper: 1, peachfuzz: 1 },
    sporty: { static: 3, pacemaker: 2, afterhours: 1, redalert: 1 }
  },
  occasion: {
    everyday: { cloudhopper: 2, peachfuzz: 2, afterhours: 1 },
    motion: { pacemaker: 3, static: 3, redalert: 1 },
    night: { afterhours: 3, redalert: 2, peachfuzz: 1, cloudhopper: 1 }
  },
  budget: {
    under150: { cloudhopper: 2, pacemaker: 3, peachfuzz: 3, static: -1, afterhours: -2, redalert: -3 },
    mid: { static: 3, afterhours: 2, redalert: 1, cloudhopper: 1, peachfuzz: 1, pacemaker: 1 },
    open: { redalert: 3, afterhours: 2, static: 2, cloudhopper: 1, pacemaker: 1, peachfuzz: 1 }
  }
};

const QUIZ_REASONS = {
  clean: 'clean, classic and easy to style',
  loud: 'bold, chunky and impossible to ignore',
  sporty: 'sleek, technical and ready for anything',
  everyday: 'built for everyday rotation',
  motion: 'cushioned for long roads and longer walks',
  night: 'made for nights out and main-character moments',
  under150: 'kind to your budget',
  mid: 'right in the sweet spot',
  open: 'a proper treat-yourself pick'
};

/* Hero carousel slides */
const HERO_SLIDES = [
  {
    img: 'assets/campaign-kickback.jpg',
    alt: 'Legs in brown trousers with white high-top sneakers kicked up against a yellow wall',
    eyebrow: 'Style-scanned · Solemate approved',
    title: 'Sneakers that think on their feet.',
    sub: 'Meet Sidekick — the AI stylist that knows your vibe, your size and your sole.'
  },
  {
    img: 'assets/hero-street.jpg',
    alt: 'Black sneaker on a ledge in front of colorful street art',
    eyebrow: 'Meet Sidekick AI · Online 24/7',
    title: 'Your personal sneaker stylist.',
    sub: 'Tell it your vibe, your budget and where you are going. It will find the pair that feels made for you.'
  },
  {
    img: 'assets/editorial-wall.jpg',
    alt: 'White sneaker with orange and teal artwork leaning against a wall',
    eyebrow: 'New drops every Friday · Limited runs',
    title: 'Fresh kicks. AI-approved.',
    sub: 'Six silhouettes, zero filler. Every pair is fit-checked, style-scored and ready to find its person.'
  }
];

/* Editorial tile columns */
const EDIT_COLUMNS = [
  { title: 'Street Style', sub: 'Everyday flex, sorted', ids: ['peachfuzz', 'cloudhopper', 'afterhours', 'redalert'] },
  { title: 'Running Club', sub: 'Cushioned for long roads', ids: ['pacemaker', 'static', 'redalert', 'cloudhopper'] },
  { title: 'The Icons', sub: 'Most-loved pairs this week', ids: ['cloudhopper', 'afterhours', 'peachfuzz', 'static'] }
];

/* Tiles beside the Sidekick AI feature */
const AI_PICKS = ['pacemaker', 'peachfuzz', 'afterhours', 'static'];
