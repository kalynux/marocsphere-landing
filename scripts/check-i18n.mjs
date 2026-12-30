// Checks the translations: the three languages have the same keys and the same {{params}}, every
// key the code names exists, and every key is used. Run in CI: `node scripts/check-i18n.mjs` (exit 1 on a problem).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const LANGS = ['fr', 'en', 'ar'];
const I18N = join(ROOT, 'public/assets/i18n');
const SRC = join(ROOT, 'src/app');

/**
 * Keys built at run time (`'ORDER_STATUS.' + o.status`): the code cannot be read for them, so
 * each family lists its values here, from the API's enums.
 */
const BOOKING_STATUSES = ['PENDING_PAYMENT', 'AWAITING_CONFIRMATION', 'CONFIRMED', 'COMPLETED', 'NO_SHOW', 'REJECTED', 'EXPIRED', 'CANCELLED'];
const ORDER_STATUSES = ['AWAITING_PAYMENT', 'TO_SHIP', 'SHIPPED', 'DELIVERED', 'DELIVERY_FAILED', 'RETURNED', 'CANCELLED'];
const NOTIFICATION_KINDS = [
  ...['CONFIRMED', 'REJECTED', 'EXPIRED', 'CANCELLED', 'COMPLETED', 'REFUNDED'].map((s) => `CLIENT_BOOKING_${s}`),
  ...['PAID', 'SHIPPED', 'DELIVERED', 'DELIVERY_PROBLEM', 'CANCELLED', 'REFUNDED'].map((s) => `CLIENT_ORDER_${s}`),
  'MESSAGE_RECEIVED',
  'SUPPORT_CONVERSATION_CLOSED',
  'CLIENT_BOOKING_REMINDER',
  'CLIENT_POST_HIDDEN',
  'CLIENT_POST_HIDDEN_AUTOMATIC',
  'CLIENT_POST_SHOWN',
  ...['REQUEST_RECEIVED', 'REQUEST_ACCEPTED', 'REQUEST_DECLINED', 'INVITATION', 'MEMBER_REMOVED', 'MESSAGE_RECEIVED', 'HIDDEN', 'SHOWN', 'CHANGED', 'CLOSED', 'MEMBER_LEFT', 'ORGANISER_GIVEN'].map((k) => `TRIP_${k}`),
  ...['CONFIRMED', 'REMOVED', 'PLACE_FOUND', 'STILL_COMING', ...['MINIMUM_NOT_REACHED', 'HOST', 'STAFF', 'HOST_LEFT'].map((c) => `CANCELLED_${c}`)].map((k) => `CLIENT_DEPARTURE_${k}`),
  'REPORT_DECIDED_ACTION_TAKEN',
  'REPORT_DECIDED_NO_PROBLEM_FOUND',
];
// From src/app/core/models/catalog.ts (`'CATEGORY.' + p.category`).
const PRODUCT_CATEGORIES = ['TEXTILES', 'HOME_DECOR', 'JEWELRY', 'POTTERY_CERAMICS', 'LEATHERWORK', 'METALWORK', 'WOODWORK',
  'BEAUTY_WELLNESS', 'FOOD_SPICES', 'MUSICAL_INSTRUMENTS', 'CARPETS_RUGS', 'BASKETRY', 'OTHER'];
const CRAFTS = ['CARPETS', 'WEAVING', 'EMBROIDERY', 'POTTERY', 'ZELLIGE', 'LEATHERWORK', 'JEWELRY', 'WOODWORK',
  'METALWORK', 'BASKETRY', 'MUSICAL_INSTRUMENTS', 'COSMETICS', 'FOOD', 'OTHER'];
const EXPERIENCE_CATEGORIES = ['CULTURAL', 'ADVENTURE', 'CULINARY', 'NATURE', 'WELLNESS', 'HISTORICAL'];
// The API's landmark codes (client-home.ts).
const LANDMARK_CATEGORIES = ['MOSQUE', 'MADRASA', 'PALACE', 'KASBAH', 'MEDINA', 'SOUK', 'SQUARE', 'GARDEN', 'MUSEUM', 'MONUMENT',
  'FORTIFICATION', 'ARCHAEOLOGICAL_SITE', 'RELIGIOUS_SITE', 'NATURAL_SITE', 'BEACH', 'OTHER'];
// The lookup tables of product-details.ts (`'PRODUCT_DETAILS.' + SOURCE_KEYS[source]`).
const PRODUCT_DETAIL_LEAVES = [
  'SOURCE_LOCAL_REGION', 'SOURCE_REGIONAL', 'SOURCE_NATIONAL', 'SOURCE_INTERNATIONAL', 'SOURCE_UNKNOWN',
  'PACKAGING_ECO_FRIENDLY', 'PACKAGING_RECYCLED', 'PACKAGING_STANDARD', 'PACKAGING_PLASTIC_HEAVY',
  'ENERGY_SOLAR', 'ENERGY_WIND', 'ENERGY_HYDRO', 'ENERGY_MIXED', 'ENERGY_FOSSIL',
  'PROD_HANDMADE', 'PROD_MIXED', 'PROD_MACHINE_ASSISTED',
];
const DYNAMIC = [
  // What a traveller can do here (home page), and where to begin (their own page).
  ...[1, 2, 3, 4, 5, 6, 7, 8].flatMap((n) => ['CAT', 'TITLE', 'DESC'].map((t) => `LANDING_PAGE.SERVICE_${n}_${t}`)),
  ...['GROUP', 'LEARN', 'SEE'].map((s) => `TODAY.START_${s}_TEXT`),
  ...CRAFTS.map((c) => `CRAFT.${c}`),
  ...[...PRODUCT_CATEGORIES, ...EXPERIENCE_CATEGORIES].map((c) => `CATEGORY.${c}`),
  ...LANDMARK_CATEGORIES.map((c) => `LANDMARK_CATEGORY.${c}`),
  // Of assets/map/sights.json only.
  'LANDMARK_CATEGORY.CRAFT',
  ...['FREE', 'LOW', 'MEDIUM', 'HIGH'].map((p) => `LANDMARK_PRICE.${p}`),
  ...['PENDING', 'APPROVED', 'REJECTED'].map((s) => `PLATFORM_REVIEW.STATUS_${s}`),
  ...['LANDMARK', 'EXPERIENCE', 'GUIDE', 'ARTISAN', 'NOTE', 'ITINERARY'].map((k) => `ITINERARY.KIND_${k}`),
  ...['REGISTRATION', 'LICENCE', 'LABEL'].map((k) => `COOPERATIVES.KIND_${k}`),
  ...['REQUESTED', 'INVITED', 'MEMBER'].map((s) => `TRAVEL.MINE_${s}`),
  ...['GIVE', 'REMOVE', 'BLOCK'].map((w) => `TRAVEL.${w}_QUESTION`),
  ...['BY', 'WITH'].flatMap((w) => ['GUIDE', 'COOPERATIVE'].map((h) => `DEPARTURES.${w}_${h}`)),
  ...['MINIMUM_NOT_REACHED', 'NOT_APPROVED', 'HOST', 'STAFF', 'HOST_LEFT'].map((c) => `DEPARTURES.CAUSE_${c}`),
  ...['MAKER', 'PLACE', 'MATERIAL', 'TECHNIQUE', 'WORK_TIME'].map((k) => `PASSPORT.FACT_${k}`),
  ...['HOST', 'AMBASSADOR', 'SHOWCASE', 'ANIMATOR', 'COOPERATIVE', 'AGENCY'].flatMap((k) => [`NETWORK.KIND_${k}`, `NETWORK.DO_${k}`]),
  ...['GUIDE', 'WORKSHOP', 'ANIMATOR', 'AGENCY', 'PROPOSER', 'PLATFORM'].map((r) => `NETWORK.ROLE_${r}`),
  ...['ACCEPT', 'PRESENCE', 'RECEIPT', 'PAY', 'TELL_CANCELLED', 'SHARE_SHORT', 'SHARE_GUARANTEED', 'WELCOME'].map((t) => `NETWORK.TASK_${t}`),
  ...['GUIDE', 'ARTISAN', 'COOPERATIVE', 'HOST', 'AGENCY', 'AMBASSADOR', 'ANIMATOR'].flatMap((j) => [`JOIN.${j}`, `JOIN.${j}_TEXT`]),
  ...['GROUP', 'PERSON'].map((p) => `NETWORK.PER_${p}`),
  ...['INVITE', 'GUARANTEED', 'CANCELLED', 'AFTER'].map((m) => `NETWORK.MESSAGE_${m}`),
  // From src/app/core/services/reports.service.ts.
  ...['SCAM', 'FALSE_INFORMATION', 'COUNTERFEIT', 'OFFENSIVE', 'SEXUAL_OR_VIOLENT', 'PAYMENT_OUTSIDE', 'SPAM', 'OTHER'].map((r) => `REPORT.REASON_${r}`),
  ...PRODUCT_DETAIL_LEAVES.map((l) => `PRODUCT_DETAILS.${l}`),
  ...BOOKING_STATUSES.flatMap((s) => [`BOOKING_STATUS.${s}`, `BOOKING_STATUS_TEXT.${s}`]),
  ...ORDER_STATUSES.flatMap((s) => [`ORDER_STATUS.${s}`, `ORDER_STATUS_TEXT.${s}`]),
  ...['LABEL_CREATED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'EXCEPTION', 'RETURNED'].map((s) => `SHIPMENT_STATUS.${s}`),
  ...['ALL', 'TO_PAY', 'WAITING', 'UPCOMING', 'PAST', 'CANCELLED'].map((f) => `BOOKINGS.FILTER_${f}`),
  ...['NOTHING_CHARGED', 'FULL', 'NONE'].map((r) => `BOOKINGS.CANCEL_REFUND_${r}`),
  ...NOTIFICATION_KINDS.flatMap((k) => [`NOTIF_KIND.${k}.TITLE`, `NOTIF_KIND.${k}.MESSAGE`]),
  ...['NO_PICKUP_ADDRESS', 'NO_EXPORT', 'NO_CUSTOMS_DATA'].map((p) => `CHECKOUT.PROBLEM_${p}`),
  'CHECKOUT.ITEM_NO_CUSTOMS_DATA',
  ...['PRODUCT_UNAVAILABLE', 'OUT_OF_STOCK', 'LINE_LIMIT_REACHED', 'QUANTITY_REDUCED'].map((r) => `CART.ADJUSTED_${r}`),
  ...['NOT_ENOUGH_STOCK', 'OUT_OF_STOCK', 'UNAVAILABLE'].map((s) => `CART.STATUS_${s}`),
  ...['SUCCEEDED', 'FAILED', 'CANCELED', 'REQUIRES_ACTION'].map((r) => `PAYMENT.RESULT_${r}`),
];

function flatten(obj, prefix = '', out = new Map()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') flatten(v, key, out);
    else out.set(key, String(v));
  }
  return out;
}

function files(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) files(path, out);
    else if (/\.(html|ts)$/.test(name) && !name.endsWith('.spec.ts')) out.push(path);
  }
  return out;
}

const params = (text) => [...new Set([...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]))].sort().join(',');

const problems = [];
const tables = Object.fromEntries(LANGS.map((l) => [l, flatten(JSON.parse(readFileSync(join(I18N, `${l}.json`), 'utf8')))]));
const reference = tables.fr;

for (const lang of LANGS.slice(1)) {
  for (const key of reference.keys()) if (!tables[lang].has(key)) problems.push(`${lang}: missing ${key}`);
  for (const key of tables[lang].keys()) if (!reference.has(key)) problems.push(`fr: missing ${key} (in ${lang})`);
  for (const [key, text] of tables[lang]) {
    if (reference.has(key) && params(text) !== params(reference.get(key))) {
      problems.push(`${lang}: ${key} has {{${params(text)}}}, fr has {{${params(reference.get(key))}}}`);
    }
  }
}

// A quoted string made of upper-case words joined by dots is a translation key.
const KEY = /['"`]([A-Z][A-Z0-9_]*(?:\.[A-Z0-9_]+)+)['"`]/g;
const used = new Map();
for (const file of files(SRC)) {
  for (const m of readFileSync(file, 'utf8').matchAll(KEY)) {
    // `'CART.STATUS_' + status`: the start of a family listed in DYNAMIC.
    if (!m[1].endsWith('_') && !used.has(m[1])) used.set(m[1], file.slice(SRC.length + 1));
  }
}
for (const key of DYNAMIC) if (!used.has(key)) used.set(key, '(built at run time)');
for (const [key, where] of used) {
  if (!reference.has(key)) problems.push(`fr: missing ${key}, used in ${where}`);
}
// A key nothing names is dead text that still has to be translated three times.
for (const key of reference.keys()) if (!used.has(key)) problems.push(`fr: ${key} is not used by the code`);

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} translation problem(s).`);
  process.exit(1);
}
console.log(`Translations OK: ${reference.size} keys in ${LANGS.join(', ')}, ${used.size} used by the code.`);
