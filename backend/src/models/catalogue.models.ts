import mongoose, { Schema, type InferSchemaType } from "mongoose";
import { VerificationStatus } from "../common/constants/enums.ts";

const artisanProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    craftSpecialties: { type: [String], default: [] },
    description: { type: String, default: "", trim: true },
    verificationStatus: {
      type: String,
      enum: Object.values(VerificationStatus),
      default: VerificationStatus.VERIFIED,
      index: true,
    },
    leadTimeDays: { type: Number, default: 30, min: 1 },
  },
  { timestamps: true },
);

export type ArtisanProfileDoc = InferSchemaType<typeof artisanProfileSchema> & {
  _id: mongoose.Types.ObjectId;
};
export const ArtisanProfileModel = mongoose.model("ArtisanProfile", artisanProfileSchema);

const productImageSchema = new Schema(
  {
    url: { type: String, required: true },
    sortOrder: { type: Number, default: 0 },
    altText: { type: String, default: "" },
  },
  { _id: true },
);

const productSchema = new Schema(
  {
    artisanProfileId: {
      type: Schema.Types.ObjectId,
      ref: "ArtisanProfile",
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    baseAmountMinor: { type: Number, required: true, min: 1 },
    currency: { type: String, required: true, uppercase: true, default: "USD" },
    minOrderQuantity: { type: Number, default: 1, min: 1 },
    customizable: { type: Boolean, default: true },
    materials: { type: [String], default: [] },
    active: { type: Boolean, default: true, index: true },
    images: { type: [productImageSchema], default: [] },
  },
  { timestamps: true },
);

productSchema.index({ name: "text", description: "text", category: "text" });

export type ProductDoc = InferSchemaType<typeof productSchema> & { _id: mongoose.Types.ObjectId };
export const ProductModel = mongoose.model("Product", productSchema);
