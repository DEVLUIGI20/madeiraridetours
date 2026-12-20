import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MADEIRA_ADVENTURES, AIRPORT_TRANSFER_LOCATIONS } from '../../constants/transfersCatalog';
import { getAirportLocations } from '../../services/catalogService';
import { bookingService } from '../../services/bookingService';
import { useLanguage } from '../../hooks/useLanguage';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import DestinationDropdown from '../../components/common/DestinationDropdown';
import DatePicker from '../../components/common/DatePicker';
import TourCard from '../../components/common/TourCard';
import usePageTitle from '../../hooks/usePageTitle';
import '../../components/common/TourCard.css';
import './Transfers.css';

/**
 * Subcomponente para renderizar a mídia da aventura com slideshow autónomo e isolado
 */
function AdventureCardMedia({ adv, advTitle, isSelected, selectedLabel, advBadge }) {
  const images = Array.isArray(adv.image) ? adv.image : (adv.image ? [adv.image] : []);
  const hasMultipleImages = images.length > 1;
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!hasMultipleImages) return;
    const interval = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % images.length);
    }, 10000);
    return () => clearInterval(interval);
  }, [hasMultipleImages, images.length]);

  return (
    <div className="adventure-media mini">
      {hasMultipleImages ? (
        <div className="tour-card-mockup__slideshow">
          {images.map((src, i) => (
            <img
              key={src}
              src={src}
              alt={`${advTitle} — ${i + 1}`}
              className={`tour-card-mockup__slide${i === activeIdx ? ' tour-card-mockup__slide--active' : ''}`}
              loading={i === 0 ? 'eager' : 'lazy'}
            />
          ))}
          <div className="tour-card-mockup__kb-overlay" />
        </div>
      ) : (
        <ImagePlaceholder
          src={images[0] || null}
          alt={advTitle}
          height="140px"
        />
      )}
      <span className="adventure-badge">{advBadge}</span>
      {isSelected && (
        <span className="selected-tag">{selectedLabel}</span>
      )}
      {hasMultipleImages && (
        <div className="tour-card-mockup__dots">
          {images.map((_, i) => (
            <button
              key={i}
              type="button"
              className={`tour-card-mockup__dot${i === activeIdx ? ' tour-card-mockup__dot--active' : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setActiveIdx(i);
              }}
              aria-label={`Foto ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Transfers() {
  const navigate = useNavigate();
  const { currentLang } = useLanguage();
  const todayDateStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  usePageTitle(
    currentLang === 'pt'
      ? 'Transfers & Aventuras na Ilha da Madeira'
      : currentLang === 'de'
        ? 'Transfers & Abenteuer auf der Insel Madeira'
        : currentLang === 'fr'
          ? 'Transferts & Aventures sur l’île de Madère'
          : currentLang === 'es'
            ? 'Traslados y Aventuras en la Isla de Madeira'
            : 'Transfers & Adventures in Madeira Island',
    currentLang === 'pt'
      ? 'Transfers para levadas, Pico do Areeiro, Fanal e aeroporto FNC. Viatura privada até 8 passageiros.'
      : 'Transfers to levadas, Pico do Areeiro, Fanal and airport FNC. Private vehicle up to 8 passengers.'
  );

  // Selected adventure state - null on initial load so user chooses an adventure
  const [selectedAdventure, setSelectedAdventure] = useState(null);
  const [modalAdventure, setModalAdventure] = useState(null); // For detailed Itinerary modal popup

  // Form states on the left
  const [pickupId, setPickupId] = useState('funchal');
  const [date, setDate] = useState('');
  const [selectedTimeSlot, setSelectedTimeSlot] = useState('');
  const [groupSize, setGroupSize] = useState('4');
  const [ponchaStop, setPonchaStop] = useState(false);
  const [ponchaLocation, setPonchaLocation] = useState('');
  const [locations, setLocations] = useState(AIRPORT_TRANSFER_LOCATIONS);
  const [blockedDates, setBlockedDates] = useState([]);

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
    return () => {
      isMounted = false;
    };
  }, []);

  const pickupLoc = locations.find((l) => l.id === pickupId) || locations[0];

  // Compute price: if an adventure is selected use its price, otherwise use the one‑way price of the chosen pickup location
  const currentPrice = selectedAdventure
    ? (groupSize === '4' ? selectedAdventure.price4 : selectedAdventure.price8)
    : (pickupLoc?.oneWayPrice || 30);

  const handleSelectAdventure = (adv) => {
    if (selectedAdventure?.id === adv.id) {
      setSelectedAdventure(null);
      setSelectedTimeSlot('');
      return;
    }

    setSelectedAdventure(adv);
    setSelectedTimeSlot(adv.timeSlots[0].time);

    const formBox = document.getElementById('transfer-booking-form');
    if (formBox && window.innerWidth < 860) {
      formBox.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleClearSelection = () => {
    setSelectedAdventure(null);
    setSelectedTimeSlot('');
  };

  const handleBook = (e) => {
    e.preventDefault();
    if (!selectedAdventure) return;

    if (date && blockedDates.includes(date)) {
      alert(currentLang === 'pt'
        ? `Lamentamos, mas a data ${date} encontra-se esgotada/bloqueada para reservas. Por favor escolha outra data.`
        : `Sorry, date ${date} is unavailable/blocked. Please select another date.`);
      return;
    }

    const queryParams = new URLSearchParams({
      service: selectedAdventure.id,
      adventureTitle: selectedAdventure.title,
      pickup: pickupLoc.name,
      date: date || new Date().toISOString().split('T')[0],
      time: selectedTimeSlot || selectedAdventure.timeSlots[0].time,
      pax: groupSize === '4' ? '4' : '8',
      price: currentPrice.toString(),
      duration: selectedAdventure.duration,
      ...(ponchaStop && { ponchaStop: 'true', ponchaLocation: ponchaLocation.trim() }),
    });

    navigate(`/booking?${queryParams.toString()}`);
  };

  return (
    <div className="transfers-mockup-page">
      {/* ── Sub-Hero Banner ── */}
      <section className="transfers-hero">
        <div className="transfers-hero-bg">
          <ImagePlaceholder
            src="/images/transfers-adventures-hero.jpg"
            alt="Madeira Natural Pools & Adventures"
            height="100%"
          />
          <div className="transfers-hero-overlay" />
        </div>
        <div className="transfers-hero-content container-constrained">
          <h1 className="transfers-hero-title">
            {currentLang === 'pt' ? 'Transfers na Madeira' : currentLang === 'de' ? 'Transfers auf Madeira' : currentLang === 'fr' ? 'Transferts à Madère' : currentLang === 'es' ? 'Traslados en Madeira' : 'Transfers in Madeira'}
          </h1>
          <p className="transfers-hero-subtitle">
            {currentLang === 'pt'
              ? 'Transfers privados porta a porta com motorista profissional por toda a Madeira.'
              : currentLang === 'de'
                ? 'Private Inselausflüge, Touren zu Aussichtspunkten & Tür-zu-Tür-Hoteltransfers.'
                : currentLang === 'fr'
                  ? 'Excursions privées sur l’île, visites de belvédères et transferts porte-à-porte.'
                  : currentLang === 'es'
                    ? 'Excursiones privadas por la isla, miradores panorámicos y traslados puerta a puerta.'
                    : 'Private island excursions, scenic viewpoint tours & door-to-door hotel transfers.'}
          </p>
        </div>
      </section>

      {/* ── Main Section: Point-to-Point & Mountain Transfers Grid ── */}
      <section className="transfers-main-section container-constrained">
        <div className="adventures-showcase-container" style={{ width: '100%' }}>
          <div className="adventures-section-header">
            <p className="adventures-subtitle">
              {currentLang === 'pt'
                ? 'Transfers privados diretos com motorista profissional. Escolha o seu trajeto abaixo.'
                : 'Private direct transfers with a professional driver. Choose your route below.'}
            </p>
          </div>

          <div
            className="adventures-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: '24px',
            }}
          >
            {[
              {
                id: 'hotel-pico-arieiro-achada-teixeira-hotel',
                titlePt: 'Hotel → Pico do Areeiro (buscar Achada do Teixeira) → Hotel',
                title: 'Hotel → Pico do Areeiro (pickup Achada do Teixeira) → Hotel',
                from: 'Hotel',
                dropoff: 'Pico do Areeiro / Achada do Teixeira',
                price4: 130,
                price8: 150,
                tripType: 'round-trip',
                image: '/images/hero-banner.webp',
              },
              {
                id: 'hotel-pico-arieiro',
                titlePt: 'Hotel → Pico do Areeiro',
                title: 'Hotel → Pico do Areeiro',
                from: 'Hotel',
                dropoff: 'Pico do Areeiro',
                price4: 45,
                price8: 55,
                tripType: 'one-way',
                image: '/images/hero-banner.webp',
              },
              {
                id: 'calheta-funchal-calheta',
                titlePt: 'Calheta → Funchal → Calheta (Ida e Volta)',
                title: 'Calheta → Funchal → Calheta (Round Trip)',
                from: 'Calheta',
                dropoff: 'Funchal',
                price4: 90,
                price8: 110,
                tripType: 'round-trip',
                image: '/images/hero-banner.webp',
              },
              {
                id: 'hotel-ponta-sao-lourenco',
                titlePt: 'Hotel → Ponta de São Lourenço',
                title: 'Hotel → Ponta de São Lourenço',
                from: 'Hotel',
                dropoff: 'Ponta de São Lourenço',
                price4: 50,
                price8: 60,
                tripType: 'one-way',
                image: '/images/hero-banner.webp',
              },
              {
                id: 'pico-arieiro-funchal',
                titlePt: 'Pico do Areeiro → Funchal',
                title: 'Pico do Areeiro → Funchal',
                from: 'Pico do Areeiro',
                dropoff: 'Funchal',
                price4: 45,
                price8: 55,
                tripType: 'one-way',
                image: '/images/hero-banner.webp',
              },
              {
                id: 'santana-funchal',
                titlePt: 'Santana → Funchal',
                title: 'Santana → Funchal',
                from: 'Santana',
                dropoff: 'Funchal',
                price4: 60,
                price8: 75,
                tripType: 'one-way',
                image: '/images/hero-banner.webp',
              },
            ].map((item) => {
              const title = currentLang === 'pt' ? item.titlePt : item.title;
              const passengersLabel = currentLang === 'pt' ? 'Passageiros' : 'Passengers';
              const bookLabel = currentLang === 'pt' ? 'Reservar' : 'Book';

              const handleBookTransfer = () => {
                const params = new URLSearchParams({
                  service: 'point-to-point-transfer',
                  from: item.from,
                  dropoff: item.dropoff,
                  tripType: item.tripType,
                  pax: '2',
                  price: String(item.price4),
                });
                navigate(`/booking?${params.toString()}`);
              };

              const bookingParams = new URLSearchParams({
                service: 'point-to-point-transfer',
                from: item.from,
                dropoff: item.dropoff,
                tripType: item.tripType,
                pax: '2',
                price: String(item.price4),
                price4: String(item.price4),
                price8: String(item.price8),
              });

              return (
                <TourCard
                  key={item.id}
                  tour={{
                    id: item.id,
                    title: item.title,
                    titlePt: item.titlePt,
                    category: '',
                    subtitle: 'Private direct transfer with a professional driver.',
                    subtitlePt: 'Transfer privado direto com motorista profissional.',
                    duration: item.tripType === 'round-trip' ? 'Ida e Volta' : 'Só Ida',
                    price: item.price4,
                    price4: item.price4,
                    price8: item.price8,
                    image: '/images/transfer-chauffeur.jpg',
                    bookingUrl: `/booking?${bookingParams.toString()}`,
                    highlights: [
                      `1–4 Passengers: ${item.price4}€`,
                      `5–8 Passengers: ${item.price8}€`,
                      'Direct pickup at your location',
                    ],
                    highlightsPt: [
                      `1–4 Passageiros: ${item.price4}€`,
                      `5–8 Passageiros: ${item.price8}€`,
                      'Recolha direta no local indicado',
                    ],
                  }}
                />
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Full Itinerary Modal Dialog ── */}
      {modalAdventure && (() => {
        const langSuffix = currentLang.charAt(0).toUpperCase() + currentLang.slice(1);
        const mBadge = (currentLang !== 'en' && modalAdventure[`badge${langSuffix}`]) ? modalAdventure[`badge${langSuffix}`] : (modalAdventure.badgePt && currentLang === 'pt' ? modalAdventure.badgePt : modalAdventure.badge);
        const mTitle = (currentLang !== 'en' && modalAdventure[`title${langSuffix}`]) ? modalAdventure[`title${langSuffix}`] : (modalAdventure.titlePt && currentLang === 'pt' ? modalAdventure.titlePt : modalAdventure.title);
        const mOverview = (currentLang !== 'en' && modalAdventure[`overview${langSuffix}`]) ? modalAdventure[`overview${langSuffix}`] : (modalAdventure.overviewPt && currentLang === 'pt' ? modalAdventure.overviewPt : modalAdventure.overview);
        const mPickup = (currentLang !== 'en' && modalAdventure[`pickupTime${langSuffix}`]) ? modalAdventure[`pickupTime${langSuffix}`] : (modalAdventure.pickupTimePt && currentLang === 'pt' ? modalAdventure.pickupTimePt : modalAdventure.pickupTime);
        const mDropoff = (currentLang !== 'en' && modalAdventure[`dropoffTime${langSuffix}`]) ? modalAdventure[`dropoffTime${langSuffix}`] : (modalAdventure.dropoffTimePt && currentLang === 'pt' ? modalAdventure.dropoffTimePt : modalAdventure.dropoffTime);
        const mIncludes = (currentLang !== 'en' && modalAdventure[`includes${langSuffix}`]) ? modalAdventure[`includes${langSuffix}`] : (modalAdventure.includesPt && currentLang === 'pt' ? modalAdventure.includesPt : modalAdventure.includes);

        const scheduleLabel = { pt: 'Horário:', de: 'Abfahrt:', fr: 'Horaire :', es: 'Horario:', en: 'Schedule:' }[currentLang] || 'Schedule:';
        const returnLabel = { pt: 'Regresso:', de: 'Rückkehr:', fr: 'Retour :', es: 'Regreso:', en: 'Return:' }[currentLang] || 'Return:';
        const timelineTitle = { pt: 'Paragens & Itinerário Detalhado', de: 'Detaillierter Reiseverlauf & Stopps', fr: 'Arrêts & Itinéraire Détaillé', es: 'Paradas e Itinerario Detallado', en: 'Detailed Stops & Itinerary' }[currentLang] || 'Detailed Stops & Itinerary';
        const includesTitle = { pt: 'O que está incluído:', de: 'Was enthalten ist:', fr: 'Ce qui est inclus :', es: 'Qué está incluido:', en: "What's Included:" }[currentLang] || "What's Included:";
        const passengersLabel = { pt: 'Passageiros', de: 'Passagiere', fr: 'Passagers', es: 'Pasajeros', en: 'Passengers' }[currentLang] || 'Passengers';
        const selectCta = { pt: 'Selecionar Aventura →', de: 'Abenteuer Auswählen →', fr: 'Sélectionner cette Excursion →', es: 'Seleccionar Aventura →', en: 'Select Adventure →' }[currentLang] || 'Select Adventure →';

        return (
          <div className="itinerary-modal-backdrop" onClick={() => setModalAdventure(null)}>
            <div className="itinerary-modal-card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <span className="modal-badge">{mBadge}</span>
                  <h3 className="modal-title">{mTitle}</h3>
                  <p className="modal-schedule">
                    🕒 {scheduleLabel} <strong>{mPickup}</strong> · {returnLabel} <strong>{mDropoff}</strong>
                  </p>
                </div>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setModalAdventure(null)}
                  aria-label="Close"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>

              <div className="modal-body">
                <p className="modal-overview">{mOverview}</p>

                <h4 className="timeline-title">{timelineTitle}</h4>
                <div className="modal-timeline">
                  {modalAdventure.itinerary.map((item, idx) => {
                    const stepTitle = (currentLang !== 'en' && item[`title${langSuffix}`]) ? item[`title${langSuffix}`] : (item.titlePt && currentLang === 'pt' ? item.titlePt : item.title);
                    const stepDesc = (currentLang !== 'en' && item[`desc${langSuffix}`]) ? item[`desc${langSuffix}`] : (item.descPt && currentLang === 'pt' ? item.descPt : item.desc);
                    return (
                      <div key={idx} className="timeline-step-row">
                        <div className="timeline-step-num">{item.step}</div>
                        <div className="timeline-step-content">
                          <strong className="step-title">{stepTitle}</strong>
                          <p className="step-desc">{stepDesc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="modal-includes-box">
                  <span className="includes-title">{includesTitle}</span>
                  <div className="includes-tags">
                    {(mIncludes || []).map((inc, i) => (
                      <span key={i} className="include-pill">✓ {inc}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <div className="modal-price-col"></div>
                <button
                  type="button"
                  className="modal-select-cta"
                  onClick={() => {
                    handleSelectAdventure(modalAdventure);
                    setModalAdventure(null);
                  }}
                >
                  {selectCta}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
