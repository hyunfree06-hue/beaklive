import { z } from "zod";

export const tossConfirmSchema = z.object({
  paymentKey: z.string().min(1),
  orderId: z.string().min(1),
  amount: z.number().int().positive(),
});

export type TossConfirmInput = z.infer<typeof tossConfirmSchema>;

export type TossPayment = {
  paymentKey: string;
  orderId: string;
  status: string;
  totalAmount: number;
  method?: string;
  approvedAt?: string;
};

function requireTossSecret() {
  const secret = process.env.TOSS_SECRET_KEY;
  if (!secret) {
    throw new Error("Missing TOSS_SECRET_KEY");
  }
  return secret;
}

export async function confirmTossPayment(
  input: TossConfirmInput,
): Promise<TossPayment> {
  const secret = requireTossSecret();
  const auth = Buffer.from(`${secret}:`).toString("base64");

  const response = await fetch(
    "https://api.tosspayments.com/v1/payments/confirm",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey: input.paymentKey,
        orderId: input.orderId,
        amount: input.amount,
      }),
    },
  );

  const json: unknown = await response.json();
  if (!response.ok) {
    const message =
      typeof json === "object" &&
      json &&
      "message" in json &&
      typeof (json as { message: unknown }).message === "string"
        ? (json as { message: string }).message
        : "Toss confirm failed";
    throw new Error(message);
  }

  const payment = json as {
    paymentKey: string;
    orderId: string;
    status: string;
    totalAmount: number;
    method?: string;
    approvedAt?: string;
  };

  return {
    paymentKey: payment.paymentKey,
    orderId: payment.orderId,
    status: payment.status,
    totalAmount: payment.totalAmount,
    method: payment.method,
    approvedAt: payment.approvedAt,
  };
}

export async function fetchTossPayment(paymentKey: string): Promise<TossPayment> {
  const secret = requireTossSecret();
  const auth = Buffer.from(`${secret}:`).toString("base64");
  const response = await fetch(
    `https://api.tosspayments.com/v1/payments/${paymentKey}`,
    {
      headers: { Authorization: `Basic ${auth}` },
    },
  );
  const json: unknown = await response.json();
  if (!response.ok) {
    throw new Error("Failed to fetch Toss payment");
  }
  const payment = json as TossPayment;
  return payment;
}
