import { Suspense } from "react";

import { PaymentSuccessClient } from "./payment-success-client";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<main className="p-8 text-center">결제 확인 중…</main>}>
      <PaymentSuccessClient />
    </Suspense>
  );
}
