import {
  MilestoneStatus,
  OrderStatus,
  ShipmentStatus,
} from "../../common/constants/enums.ts";
import { AppError } from "../../common/errors/app-error.ts";

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.DRAFT]: [OrderStatus.QUOTED, OrderStatus.CANCELLED],
  [OrderStatus.QUOTED]: [OrderStatus.QUOTE_ACCEPTED, OrderStatus.CANCELLED],
  [OrderStatus.QUOTE_ACCEPTED]: [OrderStatus.AWAITING_DEPOSIT, OrderStatus.CANCELLED],
  [OrderStatus.AWAITING_DEPOSIT]: [
    OrderStatus.CONFIRMED,
    OrderStatus.ON_HOLD,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CONFIRMED]: [
    OrderStatus.IN_PRODUCTION,
    OrderStatus.ON_HOLD,
    OrderStatus.DISPUTED,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.IN_PRODUCTION]: [
    OrderStatus.QUALITY_CHECK,
    OrderStatus.AWAITING_FINAL_PAYMENT,
    OrderStatus.READY_TO_SHIP,
    OrderStatus.ON_HOLD,
    OrderStatus.DISPUTED,
  ],
  [OrderStatus.QUALITY_CHECK]: [
    OrderStatus.AWAITING_FINAL_PAYMENT,
    OrderStatus.READY_TO_SHIP,
    OrderStatus.IN_PRODUCTION,
    OrderStatus.ON_HOLD,
    OrderStatus.DISPUTED,
  ],
  [OrderStatus.AWAITING_FINAL_PAYMENT]: [
    OrderStatus.READY_TO_SHIP,
    OrderStatus.ON_HOLD,
    OrderStatus.DISPUTED,
  ],
  [OrderStatus.READY_TO_SHIP]: [
    OrderStatus.SHIPPED,
    OrderStatus.ON_HOLD,
    OrderStatus.DISPUTED,
  ],
  [OrderStatus.SHIPPED]: [OrderStatus.DELIVERED, OrderStatus.DISPUTED],
  [OrderStatus.DELIVERED]: [OrderStatus.DISPUTED],
  [OrderStatus.ON_HOLD]: [
    OrderStatus.AWAITING_DEPOSIT,
    OrderStatus.CONFIRMED,
    OrderStatus.IN_PRODUCTION,
    OrderStatus.QUALITY_CHECK,
    OrderStatus.AWAITING_FINAL_PAYMENT,
    OrderStatus.READY_TO_SHIP,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.DISPUTED]: [
    OrderStatus.IN_PRODUCTION,
    OrderStatus.READY_TO_SHIP,
    OrderStatus.CANCELLED,
  ],
  [OrderStatus.CANCELLED]: [],
};

export function assertValidOrderTransition(params: {
  from: OrderStatus;
  to: OrderStatus;
  depositPaid: boolean;
  amountPaidMinor: number;
  totalMinor: number;
}): void {
  if (params.from === params.to) return;

  const allowed = ALLOWED_ORDER_TRANSITIONS[params.from] ?? [];
  if (!allowed.includes(params.to)) {
    throw AppError.unprocessable(
      `Invalid order state transition from ${params.from} to ${params.to}`,
    );
  }

  if (params.to === OrderStatus.CONFIRMED && !params.depositPaid) {
    throw AppError.unprocessable(
      "Order cannot move to CONFIRMED before deposit payment is verified via Stripe",
    );
  }

  if (params.to === OrderStatus.READY_TO_SHIP && params.amountPaidMinor < params.totalMinor) {
    throw AppError.unprocessable(
      `Order cannot move to READY_TO_SHIP until full balance is paid (${params.amountPaidMinor}/${params.totalMinor} minor units)`,
    );
  }
}

export const ORDER_STATUS_VALUES = Object.values(OrderStatus);
export const MILESTONE_STATUS_VALUES = Object.values(MilestoneStatus);
export const SHIPMENT_STATUS_VALUES = Object.values(ShipmentStatus);
