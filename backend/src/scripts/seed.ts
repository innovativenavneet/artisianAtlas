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
        name: "GlobalCraft Operations Admin",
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
        materials: ["Indian Walnut", "Natural Oil Finish"],
        active: true,
        images: [
          {
            url: "/assets/craft-collection.png",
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
        baseAmountMinor: 185000,
        currency: "USD",
        minOrderQuantity: 2,
        customizable: true,
        materials: ["Sheesham Wood", "Brushed Brass"],
        active: true,
        images: [
          {
            url: "https://images.unsplash.com/photo-1617806118233-18e1de247200?w=900",
            sortOrder: 0,
            altText: "Handcrafted solid wood dining table",
          },
        ],
      },
      {
        artisanProfileId: artisanProfile._id,
        category: "Rugs & Carpets",
        name: "Hand-Knotted Bikaner Wool Lobby Rug",
        description:
          "120-knots-per-square-inch Bikaner wool carpet dyed with botanical indigo and madder root.",
        baseAmountMinor: 92000,
        currency: "USD",
        minOrderQuantity: 1,
        customizable: true,
        materials: ["Bikaner Wool", "Organic Cotton Warp"],
        active: true,
        images: [
          {
            url: "https://images.unsplash.com/photo-1600166898405-da9535204843?w=900",
            sortOrder: 0,
            altText: "Hand-knotted wool carpet",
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
            url: "/assets/craft-collection.png",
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
            url: "/assets/craft-collection.png",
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
        materials: ["Solid Brass", "Hand-turned Wood Base"],
        active: true,
        images: [
          {
            url: "/assets/craft-collection.png",
            sortOrder: 0,
            altText: "Antique Brass Table Lamp",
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
