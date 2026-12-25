import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { TOURS_DATA } from '../../constants/toursCatalog';
import { makeWhatsAppUrl } from '../../constants';
import { AIRPORT_TRANSFER_LOCATIONS } from '../../constants/transfersCatalog';
import { getAirportLocations, getTours, getTourRatingsMap } from '../../services/catalogService';
import { bookingService } from '../../services/bookingService';
import { useLanguage } from '../../hooks/useLanguage';
import TourCard from '../../components/common/TourCard';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import DestinationDropdown from '../../components/common/DestinationDropdown';
import DatePicker from '../../components/common/DatePicker';
import TimePicker from '../../components/common/TimePicker';
import PassengerPicker from '../../components/common/PassengerPicker';
import usePageTitle from '../../hooks/usePageTitle';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const { t, currentLang } = useLanguage();
  const todayDateStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  usePageTitle(
    'Transfers Aeroporto & Passeios Privados na Madeira',
    'Transfers privados do Aeroporto da Madeira (FNC) e passeios personalizados por toda a ilha com preços fixos garantidos, motoristas locais e reserva online.'
  );

  // Transfers routing: Origin is fixed to Airport (FNC)
  const [fromLoc, setFromLoc] = useState('airport');
  const [destLoc, setDestLoc] = useState('funchal');
  const [tripType, setTripType] = useState('one-way');
  const [date, setDate] = useState('');
  const [pickupTime, setPickupTime] = useState('10:00'); // Time of pickup requested
  const [returnDate, setReturnDate] = useState('');
  const [returnTime, setReturnTime] = useState('14:00');
  const [passengers, setPassengers] = useState(1);
  const [locations, setLocations] = useState(AIRPORT_TRANSFER_LOCATIONS);
  const [blockedDates, setBlockedDates] = useState([]);
  const [allTours, setAllTours] = useState(TOURS_DATA);
  const [ratingsMap, setRatingsMap] = useState({});

  useEffect(() => {
    let isMounted = true;
    getAirportLocations().then((liveLocations) => {
      if (isMounted && liveLocations && liveLocations.length > 0) {
        setLocations(liveLocations);
      }
    });
    bookingService.getBlockedDates().then((res) => {
      if (isMounted && res.success && res.data) {
        setBlockedDates(res.data);
      }
    });
    getTours().then((liveTours) => {
      if (isMounted && liveTours && liveTours.length > 0) {
        setAllTours(liveTours);
      }
    });
    getTourRatingsMap().then((map) => {
      if (isMounted && map) {
        setRatingsMap(map);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Display always exactly 4 top featured tours (static, consistent and non-rotating)
  const featuredTours = useMemo(() => {
    const list = allTours.length > 0 ? allTours : TOURS_DATA;
    const featuredOnly = list.filter((t) => t.featured);
    if (featuredOnly.length >= 4) {
      return featuredOnly.slice(0, 4);
    }
    // If fewer than 4 are marked featured, fill up to 4 from the main catalog without duplicates
    const combined = [...featuredOnly];
    for (const tour of list) {
      if (combined.length >= 4) break;
      if (!combined.some((t) => t.id === tour.id)) {
        combined.push(tour);
      }
    }
    return combined.slice(0, 4);
  }, [allTours]);

  // Dynamic pricing calculation directly synced with Supabase live locations
  const activeLocationId = fromLoc === 'airport' ? destLoc : fromLoc;
  const selectedLocation = locations.find((l) => l.id === activeLocationId) || locations[0];
  const pickupHour = Number.parseInt((pickupTime || '10:00').split(':')[0], 10);
  const isDaytime = !Number.isNaN(pickupHour) && pickupHour >= 7 && pickupHour <= 21;
  const isSmallGroup = Number(passengers) <= 4;

  const baseOneWayPrice = selectedLocation
    ? isDaytime
      ? (isSmallGroup ? (selectedLocation.priceDay1_4 ?? selectedLocation.oneWayPrice) : (selectedLocation.priceDay5_8 ?? selectedLocation.oneWayPrice))
      : (isSmallGroup ? (selectedLocation.priceNight1_4 ?? selectedLocation.oneWayPrice) : (selectedLocation.priceNight5_8 ?? selectedLocation.oneWayPrice))
    : 28;

  const estimatedPrice = tripType === 'round-trip' ? baseOneWayPrice * 2 : baseOneWayPrice;
  const estimatedDuration = selectedLocation?.duration || '~25 min';

  const getLabel = (id) => {
    if (id === 'airport') return 'Madeira Airport (FNC)';
    const found = locations.find((l) => l.id === id);
    return found ? found.name : id;
  };

  const handleBook = (e) => {
    e.preventDefault();

    if (date && blockedDates.includes(date)) {
      alert(currentLang === 'pt'
        ? `Lamentamos, mas a data ${date} encontra-se esgotada/indisponível. Por favor selecione outra data.`
        : `Sorry, date ${date} is fully booked / unavailable. Please choose another date.`);
      return;
    }
    if (tripType === 'round-trip' && returnDate && blockedDates.includes(returnDate)) {
      alert(currentLang === 'pt'
        ? `A data de regresso ${returnDate} encontra-se indisponível. Por favor selecione outra data.`
        : `Return date ${returnDate} is unavailable. Please select another date.`);
      return;
    }

    const originLabel = getLabel(fromLoc);
    const destLabel = getLabel(destLoc);

    const queryParams = new URLSearchParams({
      service: fromLoc === 'airport' || destLoc === 'airport' ? 'airport-transfer' : 'point-to-point-transfer',
      locationId: activeLocationId,
      from: originLabel,
      dropoff: destLabel,
      tripType,
      date: date || new Date().toISOString().split('T')[0],
      time: pickupTime,
      pax: passengers.toString(),
      price: estimatedPrice.toString(),
      duration: estimatedDuration,
    });

    if (tripType === 'round-trip' && returnDate) {
      queryParams.append('returnDate', returnDate);
      queryParams.append('returnTime', returnTime);
    }

    navigate(`/booking?${queryParams.toString()}`);
  };

  return (
    <div className="home-mockup">
      {/* ── 1. Hero Section with Background Canvas & Floating Booking Bar ── */}
      <section className="home-hero">
        <div className="home-hero__bg">
          <ImagePlaceholder
            src="/images/hero-banner.webp"
            alt="Madeira Panoramic Banner"
            className="home-hero__img"
            height="100%"
          />
          <div className="home-hero__overlay" />
        </div>

        <div className="home-hero__content container-constrained">
          <span className="home-hero__tag">{currentLang === 'pt' ? 'EXPLORAR A MADEIRA' : 'EXPLORE MADEIRA'}</span>
          <h1 className="home-hero__title">
            {currentLang === 'pt' ? (
              <>Passeios Inesquecíveis<br />& Transfers</>
            ) : currentLang === 'de' ? (
              <>Unvergessliche Touren<br />& Transfers</>
            ) : currentLang === 'fr' ? (
              <>Circuits Inoubliables<br />& Transferts</>
            ) : currentLang === 'es' ? (
              <>Tours Inolvidables<br />& Traslados</>
            ) : (
              <>Unforgettable Tours<br />& Transfers</>
            )}
          </h1>
          <p className="home-hero__subtitle">
            {currentLang === 'pt'
              ? 'Transfers privados e pontuais do aeroporto e por toda a Madeira com preços fixos garantidos.'
              : currentLang === 'de'
              ? 'Zuverlässige private Flughafen- und Inseltransfers mit festen Festpreisen im Voraus.'
              : currentLang === 'fr'
              ? 'Transferts privés fiables depuis l’aéroport et sur toute l’île avec des tarifs fixes.'
              : currentLang === 'es'
              ? 'Traslados privados confiables desde el aeropuerto y por toda la isla con precios fijos.'
              : 'Reliable private airport & island-wide transfers between any zones with upfront fixed prices.'}
          </p>

          {/* Trip Type Selector (One-way / Round-trip) */}
          <div className="home-trip-type-toggle">
            <button
              type="button"
              className={`trip-type-btn ${tripType === 'one-way' ? 'active' : ''}`}
              onClick={() => setTripType('one-way')}
            >
              {currentLang === 'pt' ? 'Ida' : currentLang === 'de' ? 'Einfache Fahrt' : currentLang === 'fr' ? 'Aller simple' : currentLang === 'es' ? 'Solo ida' : 'One Way'}
            </button>
            {fromLoc === 'airport' && (
              <button
                type="button"
                className={`trip-type-btn ${tripType === 'round-trip' ? 'active' : ''}`}
                onClick={() => setTripType('round-trip')}
              >
                {currentLang === 'pt' ? 'Ida e Volta' : currentLang === 'de' ? 'Hin- und Rückfahrt' : currentLang === 'fr' ? 'Aller-retour' : currentLang === 'es' ? 'Ida y vuelta' : 'Round Trip'}
              </button>
            )}
          </div>

          {/* Floating Booking Bar */}
          <form onSubmit={handleBook} className={`home-search-bar ${tripType === 'round-trip' ? 'home-search-bar--roundtrip' : ''}`}>
            {/* FROM - Airport or any Destination */}
            <div className="search-field search-field--custom-dropdown">
              <DestinationDropdown
                selectedId={fromLoc}
                tripType={tripType}
                pickupTime={pickupTime}
                passengers={passengers}
                onChange={(newFrom) => {
                  setFromLoc(newFrom);
                  if (newFrom !== 'airport') {
                    setDestLoc('airport');
                    setTripType('one-way');
                  } else if (destLoc === 'airport') {
                    setDestLoc('funchal');
                  }
                }}
                label={currentLang === 'pt' ? 'Partida' : currentLang === 'de' ? 'Abfahrt' : currentLang === 'fr' ? 'Départ' : currentLang === 'es' ? 'Origen' : 'From'}
                allowAirport={true}
                showPrice={fromLoc !== 'airport'}
                showDuration={fromLoc !== 'airport'}
              />
            </div>

            {/* DESTINATION - Rich Dropdown or Fixed Airport */}
            {fromLoc === 'airport' ? (
              <div className="search-field search-field--custom-dropdown">
                <DestinationDropdown
                  selectedId={destLoc}
                  tripType={tripType}
                  pickupTime={pickupTime}
                  passengers={passengers}
                  onChange={(newId) => setDestLoc(newId)}
                  label={currentLang === 'pt' ? 'Destino' : currentLang === 'de' ? 'Zielort' : currentLang === 'fr' ? 'Destination' : currentLang === 'es' ? 'Destino' : 'Destination'}
                  allowAirport={false}
                  disabledId="airport"
                  showPrice={true}
                  showDuration={true}
                />
              </div>
            ) : (
              <div className="search-field search-field--fixed-airport">
                <span className="search-field__label">
                  {currentLang === 'pt' ? 'Destino (Aeroporto)' : currentLang === 'de' ? 'Zielort (Flughafen)' : currentLang === 'fr' ? 'Destination (Aéroport)' : currentLang === 'es' ? 'Destino (Aeropuerto)' : 'To (Airport)'}
                </span>
                <div className="search-field__fixed-val">
                  <span className="fixed-val__icon">✈️</span>
                  <div className="fixed-val__text">
                    <strong>Madeira Airport (FNC)</strong>
                    <small>{currentLang === 'pt' ? 'Aeroporto Internacional Cristiano Ronaldo' : 'Cristiano Ronaldo International Airport'}</small>
                  </div>
                </div>
              </div>
            )}

            {/* DATE */}
            <div className="search-field search-field--date search-field--departure-date">
              <span className="search-field__label">
                {tripType === 'round-trip'
                  ? (currentLang === 'pt' ? 'Data de Partida (Ida)' : currentLang === 'de' ? 'Hinfahrt-Datum' : currentLang === 'fr' ? 'Date de départ' : 'Departure Date')
                  : (currentLang === 'pt' ? 'Data da Viagem' : currentLang === 'de' ? 'Datum' : currentLang === 'fr' ? 'Date' : 'Date')}
              </span>
              <DatePicker
                value={date}
                onChange={(newVal) => setDate(newVal)}
                blockedDates={blockedDates}
                minDate={todayDateStr}
                language={currentLang}
                placeholder="dd/mm/aaaa"
              />
            </div>

            {/* TIME OF PICKUP */}
            <div className="search-field search-field--time search-field--departure-time">
              <span className="search-field__label">
                {currentLang === 'pt' ? 'Hora de Recolha' : currentLang === 'de' ? 'Abholzeit' : currentLang === 'fr' ? 'Heure de départ' : 'Pick-up Time'}
              </span>
              <TimePicker
                value={pickupTime}
                onChange={(newTime) => setPickupTime(newTime)}
                required
                language={currentLang}
              />
            </div>

            {/* RETURN DATE & TIME (If Round Trip) */}
            {tripType === 'round-trip' && (
              <>
                <div className="search-field search-field--date search-field--return-date">
                  <span className="search-field__label">
                    {currentLang === 'pt' ? 'Data de Regresso (Volta)' : currentLang === 'de' ? 'Rückfahrt-Datum' : currentLang === 'fr' ? 'Date de retour' : 'Return Date'}
                  </span>
                  <DatePicker
                    value={returnDate}
                    onChange={(newVal) => setReturnDate(newVal)}
                    blockedDates={blockedDates}
                    minDate={date || todayDateStr}
                    language={currentLang}
                    placeholder="dd/mm/aaaa"
                  />
                </div>
                <div className="search-field search-field--time search-field--return-time">
                  <span className="search-field__label">
                    {currentLang === 'pt' ? 'Hora de Regresso' : currentLang === 'de' ? 'Rückfahrt-Uhrzeit' : currentLang === 'fr' ? 'Heure de retour' : 'Return Time'}
                  </span>
                  <TimePicker
                    value={returnTime}
                    onChange={(newTime) => setReturnTime(newTime)}
                    required
                    language={currentLang}
                  />
                </div>
              </>
            )}

            {/* PASSENGERS */}
            <div className="search-field search-field--pax">
              <span className="search-field__label">
                {currentLang === 'pt' ? 'Passageiros' : currentLang === 'de' ? 'Passagiere' : currentLang === 'fr' ? 'Passagers' : 'Passengers'}
              </span>
              <PassengerPicker
                value={passengers}
                onChange={(n) => setPassengers(n)}
                language={currentLang}
                min={1}
                max={8}
              />
            </div>

            {/* BOOK BUTTON WITH LIVE PRICE */}
            <button type="submit" className="home-search-btn home-book-btn">
              <span>{currentLang === 'pt' ? 'Reservar' : currentLang === 'de' ? 'Buchen' : currentLang === 'fr' ? 'Réserver' : currentLang === 'es' ? 'Reservar' : 'Book'} (€{estimatedPrice})</span>
              <span aria-hidden="true">→</span>
            </button>
          </form>

          <div
            style={{
              marginTop: '16px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '14px',
              flexWrap: 'wrap',
              backgroundColor: 'rgba(15, 23, 42, 0.58)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              border: '1px solid rgba(255, 255, 255, 0.18)',
              borderRadius: '24px',
              padding: '10px 16px',
              maxWidth: '100%',
              textAlign: 'center',
              color: '#f8fafc',
              fontSize: '0.9rem',
              fontWeight: 500,
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25)',
            }}
          >
            <span>
              {currentLang === 'pt'
                ? 'Outros Transfers? Peça orçamento pelo WhatsApp'
                : 'Other Transfers? Request a quote via WhatsApp'}
            </span>
            <a
              href={makeWhatsAppUrl(
                currentLang === 'pt'
                  ? 'Olá! Gostaria de pedir um orçamento para outro transfer na Madeira.'
                  : 'Hello! I would like to request a quote for another transfer in Madeira.'
              )}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                background: 'linear-gradient(135deg, #25D366 0%, #16a34a 100%)',
                color: '#ffffff',
                fontWeight: 600,
                fontSize: '0.85rem',
                padding: '8px 16px',
                borderRadius: '9999px',
                textDecoration: 'none',
                boxShadow: '0 4px 12px rgba(37, 211, 102, 0.35)',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12.03 2C6.51 2 2.04 6.47 2.04 12c0 1.77.46 3.49 1.34 5.01L2 22l5.12-1.34A9.96 9.96 0 0 0 12.03 22c5.52 0 9.99-4.47 9.99-10S17.55 2 12.03 2zm5.82 14.12c-.25.7-1.45 1.34-2.01 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5.01-4.37-5.16-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.07.92 2.22.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.79 1.3 1.69 2.1 1.16 1.03 2.14 1.35 2.44 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.67-.15.28.1 1.75.82 2.05.97.3.15.5.22.57.35.08.13.08.73-.17 1.43z" />
              </svg>
              <span>{currentLang === 'pt' ? 'Pedir Orçamento' : 'WhatsApp Quote'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* ── 2. Four Feature Value Props ── */}
      <section className="home-features container-constrained">
        <div className="home-features__grid">
          <div className="feature-item">
            <span className="feature-item__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </span>
            <div>
              <h3 className="feature-item__title">
                {currentLang === 'pt' ? 'Pagamentos Seguros' : currentLang === 'de' ? 'Sichere Zahlungen' : currentLang === 'fr' ? 'Paiements Sécurisés' : 'Secure Payments'}
              </h3>
              <p className="feature-item__desc">
                {currentLang === 'pt' ? 'Processado via Stripe' : currentLang === 'de' ? 'Über Stripe' : currentLang === 'fr' ? 'Propulsé par Stripe' : 'Powered by Stripe'}
              </p>
            </div>
          </div>

          <div className="feature-item">
            <span className="feature-item__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15.05 5A5 5 0 0 1 19 8.95M15.05 1A9 9 0 0 1 23 8.94m-1 7.98v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
            </span>
            <div>
              <h3 className="feature-item__title">
                {currentLang === 'pt' ? 'Apoio 24/7' : currentLang === 'de' ? '24/7 Kundenservice' : currentLang === 'fr' ? 'Support 24/7' : '24/7 Support'}
              </h3>
              <p className="feature-item__desc">
                {currentLang === 'pt' ? 'Sempre disponíveis para ajudar' : currentLang === 'de' ? 'Wir helfen gerne' : currentLang === 'fr' ? 'À votre écoute' : "We're here to help"}
              </p>
            </div>
          </div>

          <div className="feature-item">
            <span className="feature-item__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l3 7h7l-5.5 4.5 2 7L12 17l-6.5 3.5 2-7L2 9h7z" />
              </svg>
            </span>
            <div>
              <h3 className="feature-item__title">
                {currentLang === 'pt' ? 'Experiência Premium' : currentLang === 'de' ? 'Premium Erlebnis' : currentLang === 'fr' ? 'Expérience Premium' : 'Premium Experience'}
              </h3>
              <p className="feature-item__desc">
                {currentLang === 'pt' ? 'Conforto e elegância em cada viagem' : currentLang === 'de' ? 'Komfort und Eleganz auf jeder Reise' : currentLang === 'fr' ? 'Confort et élégance à chaque voyage' : 'Comfort and elegance on every journey'}
              </p>
            </div>
          </div>

          <div className="feature-item">
            <span className="feature-item__icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="1" y="3" width="15" height="13" />
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                <circle cx="5.5" cy="18.5" r="2.5" />
                <circle cx="18.5" cy="18.5" r="2.5" />
              </svg>
            </span>
            <div>
              <h3 className="feature-item__title">
                {currentLang === 'pt' ? 'Transfers Confortáveis' : currentLang === 'de' ? 'Komfortable Transfers' : currentLang === 'fr' ? 'Transferts Confortables' : 'Comfortable Transfers'}
              </h3>
              <p className="feature-item__desc">
                {currentLang === 'pt' ? 'Viagens seguras e com estilo' : currentLang === 'de' ? 'Stilvoll und sicher reisen' : currentLang === 'fr' ? 'Voyagez avec confort et sécurité' : 'Travel in style & safety'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Popular Tours: Our Top Experiences ── */}
      <section className="home-top-experiences container-constrained">
        <div className="section-head">
          <div>
            <span className="section-head__tag">
              {currentLang === 'pt' ? 'PASSEIOS POPULARES' : currentLang === 'de' ? 'BELIEBTE TOUREN' : currentLang === 'fr' ? 'CIRCUITS POPULAIRES' : 'POPULAR TOURS'}
            </span>
            <h2 className="section-head__title">
              {currentLang === 'pt' ? 'As Nossas Melhores Experiências' : currentLang === 'de' ? 'Unsere besten Erlebnisse' : currentLang === 'fr' ? 'Nos Meilleures Expériences' : 'Our Top Experiences'}
            </h2>
          </div>
          <Link to="/tours" className="section-head__all-link">
            {currentLang === 'pt' ? 'Ver Todos os Passeios →' : currentLang === 'de' ? 'Alle Touren ansehen →' : currentLang === 'fr' ? 'Voir Tous les Circuits →' : 'View All Tours →'}
          </Link>
        </div>

        <div className="experiences-grid">
          {featuredTours.map((tour) => (
            <TourCard key={tour.id} tour={tour} reviewStats={ratingsMap[tour.id] || null} />
          ))}
        </div>
      </section>
    </div>
  );
}
