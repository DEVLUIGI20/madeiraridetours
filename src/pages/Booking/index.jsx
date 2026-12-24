import { useState, useMemo, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';
import { TOURS_DATA } from '../../constants/toursCatalog';
import { MOUNTAIN_TRANSFERS_CATALOG, AIRPORT_TRANSFER_LOCATIONS, MADEIRA_ADVENTURES } from '../../constants/transfersCatalog';
import { getAirportLocations, getTours } from '../../services/catalogService';
import { bookingService } from '../../services/bookingService';
import PassengerPicker from '../../components/common/PassengerPicker';
import DatePicker from '../../components/common/DatePicker';
import TimePicker from '../../components/common/TimePicker';
import { PAYMENT_METHOD, SERVICE_TYPE } from '../../constants/booking';
import { paymentService } from '../../services/paymentService';
import { ROUTES } from '../../constants/index';
import { sanitizeText, isValidEmail, isValidPhone } from '../../utils/security';
import { useLanguage } from '../../hooks/useLanguage';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import './Booking.css';

const CHECKOUT_I18N = {
  pt: {
    heroTitle: 'Finalizar Reserva',
    heroSubtitle: 'Conclua a sua reserva com total segurança',
    summaryHeading: 'Resumo da Reserva',
    at: 'às',
    return: 'Regresso',
    passengers: 'Passageiros',
    itineraryHeading: 'Itinerário & Detalhes da Rota',
    pickupLocation: 'Local de Recolha',
    pickupDefault: 'Onde desejar (Hotel / Alojamento)',
    dropoffDestination: 'Destino / Chegada',
    estDuration: 'Duração estimada:',
    roundTripIncluded: (date) => `Ida e Volta Incluída (Regresso em ${date || 'data selecionada'})`,
    total: 'Total',
    yourDetails: 'Os Seus Dados',
    fullName: 'Nome Completo',
    namePlaceholder: 'João Silva',
    email: 'Endereço de Email',
    emailPlaceholder: 'joao@email.com',
    phone: 'Número de Telefone / WhatsApp',
    phonePlaceholder: '+351 912 345 678',
    hotelAirport: 'Hotel / Morada de Destino',
    hotelStandard: 'Hotel / Morada de Recolha',
    hotelPlaceholder: 'Ex: Hotel Savoy Palace, Funchal',
    flightNumber: 'Número de Voo (Opcional, para monitorização de chegada)',
    flightPlaceholder: 'Ex: TP1685 ou FR382',
    paymentMethod: 'Método de Pagamento',
    card: 'Cartão de Crédito ou Débito',
    paypal: 'PayPal',
    processing: 'A processar...',
    payNow: (amount) => `Pagar Agora (€${amount}) →`,
    airportPrefix: 'Transfer de Aeroporto —',
    tourDate: 'Data do Tour / Atividade',
    tourTime: 'Hora de Recolha / Início',
  },
  en: {
    heroTitle: 'Checkout',
    heroSubtitle: 'Complete your booking securely',
    summaryHeading: 'Booking Summary',
    at: 'at',
    return: 'Return',
    passengers: 'Passengers',
    itineraryHeading: 'Transfer & Route Itinerary',
    pickupLocation: 'Pick-up Location',
    pickupDefault: 'Anywhere in Madeira (Hotel / Address)',
    dropoffDestination: 'Drop-off Destination',
    estDuration: 'Est. duration:',
    roundTripIncluded: (date) => `Round Trip Included (Return on ${date || 'selected date'})`,
    total: 'Total',
    yourDetails: 'Your Details',
    fullName: 'Full Name',
    namePlaceholder: 'John Smith',
    email: 'Email Address',
    emailPlaceholder: 'john@email.com',
    phone: 'Phone Number / WhatsApp',
    phonePlaceholder: '+44 7123 456789',
    hotelAirport: 'Hotel / Destination Address',
    hotelStandard: 'Hotel / Pick-up Address',
    hotelPlaceholder: 'e.g. Hotel Savoy Palace, Funchal',
    flightNumber: 'Flight Number (Optional for airport arrival tracking)',
    flightPlaceholder: 'e.g. TP1685 or FR382',
    paymentMethod: 'Payment Method',
    card: 'Credit or Debit Card',
    paypal: 'PayPal',
    processing: 'Processing...',
    payNow: (amount) => `Pay Now (€${amount}) →`,
    airportPrefix: 'Airport Transfer —',
    tourDate: 'Tour / Activity Date',
    tourTime: 'Pick-up / Start Time',
  },
  de: {
    heroTitle: 'Buchung Abschließen',
    heroSubtitle: 'Schließen Sie Ihre Buchung sicher ab',
    summaryHeading: 'Buchungsübersicht',
    at: 'um',
    return: 'Rückfahrt',
    passengers: 'Passagiere',
    itineraryHeading: 'Reiseverlauf & Routendetails',
    pickupLocation: 'Abholort',
    pickupDefault: 'Überall auf Madeira (Hotel / Adresse)',
    dropoffDestination: 'Zielort',
    estDuration: 'Geschätzte Dauer:',
    roundTripIncluded: (date) => `Hin- und Rückfahrt inklusive (Rückfahrt am ${date || 'ausgewählten Datum'})`,
    total: 'Gesamt',
    yourDetails: 'Ihre Daten',
    fullName: 'Vollständiger Name',
    namePlaceholder: 'Max Mustermann',
    email: 'E-Mail-Adresse',
    emailPlaceholder: 'max@beispiel.de',
    phone: 'Telefonnummer / WhatsApp',
    phonePlaceholder: '+49 170 1234567',
    hotelAirport: 'Hotel / Zieladresse',
    hotelStandard: 'Hotel / Abholadresse',
    hotelPlaceholder: 'z.B. Hotel Savoy Palace, Funchal',
    flightNumber: 'Flugnummer (Optional zur Flugüberwachung)',
    flightPlaceholder: 'z.B. LH4300 oder TP1685',
    paymentMethod: 'Zahlungsmethode',
    card: 'Kredit- oder Debitkarte',
    paypal: 'PayPal',
    processing: 'Wird verarbeitet...',
    payNow: (amount) => `Jetzt Bezahlen (€${amount}) →`,
    airportPrefix: 'Flughafentransfer —',
    tourDate: 'Tour- / Aktivitätsdatum',
    tourTime: 'Abhol- / Startzeit',
  },
  fr: {
    heroTitle: 'Finaliser la Réservation',
    heroSubtitle: 'Complétez votre réservation en toute sécurité',
    summaryHeading: 'Récapitulatif de la Réservation',
    at: 'à',
    return: 'Retour',
    passengers: 'Passagers',
    itineraryHeading: 'Itinéraire & Détails du Trajet',
    pickupLocation: 'Lieu de Prise en Charge',
    pickupDefault: 'Partout à Madère (Hôtel / Adresse)',
    dropoffDestination: 'Destination d\'arrivée',
    estDuration: 'Durée estimée :',
    roundTripIncluded: (date) => `Aller-retour inclus (Retour le ${date || 'date sélectionnée'})`,
    total: 'Total',
    yourDetails: 'Vos Coordonnées',
    fullName: 'Nom Complet',
    namePlaceholder: 'Jean Dupont',
    email: 'Adresse E-mail',
    emailPlaceholder: 'jean@email.com',
    phone: 'Numéro de Téléphone / WhatsApp',
    phonePlaceholder: '+33 6 12 34 56 78',
    hotelAirport: 'Hôtel / Adresse de Destination',
    hotelStandard: 'Hôtel / Adresse de Prise en Charge',
    hotelPlaceholder: 'Ex: Hôtel Savoy Palace, Funchal',
    flightNumber: 'Numéro de Vol (Optionnel pour le suivi)',
    flightPlaceholder: 'Ex: TP1685 ou AF1234',
    paymentMethod: 'Mode de Paiement',
    card: 'Carte Bancaire',
    paypal: 'PayPal',
    processing: 'Traitement en cours...',
    payNow: (amount) => `Payer Maintenant (€${amount}) →`,
    airportPrefix: 'Transfert Aéroport —',
    tourDate: 'Date du Tour / Activité',
    tourTime: 'Heure de Prise en Charge / Début',
  },
  es: {
    heroTitle: 'Finalizar Reserva',
    heroSubtitle: 'Complete su reserva con total seguridad',
    summaryHeading: 'Resumen de la Reserva',
    at: 'a las',
    return: 'Regreso',
    passengers: 'Pasajeros',
    itineraryHeading: 'Itinerario y Detalles de la Ruta',
    pickupLocation: 'Lugar de Recogida',
    pickupDefault: 'Donde desee (Hotel / Alojamiento)',
    dropoffDestination: 'Destino de Llegada',
    estDuration: 'Duración estimada:',
    roundTripIncluded: (date) => `Ida y Vuelta Incluida (Regreso el ${date || 'fecha seleccionada'})`,
    total: 'Total',
    yourDetails: 'Sus Datos',
    fullName: 'Nombre Completo',
    namePlaceholder: 'Juan Pérez',
    email: 'Correo Electrónico',
    emailPlaceholder: 'juan@email.com',
    phone: 'Número de Teléfono / WhatsApp',
    phonePlaceholder: '+34 612 345 678',
    hotelAirport: 'Hotel / Dirección de Destino',
    hotelStandard: 'Hotel / Dirección de Recogida',
    hotelPlaceholder: 'Ej: Hotel Savoy Palace, Funchal',
    flightNumber: 'Número de Vuelo (Opcional para seguimiento)',
    flightPlaceholder: 'Ej: TP1685 o IB3100',
    paymentMethod: 'Método de Pago',
    card: 'Tarjeta de Crédito o Débito',
    paypal: 'PayPal',
    processing: 'Procesando...',
    payNow: (amount) => `Pagar Ahora (€${amount}) →`,
    airportPrefix: 'Traslado de Aeropuerto —',
    tourDate: 'Fecha del Tour / Actividad',
    tourTime: 'Hora de Recogida / Inicio',
  },
};

export default function Booking() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentLang } = useLanguage();
  const bT = CHECKOUT_I18N[currentLang] || CHECKOUT_I18N.en;

  // URL query params
  const serviceParam = searchParams.get('service') || '';
  const dateParam = searchParams.get('date') || '';
  const timeParam = searchParams.get('time') || '';
  const returnDateParam = searchParams.get('returnDate') || '';
  const returnTimeParam = searchParams.get('returnTime') || '';
  const tripTypeParam = searchParams.get('tripType') || 'one-way';
  const paxParam = searchParams.get('pax') || '2';
  const fromParam = searchParams.get('from') || '';
  const dropoffParam = searchParams.get('dropoff') || '';
  const locationIdParam = searchParams.get('locationId') || '';
  const routeIdParam = searchParams.get('routeId') || '';
  const pickupParam = searchParams.get('pickup') || '';
  const priceParam = searchParams.get('price') || '';
  const ponchaStopParam = searchParams.get('ponchaStop') === 'true';
  const ponchaLocationParam = searchParams.get('ponchaLocation') || '';

  const { booking, markPendingPayment } = useBooking();
  const [locations, setLocations] = useState(AIRPORT_TRANSFER_LOCATIONS);
  const [toursList, setToursList] = useState(TOURS_DATA);
  const [blockedDates, setBlockedDates] = useState([]);

  useEffect(() => {
    let isMounted = true;
    getAirportLocations().then((liveLocations) => {
      if (isMounted && liveLocations && liveLocations.length > 0) {
        setLocations(liveLocations);
      }
    });
    getTours().then((liveTours) => {
      if (isMounted && liveTours && liveTours.length > 0) {
        setToursList(liveTours);
      }
    });
    bookingService.getBlockedDates().then((res) => {
      if (isMounted && res && res.success && res.data) {
        setBlockedDates(res.data);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Helper to resolve localized title for tour or adventure
  const resolveTitle = (item) => {
    if (!item) return '';
    if (currentLang === 'pt') return item.titlePt || item.title;
    if (currentLang === 'de') return item.titleDe || item.titleEn || item.title;
    if (currentLang === 'fr') return item.titleFr || item.titleEn || item.title;
    if (currentLang === 'es') return item.titleEs || item.titleEn || item.title;
    return item.titleEn || item.title;
  };

  // Helper: extrai sempre a 1ª imagem (suporta string ou array)
  const resolveImage = (img) => Array.isArray(img) ? (img[0] || null) : (img || null);

  // Find service & itinerary information
  const currentService = useMemo(() => {
    // 0. Madeira Adventures lookup
    const adv = MADEIRA_ADVENTURES.find((a) => a.id === serviceParam);
    if (adv) {
      const fixedPrice = priceParam ? Number(priceParam) : (paxParam === '8' ? adv.price8 : adv.price4);
      const title = resolveTitle(adv);
      return {
        id: adv.id,
        title,
        type: SERVICE_TYPE.TOUR,
        isAirportTransfer: false,
        origin: pickupParam || fromParam || bT.pickupDefault,
        destination: title,
        duration: adv.duration,
        highlights: adv.highlights,
        totalCalculatedPrice: fixedPrice,
        image: resolveImage(adv.image),
      };
    }

    // 1. Airport Transfer lookup
    if (serviceParam === 'point-to-point-transfer' && !fromParam.includes('Airport')) {
      const p4 = Number(searchParams.get('price4') || priceParam || 45);
      const p8 = Number(searchParams.get('price8') || priceParam || 55);
      return {
        id: 'point-to-point-transfer',
        routeId: routeIdParam || null,
        title: `${fromParam} → ${dropoffParam}`,
        type: SERVICE_TYPE.TRANSFER,
        isAirportTransfer: false,
        isPointToPoint: true,
        origin: fromParam,
        destination: dropoffParam,
        isRoundTrip: tripTypeParam === 'round-trip',
        price4: p4,
        price8: p8,
        totalCalculatedPrice: Number(paxParam) <= 4 ? p4 : p8,
        image: '/images/transfer-chauffeur.jpg',
      };
    }

    if (serviceParam === 'airport-transfer' || fromParam.includes('Airport') || dropoffParam) {
      const lookupName = dropoffParam.includes('Airport') ? fromParam : dropoffParam;
      const loc = locations.find(
        (l) => (locationIdParam && l.id === locationIdParam) || l.name === lookupName || l.id === lookupName
      ) || locations[0]; // Default Funchal

      const origin = fromParam || (currentLang === 'pt' ? 'Aeroporto da Madeira (FNC)' : 'Madeira Airport (FNC)');
      const destination = dropoffParam || loc.name;
      const titleLocation = dropoffParam.includes('Airport') ? origin : destination;
      const isRoundTrip = tripTypeParam === 'round-trip';
      const fixedPrice = priceParam ? Number(priceParam) : (isRoundTrip ? loc.roundTripPrice : loc.oneWayPrice);

      return {
        id: 'airport-transfer',
        locationId: loc?.id || null,
        title: `${bT.airportPrefix} ${titleLocation}`,
        type: SERVICE_TYPE.TRANSFER,
        isAirportTransfer: true,
        origin,
        destination,
        isRoundTrip,
        locationObj: loc,
        duration: loc.duration,
        zone: loc.zone,
        totalCalculatedPrice: fixedPrice,
        image: '/images/airport-transfer-thumbnail.jpg',
      };
    }

    // 2. Mountain Transfer lookup
    const mt = MOUNTAIN_TRANSFERS_CATALOG.find((m) => m.id === serviceParam);
    if (mt) {
      const title = resolveTitle(mt);
      return {
        id: mt.id,
        title,
        type: SERVICE_TYPE.TRANSFER,
        isAirportTransfer: false,
        origin: pickupParam || fromParam || bT.pickupDefault,
        destination: title,
        duration: mt.duration,
        highlights: mt.highlights,
        totalCalculatedPrice: mt.price * (Number(paxParam) || 2),
        image: null,
      };
    }

    // 3. Tour lookup (checked against live database list and static catalog)
    const tour = toursList.find((t) => t.id === serviceParam) || TOURS_DATA.find((t) => t.id === serviceParam);
    if (tour) {
      const paxNum = Number(paxParam) || 1;
      let calculatedPrice = tour.price;

      if (tour.price4 && tour.price8) {
        calculatedPrice = paxNum > 4 ? tour.price8 : tour.price4;
      } else if (priceParam) {
        calculatedPrice = Number(priceParam);
      } else if (tour.price) {
        calculatedPrice = tour.price;
      }

      const title = resolveTitle(tour);
      return {
        id: tour.id,
        title,
        type: SERVICE_TYPE.TOUR,
        isAirportTransfer: false,
        origin: pickupParam || bT.pickupDefault,
        destination: title,
        duration: tour.duration,
        highlights: tour.highlights,
        itinerary: tour.itinerary || [],
        totalCalculatedPrice: calculatedPrice,
        image: resolveImage(tour.image),
      };
    }

    // Fallback default
    const defaultTour = toursList[0] || TOURS_DATA[0];
    const defaultTitle = resolveTitle(defaultTour);
    return {
      id: defaultTour.id,
      title: defaultTitle,
      type: SERVICE_TYPE.TOUR,
      isAirportTransfer: false,
      origin: bT.pickupDefault,
      destination: defaultTitle,
      duration: defaultTour.duration,
      highlights: defaultTour.highlights,
      itinerary: defaultTour.itinerary || [],
      totalCalculatedPrice: defaultTour.price || 90,
      image: resolveImage(defaultTour.image),
    };
  }, [serviceParam, fromParam, dropoffParam, locationIdParam, routeIdParam, tripTypeParam, priceParam, paxParam, pickupParam, locations, toursList, currentLang, bT]);

  // Form State
  const initialPickup = pickupParam || '';
  const [fullName, setFullName] = useState(booking.customer?.name || '');
  const [email, setEmail] = useState(booking.customer?.email || '');
  const [phone, setPhone] = useState(booking.customer?.phone || '');
  const [pickupAddress, setPickupAddress] = useState(initialPickup);
  const [pickupZoneParam] = useState(pickupParam || '');
  const [flightNumber, setFlightNumber] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
    booking.paymentMethod || PAYMENT_METHOD.STRIPE_CARD
  );
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Dynamic values
  const [passengers, setPassengers] = useState(Number(paxParam) || booking.passengers || 2);
  const [selectedDate, setSelectedDate] = useState(dateParam || booking.date || getDefaultDate());
  const [selectedTime, setSelectedTime] = useState(timeParam || booking.timeSlot || '10:00');
  const [returnDate, setReturnDate] = useState(returnDateParam || getDefaultDate());
  const [returnTime, setReturnTime] = useState(returnTimeParam || '17:00');
  const todayDateStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Format Dates nicely
  const formattedDepartureDate = useMemo(() => {
    if (!selectedDate) return '';
    try {
      const localeMap = { pt: 'pt-PT', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES' };
      const d = new Date(selectedDate + 'T00:00:00');
      return d.toLocaleDateString(localeMap[currentLang] || 'en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return selectedDate;
    }
  }, [selectedDate, currentLang]);

  const formattedReturnDate = useMemo(() => {
    if (!returnDateParam) return '';
    try {
      const localeMap = { pt: 'pt-PT', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES' };
      const d = new Date(returnDateParam + 'T00:00:00');
      return d.toLocaleDateString(localeMap[currentLang] || 'en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return returnDateParam;
    }
  }, [returnDateParam, currentLang]);

  // Price Calculation
  const totalPrice = useMemo(() => {
    const adv = MADEIRA_ADVENTURES.find((a) => a.id === serviceParam);
    if (adv) {
      if (priceParam) return Number(priceParam);
      return passengers <= 4 ? adv.price4 : adv.price8;
    }

    const tour = toursList.find((t) => t.id === serviceParam) || TOURS_DATA.find((t) => t.id === serviceParam);
    if (tour) {
      if (tour.price4 && tour.price8) {
        return passengers <= 4 ? tour.price4 : tour.price8;
      }
      if (priceParam) return Number(priceParam);
      return tour.price;
    }

    if (currentService.isAirportTransfer && currentService.locationObj) {
      const loc = currentService.locationObj;
      const pickupHour = Number.parseInt((selectedTime || '10:00').split(':')[0], 10);
      const isDaytime = !Number.isNaN(pickupHour) && pickupHour >= 7 && pickupHour <= 21;
      const isSmallGroup = Number(passengers) <= 4;

      const base = isDaytime
        ? (isSmallGroup ? (loc.priceDay1_4 ?? loc.oneWayPrice) : (loc.priceDay5_8 ?? loc.oneWayPrice))
        : (isSmallGroup ? (loc.priceNight1_4 ?? loc.oneWayPrice) : (loc.priceNight5_8 ?? loc.oneWayPrice));

      return currentService.isRoundTrip ? base * 2 : base;
    }

    if (currentService.isPointToPoint) {
      return Number(passengers) <= 4 ? currentService.price4 : currentService.price8;
    }

    if (currentService.type === SERVICE_TYPE.TRANSFER && !currentService.isAirportTransfer) {
      const basePerPerson = currentService.totalCalculatedPrice / (Number(paxParam) || 2);
      return Math.round(basePerPerson * passengers);
    }

    return currentService.totalCalculatedPrice;
  }, [currentService, passengers, selectedTime, serviceParam, priceParam, paxParam, toursList]);

  function getDefaultDate() {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  }

  function validate() {
    const errs = {};
    if (!selectedDate) {
      errs.selectedDate = currentLang === 'pt' ? 'Por favor selecione a data pretendida.' : 'Please select a date.';
    } else if (blockedDates.includes(selectedDate)) {
      errs.selectedDate = currentLang === 'pt' 
        ? `A data ${selectedDate} encontra-se indisponível/esgotada.` 
        : `Date ${selectedDate} is unavailable.`;
    }
    if (!sanitizeText(fullName)) {
      errs.fullName = currentLang === 'pt' ? 'Por favor indique o seu nome completo.' : 'Please enter your full name.';
    }
    if (!isValidEmail(email)) {
      errs.email = currentLang === 'pt' ? 'Por favor indique um email válido.' : 'Please enter a valid email address.';
    }
    if (!isValidPhone(phone)) {
      errs.phone = currentLang === 'pt' ? 'Por favor indique um contacto telefónico válido.' : 'Please enter a valid phone number.';
    }
    if (!acceptedTerms) {
      errs.acceptedTerms = currentLang === 'pt'
        ? 'Deve tomar conhecimento e aceitar os Termos e Condições para concluir a reserva.'
        : 'You must read and accept the Terms and Conditions to complete your booking.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleCheckout(e) {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors({});

    try {
      markPendingPayment();

      const customerData = {
        name: sanitizeText(fullName),
        email: email.trim().toLowerCase(),
        phone: sanitizeText(phone),
      };

      let finalPickup = pickupAddress.trim();
      if (!finalPickup) {
        finalPickup = pickupZoneParam.trim() || currentService.origin;
      } else if (pickupZoneParam.trim() && !finalPickup.toLowerCase().includes(pickupZoneParam.toLowerCase())) {
        finalPickup = `${finalPickup}, ${pickupZoneParam.trim()}`;
      }

      const bookingPayload = {
        ref: booking.ref || `MRT-${Date.now()}`,
        service_type: currentService.type,
        service_id: currentService.id,
        service_title: currentService.title,
        location_id: currentService.isAirportTransfer ? (currentService.locationId || null) : null,
        route_id: currentService.isPointToPoint ? (currentService.routeId || null) : null,
        date: selectedDate,
        return_date: currentService.isRoundTrip ? (returnDate || null) : null,
        return_time: currentService.isRoundTrip ? (returnTime || null) : null,
        trip_type: tripTypeParam,
        time_slot: selectedTime,
        passengers,
        pickup_location: finalPickup,
        flight_number: currentService.isAirportTransfer ? (flightNumber || null) : null,
        total_amount_eur: Number(totalPrice),
        payment_method: selectedPaymentMethod,
        language: currentLang || 'en',
        poncha_stop: ponchaStopParam,
        poncha_location: ponchaStopParam ? ponchaLocationParam : null,
        notes: customerNotes ? sanitizeText(customerNotes) : null,
      };

      if (selectedPaymentMethod === PAYMENT_METHOD.PAYPAL) {
        alert(currentLang === 'pt' ? 'Integração PayPal iniciada...' : 'PayPal integration is initialized...');
        navigate(ROUTES.BOOKING_SUCCESS + '?ref=' + bookingPayload.ref + '&pm=paypal');
        return;
      }

      // Default: Stripe card checkout
      await paymentService.startCheckout({
        booking: bookingPayload,
        customer: customerData,
      });
    } catch (err) {
      setErrors({ submit: err.message || (currentLang === 'pt' ? 'Falha ao iniciar pagamento. Tente novamente.' : 'Payment initiation failed. Please try again.') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="checkout-page">
      {/* ── Sub-Hero Banner matching Mockup ── */}
      <section className="checkout-hero">
        <div className="checkout-hero-bg">
          <img
            src="/images/booking-hero-banner.webp"
            alt="Vista aérea do Funchal, Madeira"
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center' }}
          />
          <div className="checkout-hero-overlay" />
        </div>
        <div className="checkout-hero-content container-constrained">
          <h1 className="checkout-hero-title">{bT.heroTitle}</h1>
          <p className="checkout-hero-subtitle">
            {bT.heroSubtitle}
          </p>
        </div>
      </section>

      {/* ── Main Two-Column Layout ── */}
      <main className="checkout-main container-constrained">
        <div className="checkout-grid">
          {/* Left Column: Booking Summary & Detailed Itinerary */}
          <section className="checkout-summary-card">
            <h2 className="card-heading">{bT.summaryHeading}</h2>

            <div className="summary-item-card">
              <div className="summary-thumb-box">
                <ImagePlaceholder
                  src={currentService.image}
                  alt={currentService.title}
                  width="100%"
                  height="100%"
                />
              </div>

              <div className="summary-item-details">
                <h3 className="summary-item-title">{currentService.title}</h3>
                <div className="summary-meta-line">
                  <span className="summary-icon">📅</span>
                  <span className="summary-text">{formattedDepartureDate} {bT.at} {selectedTime}</span>
                </div>
                {formattedReturnDate && (
                  <div className="summary-meta-line">
                    <span className="summary-icon">🔄</span>
                    <span className="summary-text">{bT.return}: {formattedReturnDate} {returnTimeParam ? `${bT.at} ${returnTimeParam}` : ''}</span>
                  </div>
                )}
                <div className="checkout-pax-wrapper">
                  <span className="checkout-pax-field-lbl">
                    {bT.passengers}
                  </span>
                  <PassengerPicker
                    value={passengers}
                    onChange={(n) => setPassengers(n)}
                    language={currentLang}
                    min={1}
                    max={8}
                  />
                </div>
              </div>
            </div>

            {/* ── Detailed Itinerary Box ── */}
            <div className="checkout-itinerary-box">
              <h4 className="itinerary-heading">{bT.itineraryHeading}</h4>
              
              <div className="itinerary-timeline">
                <div className="itinerary-point start">
                  <div className="point-dot" />
                  <div className="point-info">
                    <span className="point-label">
                      {bT.pickupLocation}
                    </span>
                    <strong className="point-val">
                      {pickupAddress.trim() ? pickupAddress : currentService.origin}
                    </strong>
                  </div>
                </div>

                <div className="itinerary-line">
                  <span className="route-duration">{bT.estDuration} ~{currentService.duration || '25 min'}</span>
                </div>

                <div className="itinerary-point end">
                  <div className="point-dot dropoff" />
                  <div className="point-info">
                    <span className="point-label">{bT.dropoffDestination}</span>
                    <strong className="point-val">{currentService.destination}</strong>
                  </div>
                </div>

                {currentService.isRoundTrip && (
                  <div className="itinerary-roundtrip-badge">
                    <span className="rt-icon">⇄</span>
                    <span>{bT.roundTripIncluded(formattedReturnDate)}</span>
                  </div>
                )}

                {Array.isArray(currentService.itinerary) && currentService.itinerary.length > 0 && (
                  <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {currentService.itinerary.map((step, idx) => {
                        const stepTitle =
                          currentLang === 'pt' ? (step.titlePt || step.title) :
                          currentLang === 'de' ? (step.titleDe || step.titleEn || step.title) :
                          currentLang === 'fr' ? (step.titleFr || step.titleEn || step.title) :
                          currentLang === 'es' ? (step.titleEs || step.titleEn || step.title) :
                          (step.titleEn || step.title);
                        const stepDesc =
                          currentLang === 'pt' ? (step.descPt || step.desc) :
                          currentLang === 'de' ? (step.descDe || step.descEn || step.desc) :
                          currentLang === 'fr' ? (step.descFr || step.descEn || step.desc) :
                          currentLang === 'es' ? (step.descEs || step.descEn || step.desc) :
                          (step.descEn || step.desc);
                        return (
                          <li key={idx} style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.4 }}>
                            <strong style={{ color: '#0f172a' }}>
                              {step.time ? `${step.time} — ` : `${idx + 1}. `}{stepTitle}
                            </strong>
                            {stepDesc && <div style={{ color: '#64748b', marginTop: '2px' }}>{stepDesc}</div>}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="summary-total-row">
              <span className="total-label">{bT.total}</span>
              <strong className="total-amount">€{totalPrice}</strong>
            </div>
          </section>

          {/* Right Column: Your Details & Payment */}
          <section className="checkout-form-card">
            <h2 className="card-heading">{bT.yourDetails}</h2>

            <form onSubmit={handleCheckout} className="checkout-form">
              {/* Date & Time Selection (Styled exactly as in Home page) */}
              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">
                    {bT.tourDate || 'Data da Viagem'} <span className="req">*</span>
                  </label>
                  <DatePicker
                    value={selectedDate}
                    onChange={(newVal) => setSelectedDate(newVal)}
                    blockedDates={blockedDates}
                    minDate={todayDateStr}
                    language={currentLang}
                    placeholder="dd/mm/aaaa"
                  />
                  {errors.selectedDate && <p className="field-error">{errors.selectedDate}</p>}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    {bT.tourTime || 'Hora de Recolha'} <span className="req">*</span>
                  </label>
                  <TimePicker
                    value={selectedTime}
                    onChange={(newTime) => setSelectedTime(newTime)}
                    required
                    language={currentLang}
                  />
                </div>
              </div>

              {currentService.isRoundTrip && (
                <div className="form-row-2col">
                  <div className="form-group">
                    <label className="form-label">
                      {currentLang === 'pt' ? 'Data de Regresso' : 'Return Date'} <span className="req">*</span>
                    </label>
                    <DatePicker
                      value={returnDate}
                      onChange={(newVal) => setReturnDate(newVal)}
                      blockedDates={blockedDates}
                      minDate={selectedDate || todayDateStr}
                      language={currentLang}
                      placeholder="dd/mm/aaaa"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      {currentLang === 'pt' ? 'Hora de Regresso' : 'Return Time'} <span className="req">*</span>
                    </label>
                    <TimePicker
                      value={returnTime}
                      onChange={(newTime) => setReturnTime(newTime)}
                      required
                      language={currentLang}
                    />
                  </div>
                </div>
              )}

              {/* Full Name */}
              <div className="form-group">
                <label htmlFor="fullName" className="form-label">
                  {bT.fullName} <span className="req">*</span>
                </label>
                <input
                  id="fullName"
                  type="text"
                  required
                  placeholder={bT.namePlaceholder}
                  className={`form-input ${errors.fullName ? 'input-error' : ''}`}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
                {errors.fullName && <p className="field-error">{errors.fullName}</p>}
              </div>

              {/* Email Address */}
              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  {bT.email} <span className="req">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  placeholder={bT.emailPlaceholder}
                  className={`form-input ${errors.email ? 'input-error' : ''}`}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                {errors.email && <p className="field-error">{errors.email}</p>}
              </div>

              {/* Phone Number */}
              <div className="form-group">
                <label htmlFor="phone" className="form-label">
                  {bT.phone} <span className="req">*</span>
                </label>
                <input
                  id="phone"
                  type="tel"
                  required
                  placeholder={bT.phonePlaceholder}
                  className={`form-input ${errors.phone ? 'input-error' : ''}`}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
                {errors.phone && <p className="field-error">{errors.phone}</p>}
              </div>

              {/* Optional Hotel / Specific Address or Flight Number */}
              <div className="form-group">
                <label htmlFor="pickupAddress" className="form-label">
                  {currentService.isAirportTransfer 
                    ? bT.hotelAirport 
                    : bT.hotelStandard}
                </label>
                <input
                  id="pickupAddress"
                  type="text"
                  placeholder={bT.hotelPlaceholder}
                  className="form-input"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                />
              </div>

              {/* Flight Number: ONLY shown for Airport Transfers */}
              {currentService.isAirportTransfer && (
                <div className="form-group">
                  <label htmlFor="flightNumber" className="form-label">
                    {bT.flightNumber}
                  </label>
                  <input
                    id="flightNumber"
                    type="text"
                    placeholder={bT.flightPlaceholder}
                    className="form-input"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                  />
                </div>
              )}

              {/* Additional Notes */}
              <div className="form-group">
                <label htmlFor="customerNotes" className="form-label">
                  {currentLang === 'pt' ? 'Notas Adicionais (opcional)' :
                   currentLang === 'de' ? 'Zusätzliche Hinweise (optional)' :
                   currentLang === 'fr' ? 'Notes supplémentaires (optionnel)' :
                   currentLang === 'es' ? 'Notas adicionales (opcional)' :
                   'Additional Notes (optional)'}
                </label>
                <textarea
                  id="customerNotes"
                  className="form-input"
                  rows={3}
                  placeholder={
                    currentLang === 'pt' ? 'Requisitos especiais, horário preferido, paragem para Poncha, etc.' :
                    currentLang === 'de' ? 'Besondere Wünsche, bevorzugte Zeit, Poncha-Pause, usw.' :
                    currentLang === 'fr' ? 'Exigences spéciales, heure préférée, arrêt Poncha, etc.' :
                    currentLang === 'es' ? 'Requisitos especiales, horario preferido, parada Poncha, etc.' :
                    'Special requirements, preferred time, Poncha stop location, etc.'
                  }
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  maxLength={500}
                  style={{ resize: 'vertical', minHeight: '72px' }}
                />
              </div>

              {/* Payment Method Selector */}
              <div className="payment-method-section">
                <h3 className="section-subheading">{bT.paymentMethod}</h3>

                <div className="payment-options">
                  {/* Credit or Debit Card */}
                  <label
                    className={`payment-option ${selectedPaymentMethod === PAYMENT_METHOD.STRIPE_CARD ? 'active' : ''}`}
                  >
                    <div className="option-radio-group">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={PAYMENT_METHOD.STRIPE_CARD}
                        checked={selectedPaymentMethod === PAYMENT_METHOD.STRIPE_CARD}
                        onChange={() => setSelectedPaymentMethod(PAYMENT_METHOD.STRIPE_CARD)}
                        className="payment-radio"
                      />
                      <span className="payment-label-text">{bT.card}</span>
                    </div>

                    <div className="card-brands">
                      <span className="brand-badge mbway-badge" title="MB WAY / Card">MB</span>
                      <span className="brand-badge visa-badge" title="Visa">VISA</span>
                      <span className="brand-badge mc-badge" title="MasterCard">MC</span>
                    </div>
                  </label>

                  {/* PayPal */}
                  <label
                    className={`payment-option ${selectedPaymentMethod === PAYMENT_METHOD.PAYPAL ? 'active' : ''}`}
                  >
                    <div className="option-radio-group">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={PAYMENT_METHOD.PAYPAL}
                        checked={selectedPaymentMethod === PAYMENT_METHOD.PAYPAL}
                        onChange={() => setSelectedPaymentMethod(PAYMENT_METHOD.PAYPAL)}
                        className="payment-radio"
                      />
                      <span className="payment-label-text">{bT.paypal}</span>
                    </div>

                    <span className="paypal-logo-text">PayPal</span>
                  </label>
                </div>
              </div>

              {/* Mandatory Terms & Conditions Acceptance (not pre-selected) */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', cursor: 'pointer', fontSize: '0.88rem', color: '#334155', lineHeight: 1.45 }}>
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (errors.acceptedTerms) {
                        setErrors((prev) => ({ ...prev, acceptedTerms: undefined }));
                      }
                    }}
                    style={{ marginTop: '3px', width: '16px', height: '16px', flexShrink: 0, accentColor: 'var(--color-primary)' }}
                  />
                  <span>
                    {currentLang === 'pt' ? (
                      <>
                        Declaro que tomei conhecimento e aceito os{' '}
                        <Link to="/terms" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'underline' }}>
                          Termos e Condições
                        </Link>{' '}
                        e a{' '}
                        <Link to="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'underline' }}>
                          Política de Privacidade
                        </Link>.
                      </>
                    ) : (
                      <>
                        I confirm that I have read and accept the{' '}
                        <Link to="/terms" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'underline' }}>
                          Terms &amp; Conditions
                        </Link>{' '}
                        and{' '}
                        <Link to="/privacy" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-primary)', fontWeight: 600, textDecoration: 'underline' }}>
                          Privacy Policy
                        </Link>.
                      </>
                    )}
                  </span>
                </label>
                {errors.acceptedTerms && (
                  <p style={{ color: '#dc2626', fontSize: '0.82rem', fontWeight: 600, marginTop: '6px' }}>
                    {errors.acceptedTerms}
                  </p>
                )}
              </div>

              {errors.submit && (
                <div className="checkout-alert error">
                  {errors.submit}
                </div>
              )}

              {/* Submit / Pay Now Button */}
              <button
                type="submit"
                disabled={loading}
                className="checkout-pay-btn"
              >
                {loading ? bT.processing : bT.payNow(totalPrice)}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
