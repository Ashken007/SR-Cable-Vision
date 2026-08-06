import { PaymentMethod } from '../types';

export interface RazorpayCheckoutParams {
  amount: number; // in Rupees
  planId?: string;
  planName?: string;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  key?: string;
  currency?: string;
  name?: string;
  description?: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  handler?: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
    method?: PaymentMethod;
  }) => void;
  onSuccess?: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
    method?: PaymentMethod;
  }) => void;
  onFailure?: (error: { message: string }) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

/**
 * Dynamically loads the official Razorpay Checkout SDK (checkout.js)
 */
export function loadRazorpaySDK(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Opens the Official Razorpay Standard Checkout
 * Flow:
 * 1. Loads official checkout.js SDK
 * 2. Requests real order_id from backend (/api/create-razorpay-order)
 * 3. Opens official Razorpay modal (new window.Razorpay(options).open())
 * 4. Verifies HMAC signature on backend (/api/verify-razorpay-payment)
 */
export async function openRazorpayCheckout(params: RazorpayCheckoutParams): Promise<void> {
  try {
    // Step 1: Load official Razorpay Checkout SDK
    const isLoaded = await loadRazorpaySDK();
    if (!isLoaded || !window.Razorpay) {
      const errMsg = 'Unable to load Razorpay Checkout.';
      if (params.onFailure) params.onFailure({ message: errMsg });
      else alert(errMsg);
      return;
    }

    // Step 2: Request real Razorpay order_id from server
    const orderResponse = await fetch('/api/create-razorpay-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: params.amount,
        planId: params.planId,
        customerId: params.customerId,
        customerName: params.customerName || params.prefill?.name,
        notes: params.description || `SR Cable Vision Subscription - ${params.planName || ''}`,
      }),
    });

    if (!orderResponse.ok) {
      const errorData = await orderResponse.json().catch(() => ({}));
      const errMsg = errorData.error || errorData.message || 'Unable to create Razorpay order.';
      if (params.onFailure) params.onFailure({ message: errMsg });
      else alert(errMsg);
      return;
    }

    const orderData = await orderResponse.json();

    if (!orderData.success || !orderData.order_id) {
      const errMsg = orderData.error || 'Unable to create Razorpay order.';
      if (params.onFailure) params.onFailure({ message: errMsg });
      else alert(errMsg);
      return;
    }

    // Step 3: Configure Official Razorpay Checkout Options
    const options = {
      key: orderData.key_id || params.key || import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_SRCableVision2026',
      amount: orderData.amount, // Amount in paise
      currency: orderData.currency || 'INR',
      name: params.name || 'SR CABLE VISION',
      description: params.description || `Subscription Payment - ₹${params.amount}`,
      order_id: orderData.order_id, // REAL Razorpay order_id from backend
      prefill: {
        name: params.prefill?.name || params.customerName || '',
        email: params.prefill?.email || params.customerEmail || '',
        contact: params.prefill?.contact || params.customerPhone || '',
      },
      theme: {
        color: '#0284c7', // Sky Blue brand color
      },
      handler: async function (response: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
      }) {
        try {
          // Step 4: Verify HMAC SHA256 Signature on Backend
          const verifyResponse = await fetch('/api/verify-razorpay-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyData = await verifyResponse.json();

          if (!verifyResponse.ok || !verifyData.success) {
            const errMsg = verifyData.error || 'Payment verification failed.';
            if (params.onFailure) params.onFailure({ message: errMsg });
            else alert(errMsg);
            return;
          }

          // Signature verified successfully!
          const resultPayload = {
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
            method: 'Razorpay Online' as PaymentMethod,
          };

          if (params.handler) {
            params.handler(resultPayload);
          } else if (params.onSuccess) {
            params.onSuccess(resultPayload);
          }
        } catch (err: any) {
          const errMsg = 'Payment verification failed.';
          if (params.onFailure) params.onFailure({ message: errMsg });
          else alert(errMsg);
        }
      },
      modal: {
        ondismiss: function () {
          if (params.modal?.ondismiss) {
            params.modal.ondismiss();
          } else if (params.onFailure) {
            params.onFailure({ message: 'Payment window closed by user.' });
          }
        },
      },
    };

    // Instantiate and open official Razorpay Checkout SDK
    const rzpInstance = new window.Razorpay(options);

    rzpInstance.on('payment.failed', function (resp: any) {
      console.warn('[Razorpay Payment Event]: Payment failed or dismissed on checkout', resp);
      const errMsg = resp?.error?.description || 'Payment was not completed.';
      if (params.onFailure) {
        params.onFailure({ message: errMsg });
      } else {
        alert(`Payment Status: ${errMsg}`);
      }
    });

    rzpInstance.open();
  } catch (err: any) {
    console.error('[RAZORPAY CHECKOUT EXCEPTION]:', err);
    const errMsg = err?.message || 'Unable to open Razorpay Checkout.';
    if (params.onFailure) params.onFailure({ message: errMsg });
    else alert(errMsg);
  }
}
