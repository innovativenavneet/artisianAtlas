import bcrypt from "bcryptjs";
import {
  PlanCode,
  QuoteStatus,
  SourcingRequestStatus,
  UserRole,
  UserStatus,
  VerificationStatus,
} from "../common/constants/enums.ts";
import { connectDatabase, disconnectDatabase } from "../config/database.ts";
import { env } from "../config/env.ts";
import { logger } from "../config/logger.ts";
import {
  ArtisanProfileModel,
  CompanyModel,
  PlanConfigModel,
  ProductModel,
  QuoteModel,
  SourcingRequestModel,
  UserModel,
} from "../models/index.ts";

export const DEFAULT_PLANS = [
  {
    code: PlanCode.STARTER,
    name: "Starter Sourcing",
    monthlyAmountMinor: 4900,
    currency: "USD",
    stripeProductId: "",
    stripePriceId: env.STRIPE_PRICE_STARTER,
    sampleAllowance: 2,
    revisionAllowance: 2,
    inspectionAllowance: 0,
    overageSampleMinor: 2500,
    overageRevisionMinor: 1500,
    overageInspectionMinor: 7500,
    active: true,
  },
  {
    code: PlanCode.STUDIO,
    name: "Studio Sourcing",
    monthlyAmountMinor: 9900,
    currency: "USD",
    stripeProductId: "",
    stripePriceId: env.STRIPE_PRICE_STUDIO,
    sampleAllowance: 5,
    revisionAllowance: 5,
    inspectionAllowance: 1,
    overageSampleMinor: 2000,
    overageRevisionMinor: 1200,
    overageInspectionMinor: 6500,
    active: true,
  },
  {
    code: PlanCode.TRADE,
    name: "Trade Enterprise",
    monthlyAmountMinor: 24900,
    currency: "USD",
    stripeProductId: "",
    stripePriceId: env.STRIPE_PRICE_TRADE,
    sampleAllowance: 15,
    revisionAllowance: 10,
    inspectionAllowance: 3,
    overageSampleMinor: 1500,
    overageRevisionMinor: 1000,
    overageInspectionMinor: 5000,
    active: true,
  },
];

export async function ensurePlanConfigs(): Promise<void> {
  for (const plan of DEFAULT_PLANS) {
    const existing = await PlanConfigModel.findOne({ code: plan.code });
    if (!existing) {
      await PlanConfigModel.create(plan);
    } else if (!existing.stripePriceId && plan.stripePriceId) {
      existing.stripePriceId = plan.stripePriceId;
      await existing.save();
    }
  }
}

export async function seedDatabase(): Promise<void> {
  await ensurePlanConfigs();

  const passwordHash = await bcrypt.hash("DemoPass123!", 10);

  const admin = await UserModel.findOneAndUpdate(
    { email: "admin@globalcraft.test" },
    {
      $setOnInsert: {
        email: "admin@globalcraft.test",
        passwordHash,
        name: "Artisan Atlas Operations Admin",
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
      },
    },
    { upsert: true, new: true },
  );

  const artisanUser = await UserModel.findOneAndUpdate(
    { email: "artisan@jaipurcraft.test" },
    {
      $setOnInsert: {
        email: "artisan@jaipurcraft.test",
        passwordHash,
        name: "Aarav Sharma",
        role: UserRole.ARTISAN,
        status: UserStatus.ACTIVE,
      },
    },
    { upsert: true, new: true },
  );

  const artisanProfile = await ArtisanProfileModel.findOneAndUpdate(
    { userId: artisanUser._id },
    {
      $setOnInsert: {
        userId: artisanUser._id,
        businessName: "Jaipur Heritage Woodworks & Looms",
        location: "Jaipur, Rajasthan, India",
        craftSpecialties: ["Teak Furniture", "Hand-Knotted Carpets", "Brass Inlay"],
        description:
          "Export-ready atelier crafting bespoke solid teak furniture and hand-knotted wool rugs for boutique hotels.",
        verificationStatus: VerificationStatus.VERIFIED,
        leadTimeDays: 35,
      },
    },
    { upsert: true, new: true },
  );

  const buyerUser = await UserModel.findOneAndUpdate(
    { email: "buyer@londonhotel.test" },
    {
      $setOnInsert: {
        email: "buyer@londonhotel.test",
        passwordHash,
        name: "Clara Kensington",
        role: UserRole.BUYER,
        status: UserStatus.ACTIVE,
      },
    },
    { upsert: true, new: true },
  );

  const buyerCompany = await CompanyModel.findOneAndUpdate(
    { ownerUserId: buyerUser._id },
    {
      $setOnInsert: {
        ownerUserId: buyerUser._id,
        name: "The Kensington Boutique Hotel Ltd",
        country: "GB",
        industry: "Boutique Hospitality",
        registrationNumber: "UK-9842104",
        website: "https://kensington-hotel.example.co.uk",
        preferredCurrency: "USD",
      },
    },
    { upsert: true, new: true },
  );

  // Additional verified workshops matching the storefront showcase
  const extraArtisans = [
    {
      email: "noor@noortextiles.test",
      name: "Noor Begum",
      businessName: "Noor Textile Studio",
      location: "Bhopal, Madhya Pradesh, India",
      craftSpecialties: ["Textiles", "Handloom & Block Print", "Cushions"],
      description:
        "Natural indigo and madder-root block print textile studio supplying luxury hospitality suites.",
      leadTimeDays: 24,
    },
    {
      email: "mitti@mittihouse.test",
      name: "Kavita Rao",
      businessName: "Mittihouse Collective",
      location: "Jaipur, Rajasthan, India",
      craftSpecialties: ["Ceramics", "Home Décor", "Studio Pottery"],
      description:
        "Small-batch stoneware and sculpted terracotta vessels fired in wood-ash kilns.",
      leadTimeDays: 28,
    },
    {
      email: "ishaan@ishaanmetal.test",
      name: "Ishaan Khan",
      businessName: "Ishaan Metalcraft",
      location: "Moradabad, Uttar Pradesh, India",
      craftSpecialties: ["Lighting", "Brasswork", "Architectural Hardware"],
      description:
        "Master brass-smiths producing hand-spun table lamps, sconces, and architectural inlays.",
      leadTimeDays: 32,
    },
    {
      email: "bikaner@bikanerlooms.test",
      name: "Raghavendra Singh",
      businessName: "Bikaner Loom Collective",
      location: "Bikaner, Rajasthan, India",
      craftSpecialties: ["Rugs & Carpets", "Hand-Knotted Wool", "Flatweave Dhurries"],
      description:
        "Carpet weaving cooperative producing 120-KPSI Bikaner wool lobby rugs and custom runner dimensions.",
      leadTimeDays: 42,
    },
    {
      email: "saharanpur@saharanpurinlay.test",
      name: "Tariq Ansari",
      businessName: "Saharanpur Woodcraft & Metal Atelier",
      location: "Saharanpur, Uttar Pradesh, India",
      craftSpecialties: ["Wooden Crafts", "Home Décor", "Seating & Inlay"],
      description:
        "Fine woodcraft and metal-relief workshop crafting cane-and-teak seating, rosewood trays, and Dhokra wall reliefs.",
      leadTimeDays: 30,
    },
  ];

  const artisanProfilesByEmail = new Map<string, typeof artisanProfile>([
    [artisanUser.email, artisanProfile],
  ]);

  for (const spec of extraArtisans) {
    const userDoc = await UserModel.findOneAndUpdate(
      { email: spec.email },
      {
        $setOnInsert: {
          email: spec.email,
          passwordHash,
          name: spec.name,
          role: UserRole.ARTISAN,
          status: UserStatus.ACTIVE,
        },
      },
      { upsert: true, new: true },
    );
    const profDoc = await ArtisanProfileModel.findOneAndUpdate(
      { userId: userDoc._id },
      {
        $setOnInsert: {
          userId: userDoc._id,
          businessName: spec.businessName,
          location: spec.location,
          craftSpecialties: spec.craftSpecialties,
          description: spec.description,
          verificationStatus: VerificationStatus.VERIFIED,
          leadTimeDays: spec.leadTimeDays,
        },
      },
      { upsert: true, new: true },
    );
    artisanProfilesByEmail.set(spec.email, profDoc);
  }

  const existingProducts = await ProductModel.countDocuments({
    artisanProfileId: artisanProfile._id,
  });

  if (existingProducts === 0) {
    const noorProf = artisanProfilesByEmail.get("noor@noortextiles.test") ?? artisanProfile;
    const mittiProf = artisanProfilesByEmail.get("mitti@mittihouse.test") ?? artisanProfile;
    const ishaanProf = artisanProfilesByEmail.get("ishaan@ishaanmetal.test") ?? artisanProfile;
    const bikanerProf = artisanProfilesByEmail.get("bikaner@bikanerlooms.test") ?? artisanProfile;
    const saharanpurProf =
      artisanProfilesByEmail.get("saharanpur@saharanpurinlay.test") ?? artisanProfile;

    await ProductModel.insertMany([
      {
        artisanProfileId: artisanProfile._id,
        category: "Furniture",
        name: "Hand-carved Walnut Console",
        description:
          "A sculptural console shaped by master carvers from sustainably sourced Indian walnut. Each piece carries subtle variations that celebrate the hand of its maker.",
        baseAmountMinor: 42000,
        currency: "USD",
        minOrderQuantity: 5,
        customizable: true,
        materials: ["Indian Walnut", "Natural Tung Oil Finish", "Brushed Brass Pulls"],
        active: true,
        images: [
          {
            url: "/assets/products/walnut-console.jpg",
            sortOrder: 0,
            altText: "Hand-carved Walnut Console",
          },
        ],
      },
      {
        artisanProfileId: artisanProfile._id,
        category: "Furniture",
        name: "Bespoke Sheesham & Brass Dining Table",
        description:
          "Hand-planed Indian rosewood dining table with brushed brass inlay, customizable dimensions up to 320cm.",
        baseAmountMinor: 165000,
        currency: "USD",
        minOrderQuantity: 2,
        customizable: true,
        materials: ["Sheesham Rosewood", "Brushed Solid Brass"],
        active: true,
        images: [
          {
            url: "/assets/products/sheesham-dining-table.jpg",
            sortOrder: 0,
            altText: "Bespoke Sheesham and Brass Dining Table",
          },
        ],
      },
      {
        artisanProfileId: saharanpurProf._id,
        category: "Furniture",
        name: "Woven Cane & Solid Teak Lounge Chair",
        description:
          "Low-profile lounge armchair combining sculpted solid teak armrests with double-woven natural rattan cane webbing.",
        baseAmountMinor: 29500,
        currency: "USD",
        minOrderQuantity: 6,
        customizable: true,
        materials: ["Seasoned Teak Wood", "Natural Rattan Cane Webbing"],
        active: true,
        images: [
          {
            url: "/assets/products/cane-teak-chair.jpg",
            sortOrder: 0,
            altText: "Woven Cane and Solid Teak Lounge Chair",
          },
        ],
      },
      {
        artisanProfileId: bikanerProf._id,
        category: "Rugs & Carpets",
        name: "Hand-Knotted Bikaner Wool Lobby Rug",
        description:
          "120-knots-per-square-inch Bikaner wool carpet dyed with botanical indigo and madder root.",
        baseAmountMinor: 89000,
        currency: "USD",
        minOrderQuantity: 1,
        customizable: true,
        materials: ["100% Bikaner Wool", "Organic Cotton Warp"],
        active: true,
        images: [
          {
            url: "/assets/products/bikaner-wool-rug.jpg",
            sortOrder: 0,
            altText: "Hand-knotted Bikaner wool lobby rug",
          },
        ],
      },
      {
        artisanProfileId: noorProf._id,
        category: "Textiles",
        name: "Chanderi Floral Cushions",
        description:
          "Handloom Chanderi silk-cotton cushions printed with carved teak blocks and vegetable dyes.",
        baseAmountMinor: 3200,
        currency: "USD",
        minOrderQuantity: 20,
        customizable: true,
        materials: ["Chanderi Silk-Cotton", "Natural Indigo"],
        active: true,
        images: [
          {
            url: "/assets/products/chanderi-cushions.jpg",
            sortOrder: 0,
            altText: "Chanderi Floral Cushions",
          },
        ],
      },
      {
        artisanProfileId: mittiProf._id,
        category: "Ceramics",
        name: "Sculpted Ceramic Vessels",
        description:
          "Wheel-thrown Jaipur stoneware vessels finished in matte mineral glaze for architectural interiors.",
        baseAmountMinor: 4800,
        currency: "USD",
        minOrderQuantity: 12,
        customizable: true,
        materials: ["Jaipur Stoneware", "Matte Mineral Glaze"],
        active: true,
        images: [
          {
            url: "/assets/products/ceramic-vessels.jpg",
            sortOrder: 0,
            altText: "Sculpted Ceramic Vessels",
          },
        ],
      },
      {
        artisanProfileId: ishaanProf._id,
        category: "Lighting",
        name: "Antique Brass Table Lamp",
        description:
          "Hand-spun Moradabad solid brass lamp with warm patinated finish and UL/CE-ready wiring.",
        baseAmountMinor: 9600,
        currency: "USD",
        minOrderQuantity: 10,
        customizable: true,
        materials: ["Spun Solid Brass", "Woven Linen Shade"],
        active: true,
        images: [
          {
            url: "/assets/products/brass-table-lamp.jpg",
            sortOrder: 0,
            altText: "Antique Brass Table Lamp",
          },
        ],
      },
      {
        artisanProfileId: ishaanProf._id,
        category: "Lighting",
        name: "Braided Rattan & Aged Brass Pendant",
        description:
          "Sculptural dome pendant pairing hand-braided natural cane louvers with aged solid brass canopies.",
        baseAmountMinor: 11800,
        currency: "USD",
        minOrderQuantity: 8,
        customizable: true,
        materials: ["Natural Braided Rattan", "Aged Brass Canopy"],
        active: true,
        images: [
          {
            url: "/assets/products/rattan-brass-pendant.jpg",
            sortOrder: 0,
            altText: "Braided Rattan and Aged Brass Pendant",
          },
        ],
      },
      {
        artisanProfileId: saharanpurProf._id,
        category: "Wooden Crafts",
        name: "Carved Rosewood & Brass Valet Trays",
        description:
          "Pair of carved Indian rosewood hospitality serving and valet trays inlaid with fine flush brass lines.",
        baseAmountMinor: 3800,
        currency: "USD",
        minOrderQuantity: 15,
        customizable: true,
        materials: ["Indian Rosewood", "Fine Brass Wire Inlay"],
        active: true,
        images: [
          {
            url: "/assets/products/rosewood-trays.jpg",
            sortOrder: 0,
            altText: "Carved Rosewood and Brass Valet Trays",
          },
        ],
      },
      {
        artisanProfileId: saharanpurProf._id,
        category: "Home Décor",
        name: "Hammered Brass & Dhokra Wall Relief",
        description:
          "Gallery-grade wall relief handcrafted from hammered bronze-toned brass with traditional coiled textures.",
        baseAmountMinor: 24000,
        currency: "USD",
        minOrderQuantity: 4,
        customizable: true,
        materials: ["Hammered Solid Brass", "Lost-Wax Cast Accents"],
        active: true,
        images: [
          {
            url: "/assets/products/dhokra-wall-art.jpg",
            sortOrder: 0,
            altText: "Hammered Brass and Dhokra Wall Relief",
          },
        ],
      },
    ]);
  }

  // Seed one sample sourcing request + pending quote for Buyer demo if none exist
  const existingRequests = await SourcingRequestModel.countDocuments({
    buyerCompanyId: buyerCompany._id,
  });
  if (existingRequests === 0) {
    const sreq = await SourcingRequestModel.create({
      buyerCompanyId: buyerCompany._id,
      requesterUserId: buyerUser._id,
      assignedArtisanId: artisanProfile._id,
      title: "Boutique hotel bedside tables (40 pcs)",
      description:
        "Looking for 40 solid walnut side tables with hand-carved detailing, rounded edges, and matte export lacquer.",
      productType: "Furniture",
      quantity: 40,
      dimensions: "55 × 45 × 60 cm",
      materialPreferences: "FSC Indian Walnut + Natural Oil Finish",
      targetBudgetMinor: 1200000,
      currency: "USD",
      destinationCountry: "GB",
      status: SourcingRequestStatus.QUOTED,
      files: [],
    });

    await QuoteModel.create({
      sourcingRequestId: sreq._id,
      buyerCompanyId: buyerCompany._id,
      assignedArtisanId: artisanProfile._id,
      issuedByUserId: admin._id,
      status: QuoteStatus.PENDING,
      currency: "USD",
      subtotalMinor: 1100000,
      shippingMinor: 160000,
      taxMinor: 38000,
      dutiesIncluded: false,
      totalMinor: 1298000,
      depositPercent: 30,
      expiresAt: new Date(Date.now() + 21 * 86400 * 1000),
      terms:
        "Price includes one pre-production sample and two finish options. Estimated production is 7 weeks after sample approval.",
      lineItems: [
        {
          description: "Custom walnut bedside table",
          quantity: 40,
          unitAmountMinor: 24500,
          currency: "USD",
          lineTotalMinor: 980000,
        },
        {
          description: "FSC certified timber allocation",
          quantity: 40,
          unitAmountMinor: 1800,
          currency: "USD",
          lineTotalMinor: 72000,
        },
        {
          description: "Export crating & moisture-sealed packaging",
          quantity: 40,
          unitAmountMinor: 1200,
          currency: "USD",
          lineTotalMinor: 48000,
        },
      ],
    });
  }

  logger.info(
    {
      adminEmail: admin.email,
      artisanEmail: artisanUser.email,
      buyerEmail: buyerUser.email,
    },
    "Seed completed successfully",
  );
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  process.argv[1]!.replace(/\\/g, "/").endsWith("src/scripts/seed.ts");

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabase())
    .then(() => disconnectDatabase())
    .catch((err) => {
      logger.error({ err }, "Seed failed");
      process.exit(1);
    });
}
