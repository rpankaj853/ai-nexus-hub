import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes/routes";

function PaymentCancelPage() {
  const navigate = useNavigate();

  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-white text-center">
      {/* Icon */}
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/5 border border-white/15">
        <i className="pi pi-times-circle text-4xl text-white/50" />
      </div>

      {/* Message */}
      <div>
        <h1 className="text-3xl font-bold">Payment cancelled</h1>
        <p className="mt-2 text-sm text-white/50">
          No charges were made. You can upgrade anytime.
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={() => navigate(ROUTES.upgrade)}
          className="h-11 rounded-full bg-white px-7 text-sm font-semibold text-black transition hover:bg-white/90"
        >
          View Plans
        </button>
        <button
          onClick={() => navigate(ROUTES.home)}
          className="h-11 rounded-full border border-white/20 px-7 text-sm font-medium text-white/70 transition hover:bg-white/10"
        >
          Go to Home
        </button>
      </div>
    </div>
  );
}

export default PaymentCancelPage;
