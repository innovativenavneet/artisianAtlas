import bcrypt from "bcryptjs";
import {
  PlanCode,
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

  await CompanyModel.findOneAndUpdate(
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

  const existingProducts = await ProductModel.countDocuments({
    artisanProfileId: artisanProfile._id,
  });

  if (existingProducts === 0) {
    await ProductModel.insertMany([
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
        category: "Carpets",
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
    ]);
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
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/"));

if (isDirectRun) {
  connectDatabase()
    .then(() => seedDatabase())
    .then(() => disconnectDatabase())
    .catch((err) => {
      logger.error({ err }, "Seed failed");
      process.exit(1);
    });
}
