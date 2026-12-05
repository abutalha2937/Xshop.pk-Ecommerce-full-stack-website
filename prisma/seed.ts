import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const data = JSON.parse(readFileSync(join(__dirname, "seed-data.json"), "utf8"));

function slugify(s: string) {
  return s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

async function main() {
  // ---- Clean slate ----
  await prisma.orderStatusHistory.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.review.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.heroSlide.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.homepageSection.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.faq.deleteMany();
  await prisma.city.deleteMany();
  await prisma.page.deleteMany();
  await prisma.blogPost.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.corporateQuote.deleteMany();
  await prisma.rmaRequest.deleteMany();
  await prisma.newsletterSubscriber.deleteMany();
  await prisma.contactMessage.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.adminUser.deleteMany();
  await prisma.storeSetting.deleteMany();

  // ---- Brand ----
  const brand = await prisma.brand.create({
    data: { name: "XSHOP.PK", slug: "xshop-pk" },
  });

  // ---- Categories ----
  const cats = data.categories.filter((c: string) => c !== "All");
  const catMap: Record<string, string> = {};
  for (let i = 0; i < cats.length; i++) {
    const c = await prisma.category.create({
      data: {
        name: cats[i],
        slug: slugify(cats[i]),
        sortOrder: i,
        image: "",
      },
    });
    catMap[cats[i]] = c.id;
  }

  // ---- Products ----
  for (const p of data.products) {
    const product = await prisma.product.create({
      data: {
        title: p.title,
        slug: slugify(p.title),
        brandId: brand.id,
        categoryId: catMap[p.category] ?? null,
        shortDesc: p.specs,
        description: p.description,
        specs: p.specsTable ?? {},
        price: p.price,
        compareAtPrice: p.compareAtPrice > p.price ? p.compareAtPrice : null,
        stock: p.stock,
        status: "published",
        isNewArrival: !!p.isNew,
        isBestSeller: p.badge === "BEST SELLER",
        isOnSale: p.compareAtPrice > p.price,
        ratingAvg: p.rating,
        ratingCount: p.reviewsCount,
        tags: p.badge,
        images: {
          create: [p.image, ...(p.gallery ?? []).filter((g: string) => g !== p.image)]
            .filter(Boolean)
            .map((url: string, i: number) => ({ url, sortOrder: i, alt: p.title })),
        },
        variants: {
          create: (p.variants ?? []).map((v: string) => ({
            name: v,
            stock: p.stock,
            price: p.price,
          })),
        },
      },
    });
    // seed a couple of reviews from theme sample data if present
    for (const r of p.reviewsList ?? []) {
      await prisma.review.create({
        data: {
          productId: product.id,
          name: r.name,
          rating: r.rating,
          title: r.title,
          comment: r.comment,
          status: "approved",
        },
      });
    }
  }

  // ---- Hero slides ----
  for (let i = 0; i < data.heroSlides.length; i++) {
    const s = data.heroSlides[i];
    await prisma.heroSlide.create({
      data: {
        eyebrow: s.eyebrow,
        title: s.title,
        subtitle: s.subtitle,
        image: s.image,
        priceTag: s.priceTag,
        itemLabel: s.itemLabel,
        ctaText: s.ctaText,
        ctaLink: s.ctaLink ?? s.ctaCategory ?? "/shop",
        productId: s.productId ? String(s.productId) : null,
        sortOrder: i,
      },
    });
  }

  // ---- FAQs ----
  for (let i = 0; i < data.faqs.length; i++) {
    await prisma.faq.create({
      data: { question: data.faqs[i].q, answer: data.faqs[i].a, sortOrder: i },
    });
  }

  // ---- Cities ----
  for (let i = 0; i < data.cities.length; i++) {
    const c = data.cities[i];
    await prisma.city.create({
      data: { name: c.name, days: c.days, courier: c.courier, fee: c.name === "Bahawalpur" ? 0 : 250, sortOrder: i },
    });
  }

  // ---- Navigation menu ----
  const menuDefs = [
    { label: "Home", url: "/" },
    { label: "Shop All", url: "/shop" },
    ...cats.map((c: string) => ({ label: c, url: `/category/${slugify(c)}` })),
    { label: "Corporate Orders", url: "/corporate" },
  ];
  for (let i = 0; i < menuDefs.length; i++) {
    await prisma.menuItem.create({
      data: { label: menuDefs[i].label, url: menuDefs[i].url, location: "header", sortOrder: i },
    });
  }
  const footerShop = cats.map((c: string, i: number) => ({
    label: c, url: `/category/${slugify(c)}`, location: "footer-shop", sortOrder: i,
  }));
  const footerSupport = [
    { label: "Track Order", url: "/track-order" },
    { label: "Warranty & RMA", url: "/support?tab=rma" },
    { label: "Corporate Orders", url: "/corporate" },
    { label: "Account", url: "/account" },
    { label: "Refund & Shipping Policy", url: "/policies/shipping-policy" },
  ].map((m, i) => ({ ...m, location: "footer-support", sortOrder: i }));
  for (const m of [...footerShop, ...footerSupport]) {
    await prisma.menuItem.create({ data: m });
  }

  // ---- Homepage sections ----
  const sections = [
    { type: "hero", title: "Hero", sortOrder: 0 },
    { type: "collections", title: "Shop By Collection", subtitle: "", sortOrder: 1 },
    { type: "new_arrivals", title: "New Arrivals", subtitle: "Upgrade Your Lifestyle with Our Newest Must-Haves", sortOrder: 2 },
    { type: "trust", title: "Trust Strip", sortOrder: 3 },
    { type: "best_sellers", title: "Best Sellers", subtitle: "Customer Favorites Across Pakistan", sortOrder: 4 },
    { type: "reels", title: "Influencer Reviews", sortOrder: 5, config: { reels: data.influencerReels } },
    { type: "faq", title: "Frequently Asked Questions", sortOrder: 6 },
    { type: "newsletter", title: "VIP Drop Alerts", sortOrder: 7 },
  ];
  for (const s of sections) {
    await prisma.homepageSection.create({ data: { ...s, isActive: true } });
  }

  // ---- CMS pages ----
  const pages = [
    { title: "About Us", slug: "about", content: "<h2>About XSHOP.PK</h2><p>Pakistan's premier destination for MagSafe mobile stands, ANC earbuds, high-capacity powerbanks, GaN chargers, neckbands and tactical utility gear. Dispatched nationwide from Bahawalpur and Lahore hubs.</p>" },
    { title: "Contact Us", slug: "contact", content: "<h2>Contact XSHOP.PK</h2><p>WhatsApp: +92 300-8492000<br>Support hours: Mon–Sat, 11:00 AM – 8:00 PM PKT<br>Bahawalpur Hub: Commercial Area, Model Town A, Bahawalpur<br>Lahore Hub: Plot 18-C, Gulberg III, Lahore</p>" },
    { title: "Shipping Policy", slug: "policies/shipping-policy", content: "<h2>Shipping Policy</h2><p>Orders placed before 4:00 PM PKT are dispatched the same day via PostEx, Trax, Leopards and TCS. Free nationwide shipping on orders above Rs. 3,000. Cash on Delivery available nationwide.</p>" },
    { title: "Refund & Return Policy", slug: "policies/returns", content: "<h2>7-Day Easy Replacement Warranty</h2><p>If you receive a damaged or defective item, raise an RMA from the Support page within 7 days. We arrange reverse courier pickup and dispatch a replacement at zero cost.</p>" },
    { title: "Privacy Policy", slug: "policies/privacy", content: "<h2>Privacy Policy</h2><p>We collect only the information needed to fulfil your order: name, phone, delivery address and order details. We never sell customer data.</p>" },
    { title: "Terms of Service", slug: "policies/terms", content: "<h2>Terms of Service</h2><p>By placing an order you agree to our shipping, returns and payment terms. Prices are in Pakistani Rupees (PKR).</p>" },
  ];
  for (const p of pages) {
    await prisma.page.create({ data: { ...p, isPublished: true } });
  }

  // ---- Coupons (from theme promo codes) ----
  await prisma.coupon.create({ data: { code: "XSHOP10", type: "percent", value: 10, minOrder: 0, isActive: true } });
  await prisma.coupon.create({ data: { code: "WELCOME200", type: "fixed", value: 200, minOrder: 2000, isActive: true } });

  // ---- Store settings ----
  const settings: Record<string, string> = {
    storeName: "XSHOP.PK",
    storeTagline: "Smart Tech & Gear",
    currency: "PKR",
    freeShippingThreshold: "3000",
    whatsappNumber: "923008492000",
    whatsappMessage: "Assalam-o-Alaikum XSHOP.PK! I want to place an order / inquire about a product.",
    supportEmail: "support@xshop.pk",
    supportPhone: "+92 300-8492000",
    address: "Commercial Area, Model Town A, Bahawalpur, Pakistan",
    announcementText: "Nationwide Cash on Delivery Across Pakistan • Free Shipping Over Rs. 3,000",
    codEnabled: "true",
    defaultShippingFee: "250",
  };
  for (const [key, value] of Object.entries(settings)) {
    await prisma.storeSetting.create({ data: { key, value } });
  }

  // ---- Blog posts ----
  const posts = [
    {
      title: "How to Choose the Right Power Bank in Pakistan",
      slug: "how-to-choose-power-bank-pakistan",
      excerpt: "mAh vs Wh, fast-charging protocols, and what actually matters during load-shedding season.",
      content: "<h2>Capacity: mAh vs Wh</h2><p>When shopping for a power bank in Pakistan, look at the Wh (watt-hour) rating rather than mAh alone. A 20,000mAh bank at 3.7V delivers roughly 74Wh — enough for 4-5 full phone charges.</p><h2>Fast Charging Protocols</h2><p>PD (Power Delivery) and QC (Quick Charge) support matter more than raw capacity. XSHOP's Nomad and Pulse series support 22.5W–100W PD charging.</p><h2>Built for Pakistan</h2><p>During load-shedding, a high-capacity bank with pass-through charging keeps your devices alive. Look for banks with LED displays and multiple output ports.</p>",
      isPublished: true,
    },
    {
      title: "MagSafe vs Magnetic Wireless Charging: What's the Difference?",
      slug: "magsafe-vs-magnetic-charging",
      excerpt: "Why magnetic alignment matters for phone stands, car mounts, and wireless pads.",
      content: "<h2>True MagSafe</h2><p>Apple's MagSafe uses a ring of magnets plus NFC for accessories. Third-party 'MagSafe-compatible' products offer the magnetic alignment without the NFC chip — perfect for stands and mounts.</p><h2>Alignment = Efficiency</h2><p>Misaligned wireless charging wastes up to 50% power as heat. Magnetic mounts snap into perfect position every time.</p><h2>XSHOP Picks</h2><p>Our 3-in-1 MagSafe stand combines a desk stand, wireless charger, and watch dock in one aluminum body.</p>",
      isPublished: true,
    },
    {
      title: "ANC Earbuds Buying Guide for Pakistan",
      slug: "anc-earbuds-buying-guide",
      excerpt: "Hybrid ANC, ENC call quality, and battery life — decode the spec sheet.",
      content: "<h2>Hybrid ANC</h2><p>Feedforward + feedback microphones cancel noise before and after it reaches your ear. Look for -35dB or better hybrid ANC for traffic and generator noise.</p><h2>ENC for Calls</h2><p>Environmental Noise Cancellation cleans your voice on calls — essential for remote work in Pakistan.</p><h2>Battery Reality</h2><p>ANC drains faster. 6-8 hours per charge with ANC on, plus 20+ hours from the case, is the sweet spot.</p>",
      isPublished: true,
    },
  ];
  for (const p of posts) {
    await prisma.blogPost.create({
      data: { ...p, tags: "tech,guides", publishedAt: new Date() },
    });
  }

  // ---- Admin user ----
  // In production a strong ADMIN_PASSWORD must be supplied — never seed admin123 live.
  if (process.env.NODE_ENV === "production" && !process.env.ADMIN_PASSWORD) {
    throw new Error("ADMIN_PASSWORD env var is required when seeding in production (min 12 chars)");
  }
  const adminPass = process.env.ADMIN_PASSWORD || "admin123";
  if (process.env.NODE_ENV === "production" && adminPass.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters in production");
  }
  await prisma.adminUser.create({
    data: {
      name: "XSHOP Admin",
      email: "admin@xshop.pk",
      passwordHash: await bcrypt.hash(adminPass, 10),
      role: "admin",
    },
  });

  console.log("Seed complete:", {
    categories: cats.length,
    products: data.products.length,
    heroSlides: data.heroSlides.length,
    cities: data.cities.length,
    faqs: data.faqs.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
