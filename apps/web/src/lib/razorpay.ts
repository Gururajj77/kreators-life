/**
 * Razorpay Checkout, the one payment window: loaded once from Razorpay's own script (allowed in both Content-Security-Policies),
 * opened with an order the server made through payments.ts. The browser never decides that something is paid: the webhook does.
 * Used by the product page and the strategy session's live call.
 */
export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  handler: () => void;
  modal?: { ondismiss?: () => void };
}
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

let loading: Promise<void> | null = null;

/**
 * Loads Razorpay Checkout once and resolves when it is ready. Two taps share one load; a load that failed takes its script
 * out of the page, so the next tap starts fresh instead of waiting on a script that will never fire again.
 */
export function loadRazorpay(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return (loading ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.async = true;
    s.dataset.razorpay = '1';
    const drop = () => {
      s.remove();
      loading = null;
    };
    s.onload = () => {
      // A script that ran but gave no Razorpay (a page in its place) is dropped too, so a later tap tries again; the caller says it could not load.
      if (!window.Razorpay) drop();
      resolve();
    };
    s.onerror = () => {
      drop();
      reject(new Error('Could not load the payment window.'));
    };
    document.head.appendChild(s);
  }));
}
