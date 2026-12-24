
// @ts-nocheck - Runs on Supabase Edge Runtime (Deno), not Node/Vite TypeScript
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

function escapeHtml(value: unknown): string {
  return String(value ?? '—').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char] || char);
}

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const signature = req.headers.get('stripe-signature');
  const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (
    !signature ||
    !stripeSecret ||
    !webhookSecret ||
    !supabaseUrl ||
    !serviceKey
  ) {
    return new Response('Missing configuration or signature', {
      status: 400,
    });
  }

  const stripe = new Stripe(stripeSecret, {
    apiVersion: '2024-06-20',
  });

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    // 1. Verify Stripe webhook signature

    const rawBody = await req.text();

    const event = await stripe.webhooks.constructEventAsync(
      rawBody,
      signature,
      webhookSecret,
    );

    const supportedEvents = [
      'checkout.session.completed',
      'checkout.session.async_payment_succeeded',
      'checkout.session.expired',
    ];

    if (!supportedEvents.includes(event.type)) {
      return new Response(
        JSON.stringify({ received: true, ignored: true }),
        { status: 200 },
      );
    }

    const session = event.data.object as Stripe.Checkout.Session;
    const bookingRef = session.metadata?.booking_ref;

    if (!bookingRef) {
      console.error('Missing booking_ref in Stripe metadata.');

      return new Response('Missing booking reference', {
        status: 400,
      });
    }

    // 2. Find booking

    const { data: booking, error: bookingError } = await supabase
      .from('bookings')
      .select('*')
      .eq('booking_ref', bookingRef)
      .maybeSingle();

    if (bookingError) {
      console.error('Booking lookup error:', bookingError);

      return new Response('Database lookup failed', {
        status: 500,
      });
    }

    if (!booking) {
      console.error('Booking not found:', bookingRef);

      return new Response('Booking not found', {
        status: 404,
      });
    }

    // 3. Check Stripe session identity

    if (
      booking.stripe_session_id &&
      booking.stripe_session_id !== session.id
    ) {
      console.error('Stripe session mismatch:', bookingRef);

      return new Response('Stripe session mismatch', {
        status: 400,
      });
    }

    // 4. Handle expired checkout sessions

    if (event.type === 'checkout.session.expired') {
      const { error } = await supabase
        .from('bookings')
        .update({
          status: 'cancelled',
          payment_status: 'expired',
        })
        .eq('booking_ref', bookingRef)
        .eq('payment_status', 'pending');

      if (error) {
        console.error('Expiration update error:', error);

        return new Response('Database update failed', {
          status: 500,
        });
      }

      return new Response(
        JSON.stringify({ received: true, expired: true }),
        { status: 200 },
      );
    }

    // 5. Only process effectively paid sessions

    if (session.payment_status !== 'paid') {
      return new Response(
        JSON.stringify({
          received: true,
          pending_payment: true,
        }),
        { status: 200 },
      );
    }

    // 6. Verify amount and currency

    const expectedAmount = Math.round(
      Number(booking.total_amount) * 100,
    );

    if (
      !Number.isSafeInteger(expectedAmount) ||
      expectedAmount <= 0 ||
      session.amount_total !== expectedAmount ||
      session.currency?.toLowerCase() !== 'eur'
    ) {
      console.error('Payment amount mismatch:', {
        bookingRef,
        expectedAmount,
        receivedAmount: session.amount_total,
        currency: session.currency,
      });

      return new Response('Payment amount mismatch', {
        status: 400,
      });
    }

    // 7. Atomic transition: pending -> paid
    // Stripe retries will not execute this transition twice.

    const { data: updatedBooking, error: updateError } = await supabase
      .from('bookings')
      .update({
        payment_status: 'paid',
        status: 'confirmed',
        stripe_session_id: session.id,
        paid_at: new Date().toISOString(),
      })
      .eq('booking_ref', bookingRef)
      .eq('payment_status', 'pending')
      .select('*')
      .maybeSingle();

    if (updateError) {
      console.error('Payment update error:', updateError);

      return new Response('Database update failed', {
        status: 500,
      });
    }

    // Already processed by a previous webhook delivery.

    if (!updatedBooking) {
      if (booking.payment_status === 'paid') {
        return new Response(
          JSON.stringify({
            received: true,
            already_processed: true,
          }),
          { status: 200 },
        );
      }

      console.error('Booking was not in pending state:', {
        bookingRef,
        paymentStatus: booking.payment_status,
      });

      return new Response('Booking is not pending', {
        status: 409,
      });
    }

    // 8. Send confirmation email only on the first paid transition.

    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const notifyEmail =
      Deno.env.get('BOOKING_NOTIFY_EMAIL') ||
      'info@madeiraridetours.com';

    const fromEmail =
      Deno.env.get('RESEND_FROM_EMAIL') ||
      'Madeira Ride Tours <onboarding@resend.dev>';

    if (resendApiKey) {
      try {
        const summaryHtml = `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;">
            <h2>Reserva Confirmada — ${escapeHtml(updatedBooking.booking_ref)}</h2>
            <p><strong>Cliente:</strong> ${escapeHtml(updatedBooking.customer_name)}</p>
            <p><strong>Email:</strong> ${escapeHtml(updatedBooking.customer_email)}</p>
            <p><strong>Telefone:</strong> ${escapeHtml(updatedBooking.customer_phone)}</p>
            <p><strong>Serviço:</strong> ${escapeHtml(updatedBooking.service_name)}</p>
            <p><strong>Data / Hora:</strong> ${escapeHtml(updatedBooking.booking_date)} às ${escapeHtml(updatedBooking.booking_time)}</p>
            ${updatedBooking.return_date
            ? `<p><strong>Regresso:</strong> ${escapeHtml(updatedBooking.return_date)} ${escapeHtml(updatedBooking.return_time)}</p>`
            : ''
          }
            <p><strong>Recolha:</strong> ${escapeHtml(updatedBooking.pickup_location)}</p>
            <p><strong>Passageiros:</strong> ${escapeHtml(updatedBooking.passengers)}</p>
            ${updatedBooking.flight_number
            ? `<p><strong>Voo:</strong> ${escapeHtml(updatedBooking.flight_number)}</p>`
            : ''
          }
            ${updatedBooking.notes
            ? `<p><strong>Notas:</strong> ${escapeHtml(updatedBooking.notes)}</p>`
            : ''
          }
            <p><strong>Total Pago:</strong> €${escapeHtml(updatedBooking.total_amount)}</p>
          </div>
        `;

        const recipients = [
          ...new Set([
            notifyEmail,
            updatedBooking.customer_email,
          ].filter(Boolean)),
        ];

        const emailResponse = await fetch(
          'https://api.resend.com/emails',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromEmail,
              to: recipients,
              subject: `Pagamento Confirmado #${updatedBooking.booking_ref} — Madeira Ride Tours`,
              html: summaryHtml,
            }),
          },
        );

        if (!emailResponse.ok) {
          const errorBody = await emailResponse.text();

          console.error('Resend API error:', errorBody);
        } else {
          // Record successful email delivery request.

          const { error: emailUpdateError } = await supabase
            .from('bookings')
            .update({
              confirmation_email_sent_at: new Date().toISOString(),
            })
            .eq('booking_ref', bookingRef)
            .is('confirmation_email_sent_at', null);

          if (emailUpdateError) {
            console.error(
              'Could not record email timestamp:',
              emailUpdateError,
            );
          }
        }
      } catch (emailError) {
        // Payment remains confirmed even if email delivery fails.
        console.error('Confirmation email error:', emailError);
      }
    } else {
      console.warn('RESEND_API_KEY not configured. Email not sent.');
    }

    return new Response(
      JSON.stringify({
        received: true,
        paid: true,
        booking_ref: bookingRef,
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
        },
      },
    );

  } catch (err) {
    console.error('Stripe webhook error:', err);

    return new Response('Webhook verification or processing failed', {
      status: 400,
    });
  }
});
