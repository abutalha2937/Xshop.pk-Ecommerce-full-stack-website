import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "reference/xshop_pk_ultra_modern_e_commerce_storefront.html"), "utf8");

function extractConst(name) {
  const start = html.indexOf(`const ${name} = `);
  if (start === -1) throw new Error(`${name} not found`);
  const eq = html.indexOf("=", start) + 1;
  // find matching closing bracket: array ends with "];" at line start-ish
  const end = html.indexOf("\n    ];", eq);
  if (end === -1) throw new Error(`${name} end not found`);
  const literal = html.slice(eq, end + 6).trim();
  // eslint-disable-next-line no-eval
  return eval(`(${literal.replace(/;\s*$/, "")})`);
}

const data = {
  products: extractConst("DEFAULT_PRODUCTS"),
  categories: extractConst("ALL_CATEGORIES"),
  navDepartments: extractConst("NAV_DEPARTMENTS"),
  heroSlides: extractConst("HERO_SLIDES"),
  influencerReels: extractConst("INFLUENCER_REELS"),
  faqs: extractConst("HOMEPAGE_FAQS"),
  cities: extractConst("PAKISTANI_CITIES"),
};

writeFileSync(join(root, "prisma/seed-data.json"), JSON.stringify(data, null, 2));
console.log("products:", data.products.length, "slides:", data.heroSlides.length, "cities:", data.cities.length);
