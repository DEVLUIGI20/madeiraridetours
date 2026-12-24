
import { getStripe } from '../lib/stripe';
import { supabase } from '../lib/supabase';

export const paymentService = {
  async startCheckout({ booking, customer }) {
    if (!supabase) {
      throw new Error(
        'Serviço de pagamento indisponível (Supabase não configurado).'
      );
    }

    if (!booking?.ref || !customer?.email) {
      throw new Error('Dados da reserva ou cliente inválidos.');
    }

    // 1. Prepare voucher data.
    // The initial frontend price is temporary and will be replaced
    // with the authoritative backend price before redirecting.

    const voucherKey = `voucher_${booking.ref}`;

    const voucher = {
      booking_ref: booking.ref,
      customer_name: customer.name,
      customer_email: customer.email,
      customer_phone: customer.phone,
      service_name: booking.service_title,
      booking_date: booking.date,
      booking_time: booking.time_slot,
      return_date: booking.return_date || null,
      return_time: booking.return_time || null,
      trip_type: booking.trip_type || 'one-way',
      passengers: booking.passengers,
      pickup_location: booking.pickup_location,
      flight_number: booking.flight_number || null,
      total_amount: null,
      payment_method: 'stripe_card',
      service_id: booking.service_id,
      service_type: booking.service_type,
      language: booking.language || 'en',
      poncha_stop: booking.poncha_stop || false,
      poncha_location: booking.poncha_location || null,
      notes: booking.notes || null,
    };

    // 2. Cache voucher locally.

    try {
      sessionStorage.setItem(
        voucherKey,
        JSON.stringify(voucher)
      );
    } catch (storageErr) {
      console.warn(
        '[paymentService] Failed to cache voucher:',
        storageErr
      );
    }

    // 3. Call Supabase Edge Function.
    // Prices are calculated exclusively by the backend.

    const { data, error } = await supabase.functions.invoke(
      'create-checkout',
      {
        body: {
          booking_ref: booking.ref,
          service_type: booking.service_type,
          service_id: booking.service_id,

          booking_date: booking.date,
          booking_time: booking.time_slot,

          return_date: booking.return_date || null,
          return_time: booking.return_time || null,

          trip_type: booking.trip_type || 'one-way',
          passengers: booking.passengers,

          location_id:
            booking.location_id ||
            booking.locationId ||
            null,

          route_id:
            booking.route_id ||
            booking.routeId ||
            null,

          pickup_location: booking.pickup_location || '',
          flight_number: booking.flight_number || null,

          payment_method: 'stripe_card',

          notes: booking.notes || null,
          poncha_stop: booking.poncha_stop || false,
          poncha_location: booking.poncha_location || null,

          language: booking.language || 'pt',

          customer,

          success_url:
            `${window.location.origin}/booking/success?ref=${encodeURIComponent(booking.ref)}`,

          cancel_url:
            `${window.location.origin}/booking/cancel?ref=${encodeURIComponent(booking.ref)}`,
        },
      }
    );

    if (error) {
      let detail = error.message || 'Não foi possível iniciar o pagamento no Stripe.';
      try {
        if (error.context && typeof error.context.json === 'function') {
          const errBody = await error.context.json();
          if (errBody?.error) detail = errBody.error;
        }
      } catch {
        // Keep default error message if body is not JSON
      }

      console.error(
        '[paymentService] create-checkout error:',
        detail,
        error
      );

      throw new Error(detail);
    }

    // 4. Validate backend response.

    const authoritativePrice = Number(data?.total_amount_eur);

    if (
      !data ||
      !Number.isFinite(authoritativePrice) ||
      authoritativePrice <= 0
    ) {
      throw new Error(
        data?.error ||
        'O backend não devolveu um preço válido para a reserva.'
      );
    }

    // 5. Update voucher with authoritative backend price
    // BEFORE redirecting to Stripe.

    voucher.total_amount = authoritativePrice;

    try {
      sessionStorage.setItem(
        voucherKey,
        JSON.stringify(voucher)
      );
    } catch (storageErr) {
      console.warn(
        '[paymentService] Failed to update voucher:',
        storageErr
      );
    }

    // 6. Redirect to Stripe Checkout.

    if (data.url) {
      window.location.assign(data.url);
      return;
    }

    if (data.sessionId) {
      const stripe = await getStripe();

      if (!stripe) {
        throw new Error('Stripe is not configured.');
      }

      return stripe.redirectToCheckout({
        sessionId: data.sessionId,
      });
    }

    throw new Error(
      data.error ||
      'Não foi possível criar a sessão de pagamento no Stripe.'
    );
  },

  async redirectToCheckout(sessionId) {
    const stripe = await getStripe();

    if (!stripe) {
      throw new Error('Stripe is not configured.');
    }

    return stripe.redirectToCheckout({
      sessionId,
    });
  },
};

export default paymentService;
