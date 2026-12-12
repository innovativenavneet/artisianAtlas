import mongoose from "mongoose";
import { AppError } from "../../common/errors/app-error.ts";
import { getStripeClient, isStripeTestMode } from "../../config/stripe.ts";
import { CompanyModel, StripeCustomerModel, UserModel } from "../../models/index.ts";

export async function ensureStripeCustomerForCompany(companyId: string) {
  const existing = await StripeCustomerModel.findOne({
    companyId: new mongoose.Types.ObjectId(companyId),
  });
  if (existing) {
    return existing;
  }

  const company = await CompanyModel.findById(companyId).lean();
  if (!company) {
    throw AppError.notFound("Company");
  }
  const owner = await UserModel.findById(company.ownerUserId).lean();
  if (!owner) {
    throw AppError.notFound("Company owner user");
  }

  const stripe = getStripeClient();
  const customer = await stripe.customers.create({
    email: owner.email,
    name: company.name,
    metadata: {
      companyId: company._id.toString(),
      userId: owner._id.toString(),
      country: company.country,
    },
  });

  return StripeCustomerModel.create({
    userId: owner._id,
    companyId: company._id,
    stripeCustomerId: customer.id,
    livemode: !isStripeTestMode() && customer.livemode,
  });
}
