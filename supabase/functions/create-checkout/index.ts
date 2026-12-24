
// @ts-nocheck - Runs on Supabase Edge Runtime (Deno), not Node/Vite TypeScript
import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type',
};

class HttpError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const POINT_ROUTES: Record<string, {
  name: string;
  price4: number;
  price8: number;
  tripType: string;
}> = {
  'hotel-pico-arieiro-achada-teixeira-hotel': {
    name: 'Hotel - Pico do Arieiro - Achada do Teixeira - Hotel',
    price4: 130,
    price8: 150,
    tripType: 'round-trip',
  },
  'hotel-pico-arieiro': {
    name: 'Hotel - Pico do Arieiro',
    price4: 45,
    price8: 55,
    tripType: 'one-way',
  },
  'calheta-funchal-calheta': {
    name: 'Calheta - Funchal - Calheta',
    price4: 90,
    price8: 110,
    tripType: 'round-trip',
  },
  'hotel-ponta-sao-lourenco': {
    name: 'Hotel - Ponta de São Lourenço',
    price4: 50,
    price8: 60,
    tripType: 'one-way',
  },
  'pico-arieiro-funchal': {
    name: 'Pico do Arieiro - Funchal',
    price4: 45,
    price8: 55,
    tripType: 'one-way',
  },
  'santana-funchal': {
    name: 'Santana - Funchal',
    price4: 60,
    price8: 75,
    tripType: 'one-way',
  },
};

const ADVENTURES: Record<string, {
  name: string;
  price4: number;
  price8: number;
}> = {
  'cabo-girao-southern-viewpoints': {
    name: 'Cabo Girão & Southern Viewpoints',
    price4: 120,
    price8: 150,
  },
  'wicker-toboggans-tropical-garden': {
    name: 'Wicker Toboggans & Tropical Garden',
    price4: 80,
    price8: 100,
  },
  'east-pico-areiro-santana': {
    name: 'East, Pico do Arieiro & Santana',
    price4: 180,
    price8: 200,
  },
  'wild-north-fanal-seixal-porto-moniz': {
    name: 'Wild North, Fanal, Seixal & Porto Moniz',
    price4: 180,
    price8: 200,
  },
};

const MOUNTAIN_TRANSFERS: Record<string, {
  name: string;
  pricePerPassenger: number;
}> = {
  'pr6-25-fontes': {
    name: 'PR6 - 25 Fontes',
    pricePerPassenger: 30,
  },
  'pr8-sao-lourenco': {
    name: 'PR8 - São Lourenço',
    pricePerPassenger: 25,
  },
};

const TOUR_ALIASES: Record<string, string> = {
  'sunrise-pico-do-areeiro': 'sunrise-pico-areiro',
  'sunset-pico-do-areeiro': 'sunset-pico-areiro',
  'pr9-levada-caldeirao-verde': 'pr9-caldeirao-verde',
  'transfer-pr1-pico-ruivo': 'pr1-pico-ruivo',
};

const SPECIAL_TOUR_IDS = new Set([
  'sunrise-pico-areiro',
  'sunset-pico-areiro',
  'pr1-pico-ruivo',
  'pr9-caldeirao-verde',
]);

function validateDate(value: unknown, field: string): string {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    throw new HttpError(`Invalid ${field}. Expected YYYY-MM-DD.`);
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new HttpError(`Invalid ${field}.`);
  }

  return value;
}

function validateTime(value: unknown, field: string): string {
  if (
    typeof value !== 'string' ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)
  ) {
    throw new HttpError(`Invalid ${field}. Expected HH:MM.`);
  }

  return value;
}

function validateAllowedUrl(value: unknown, field: string): string {
  if (typeof value !== 'string') {
    throw new HttpError(`Missing ${field}.`);
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new HttpError(`Invalid ${field}.`);
  }

  const allowedOrigins = [
    'https://madeiraridetours.com',
    'https://www.madeiraridetours.com',
    'https://madeiraridetours.pt',
    'https://www.madeiraridetours.pt',
  ];

  const extraOrigins = (Deno.env.get('ALLOWED_ORIGINS') || '')
    .split(',')
    .map((origin: string) => origin.trim())
    .filter(Boolean);

  allowedOrigins.push(...extraOrigins);

  const isLocalhost =
    Deno.env.get('ENVIRONMENT') === 'development' &&
    ['localhost', '127.0.0.1'].includes(url.hostname);

  if (
    !['https:', ...(isLocalhost ? ['http:'] : [])].includes(url.protocol) ||
    (!allowedOrigins.includes(url.origin) && !isLocalhost)
  ) {
    throw new HttpError(`Origin not allowed for ${field}.`);
  }

  return url.toString();
}

function validEmail(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
  );
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ error: 'Method not allowed.' }),
      {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  }

  let supabase: ReturnType<typeof createClient> | null = null;
  let bookingRef: string | null = null;
  let sessionId: string | null = null;

  try {
    const stripeSecret = Deno.env.get('STRIPE_SECRET_KEY');
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!stripeSecret || !supabaseUrl || !serviceKey) {
      throw new HttpError('Missing server configuration.', 500);
    }

    const stripe = new Stripe(stripeSecret, {
      apiVersion: '2024-06-20',
    });

    supabase = createClient(supabaseUrl, serviceKey);

    const body = await req.json();

    const {
      booking_ref,
      service_type,
      service_id,
      booking_date,
      booking_time,
      return_date,
      return_time,
      trip_type,
      passengers,
      location_id,
      route_id,
      pickup_location,
      flight_number,
      notes,
      poncha_stop,
      poncha_location,
      language,
      customer,
      success_url,
      cancel_url,
    } = body;

    // 1. Validate booking information

    if (
      typeof booking_ref !== 'string' ||
      !booking_ref.trim() ||
      booking_ref.length > 100
    ) {
      throw new HttpError('Invalid booking_ref.');
    }

    bookingRef = booking_ref.trim();

    if (
      !Number.isInteger(passengers) ||
      passengers < 1 ||
      passengers > 8
    ) {
      throw new HttpError('Passengers must be between 1 and 8.');
    }

    if (
      typeof service_id !== 'string' ||
      !service_id.trim()
    ) {
      throw new HttpError('Invalid service_id.');
    }

    const bookingDate = validateDate(booking_date, 'booking_date');
    const bookingTime = validateTime(booking_time, 'booking_time');

    if (!['one-way', 'round-trip'].includes(trip_type)) {
      throw new HttpError('Invalid trip_type.');
    }

    if (
      !customer ||
      typeof customer.name !== 'string' ||
      !customer.name.trim() ||
      !validEmail(customer.email) ||
      typeof customer.phone !== 'string' ||
      !customer.phone.trim()
    ) {
      throw new HttpError('Invalid customer information.');
    }

    const successUrl = validateAllowedUrl(success_url, 'success_url');
    const cancelUrl = validateAllowedUrl(cancel_url, 'cancel_url');

    const normalizedServiceId = service_id.trim();
    const isAirport = normalizedServiceId === 'airport-transfer';

    let returnDate: string | null = null;
    let returnTime: string | null = null;

    if (isAirport && trip_type === 'round-trip') {
      returnDate = validateDate(return_date, 'return_date');
      returnTime = validateTime(return_time, 'return_time');

      if (returnDate < bookingDate) {
        throw new HttpError('Return date cannot precede booking date.');
      }
    }

    // 2. Check blocked dates

    const datesToCheck = [
      bookingDate,
      ...(returnDate ? [returnDate] : []),
    ];

    const { data: blockedDates, error: blockedError } = await supabase
      .from('blocked_dates')
      .select('date')
      .in('date', datesToCheck);

    if (blockedError) {
      throw new HttpError('Could not validate booking dates.', 500);
    }

    if (blockedDates?.length) {
      throw new HttpError('Selected date is unavailable.');
    }

    // 3. Prevent duplicate booking references

    const { data: existingBooking, error: existingError } = await supabase
      .from('bookings')
      .select('id,payment_status')
      .eq('booking_ref', bookingRef)
      .limit(1)
      .maybeSingle();

    if (existingError) {
      throw new HttpError('Could not validate booking reference.', 500);
    }

    if (existingBooking) {
      throw new HttpError('This booking reference already exists.');
    }

    // 4. Resolve authoritative price on the server

    let totalEur = 0;
    let officialServiceName = '';

    if (isAirport) {
      // Airport Transfer

      if (
        typeof location_id !== 'string' ||
        !location_id.trim()
      ) {
        throw new HttpError('Missing location_id.');
      }

      const { data: destination, error } = await supabase
        .from('transfer_destinations')
        .select(
          'id,name,active,one_way_price,price_day_1_4,price_day_5_8,price_night_1_4,price_night_5_8',
        )
        .eq('id', location_id)
        .eq('active', true)
        .maybeSingle();

      if (error || !destination) {
        throw new HttpError('Invalid or inactive transfer destination.');
      }

      officialServiceName = destination.name;

      const hour = Number(bookingTime.slice(0, 2));
      const isDay = hour >= 7 && hour <= 21;
      const isSmallGroup = passengers <= 4;

      const specificPrice = isDay
        ? (isSmallGroup
          ? destination.price_day_1_4
          : destination.price_day_5_8)
        : (isSmallGroup
          ? destination.price_night_1_4
          : destination.price_night_5_8);

      const basePrice = Number(
        specificPrice ?? destination.one_way_price,
      );

      if (!Number.isFinite(basePrice) || basePrice <= 0) {
        throw new HttpError('Transfer price is not configured.');
      }

      totalEur = basePrice * (
        trip_type === 'round-trip' ? 2 : 1
      );

    } else if (normalizedServiceId === 'point-to-point-transfer') {
      // Point-to-Point Transfer

      if (
        typeof route_id !== 'string' ||
        !POINT_ROUTES[route_id]
      ) {
        throw new HttpError('Invalid route_id.');
      }

      const route = POINT_ROUTES[route_id];

      if (trip_type !== route.tripType) {
        throw new HttpError('Invalid trip type for selected route.');
      }

      officialServiceName = route.name;
      totalEur = passengers <= 4 ? route.price4 : route.price8;

    } else if (ADVENTURES[normalizedServiceId]) {
      // Madeira Adventures

      const adventure = ADVENTURES[normalizedServiceId];

      officialServiceName = adventure.name;
      totalEur = passengers <= 4
        ? adventure.price4
        : adventure.price8;

    } else {
      // Tours, including the four duplicated IDs

      const canonicalId =
        TOUR_ALIASES[normalizedServiceId] || normalizedServiceId;

      const { data: tour, error } = await supabase
        .from('tours')
        .select('id,title,price,price4,price8,active')
        .eq('id', canonicalId)
        .eq('active', true)
        .maybeSingle();

      if (error) {
        throw new HttpError('Could not retrieve tour price.', 500);
      }

      if (tour) {
        officialServiceName = tour.title;

        const selectedPrice =
          tour.price4 != null && tour.price8 != null
            ? (passengers <= 4 ? tour.price4 : tour.price8)
            : tour.price;

        totalEur = Number(selectedPrice);

        if (
          SPECIAL_TOUR_IDS.has(canonicalId) &&
          (
            Number(tour.price4) !== 90 ||
            Number(tour.price8) !== 120
          )
        ) {
          throw new HttpError(
            'Special tour pricing must be configured as 90/120 EUR.',
          );
        }

      } else if (MOUNTAIN_TRANSFERS[normalizedServiceId]) {
        // Remaining Mountain Transfers

        const mountain = MOUNTAIN_TRANSFERS[normalizedServiceId];

        officialServiceName = mountain.name;
        totalEur = mountain.pricePerPassenger * passengers;

      } else {
        throw new HttpError('Unknown or inactive service_id.');
      }
    }

    if (!Number.isFinite(totalEur) || totalEur <= 0) {
      throw new HttpError('Invalid server-calculated price.', 500);
    }

    const amountInCents = Math.round(totalEur * 100);

    // 5. Insert customer (optional)

    let customerId: string | null = null;

    const { data: customerRow, error: customerError } = await supabase
      .from('customers')
      .insert({
        name: customer.name.trim(),
        email: customer.email.trim().toLowerCase(),
        phone: customer.phone.trim(),
      })
      .select('id')
      .single();

    if (customerError) {
      console.warn('Customer insert warning:', customerError.message);
    } else {
      customerId = customerRow?.id || null;
    }

    // 6. Build booking notes

    const combinedNotes = [
      typeof notes === 'string' ? notes.trim() : '',
      poncha_stop
        ? `Poncha: ${poncha_location || 'local a definir'}`
        : '',
    ]
      .filter(Boolean)
      .join(' | ') || null;

    // 7. Save pending booking BEFORE creating Stripe session

    const { error: insertError } = await supabase
      .from('bookings')
      .insert({
        booking_ref: bookingRef,
        customer_id: customerId,
        customer_name: customer.name.trim(),
        customer_email: customer.email.trim().toLowerCase(),
        customer_phone: customer.phone.trim(),
        service_type: service_type || 'transfer',
        service_id: normalizedServiceId,
        service_name: officialServiceName,
        booking_date: bookingDate,
        booking_time: bookingTime,
        return_date: returnDate,
        return_time: returnTime,
        trip_type,
        passengers,
        pickup_location: pickup_location || '',
        flight_number: flight_number || null,
        total_amount: totalEur,
        payment_method: 'stripe_card',
        payment_status: 'pending',
        status: 'pending',
        notes: combinedNotes,
      });

    if (insertError) {
      throw new HttpError(
        `Failed to save booking: ${insertError.message}`,
        500,
      );
    }

    // 8. Create Stripe Checkout Session

    try {
      const session = await stripe.checkout.sessions.create({
        // Dynamic payment methods enabled in Stripe Dashboard (Card, MB WAY, Apple Pay, Google Pay, etc.)
        mode: 'payment',
        customer_email: customer.email.trim().toLowerCase(),
        line_items: [
          {
            price_data: {
              currency: 'eur',
              product_data: {
                name: officialServiceName,
                description:
                  `${bookingDate} ${bookingTime} · ${passengers} passengers`,
              },
              unit_amount: amountInCents,
            },
            quantity: 1,
          },
        ],
        metadata: {
          booking_ref: bookingRef,
          language: language || 'pt',
        },
        success_url: successUrl,
        cancel_url: cancelUrl,
      });

      sessionId = session.id;

      // 9. Save Stripe session ID

      const { error: updateError } = await supabase
        .from('bookings')
        .update({
          stripe_session_id: session.id,
        })
        .eq('booking_ref', bookingRef)
        .eq('payment_status', 'pending');

      if (updateError) {
        await stripe.checkout.sessions.expire(session.id);

        await supabase
          .from('bookings')
          .update({
            status: 'failed',
            payment_status: 'failed',
          })
          .eq('booking_ref', bookingRef);

        throw new HttpError('Could not save Stripe session.', 500);
      }

      return new Response(
        JSON.stringify({
          url: session.url,
          sessionId: session.id,
          total_amount_eur: totalEur,
        }),
        {
          status: 200,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        },
      );

    } catch (stripeError) {
      await supabase
        .from('bookings')
        .update({
          status: 'failed',
          payment_status: 'failed',
        })
        .eq('booking_ref', bookingRef);

      throw stripeError;
    }

  } catch (err) {
    const message = err instanceof Error
      ? err.message
      : 'Internal server error';

    const status = err instanceof HttpError ? err.status : 500;

    console.error('create-checkout error:', err);

    return new Response(
      JSON.stringify({ error: message }),
      {
        status,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      },
    );
  }
});
