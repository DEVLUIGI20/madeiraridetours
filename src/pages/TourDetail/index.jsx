import { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { TOURS_DATA } from '../../constants/toursCatalog';
import { MADEIRA_ADVENTURES } from '../../constants/transfersCatalog';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import DatePicker from '../../components/common/DatePicker';
import PassengerPicker from '../../components/common/PassengerPicker';
import { useLanguage } from '../../hooks/useLanguage';
import './TourDetail.css';

export default function TourDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentLang } = useLanguage();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'itinerary', 'includes'
  const [date, setDate] = useState('');
  const [passengers, setPassengers] = useState(1);

  const foundTour = TOURS_DATA.find((t) => t.id === id);
  const foundAdventure = !foundTour ? MADEIRA_ADVENTURES.find((a) => a.id === id) : null;
  const tour = foundTour || (foundAdventure ? {
    ...foundAdventure,
    subtitle: foundAdventure.overview,
    price: foundAdventure.price4,
    rating: 5.0,
    reviewsCount: 120,
    itinerary: (foundAdventure.itinerary || []).map((step) => ({
      time: step.time || '',
      title: step.title || step.stop || '',
      desc: step.desc || step.description || '',
    })),
    includes: foundAdventure.includes || [],
  } : TOURS_DATA[0]);
  const tourImages = Array.isArray(tour.image) ? tour.image : (tour.image ? [tour.image] : []);
  const heroImage = tourImages[0] || '/images/hero-banner.webp';
  const hasTieredPricing = Boolean(tour.price4 && tour.price8);
  const estimatedTotal = hasTieredPricing
    ? (passengers <= 4 ? tour.price4 : tour.price8)
    : tour.price * passengers;

  const handleBook = (e) => {
    e.preventDefault();
    navigate(`/booking?service=${tour.id}&date=${date}&pax=${passengers}&price=${estimatedTotal}`);
  };

  return (
    <div className="tour-detail-page">
      {/* ── Sub-Hero with Back Link & Title ── */}
      <section className="tour-detail-hero">
        <div className="tour-detail-hero-bg">
          <img
            src={heroImage}
            alt={tour.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div className="tour-detail-hero-overlay" />
        </div>

        <div className="tour-detail-hero-content container-constrained">
          <Link to="/tours" className="tour-back-link">
            {currentLang === 'pt' ? '← Voltar aos Passeios' : currentLang === 'de' ? '← Zurück zu Touren' : '← Back to Tours'}
          </Link>
          <div className="tour-header-flex">
            <div>
              <h1 className="tour-detail-title">{tour.title}</h1>
              <p className="tour-detail-subtitle">{tour.subtitle}</p>
              <div className="tour-detail-rating">
                <span className="star-icon">★</span>
                <strong>{tour.rating.toFixed(1)}</strong>
                <span>({tour.reviewsCount} {currentLang === 'pt' ? 'avaliações' : 'reviews'})</span>
              </div>
            </div>

            <div className="tour-header-price-badge">
              <strong className="price-val">€{estimatedTotal}</strong>
              <span className="price-unit">
                {hasTieredPricing
                  ? (passengers <= 4
                      ? (currentLang === 'pt' ? '1–4 passageiros' : '1–4 passengers')
                      : (currentLang === 'pt' ? '5–8 passageiros' : '5–8 passengers'))
                  : (currentLang === 'pt' ? 'por pessoa' : 'per person')}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Content Grid: Details Tabs + Floating Booking Box ── */}
      <section className="tour-detail-body container-constrained">
        <div className="tour-detail-layout">
          {/* Left: Tabbed Content & Photo Gallery Placeholders */}
          <div className="tour-detail-left">
            <div className="tour-nav-tabs">
              <button
                type="button"
                className={`tour-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                {currentLang === 'pt' ? 'Visão Geral' : currentLang === 'de' ? 'Übersicht' : currentLang === 'fr' ? 'Aperçu' : 'Overview'}
              </button>
              <button
                type="button"
                className={`tour-tab-btn ${activeTab === 'itinerary' ? 'active' : ''}`}
                onClick={() => setActiveTab('itinerary')}
              >
                {currentLang === 'pt' ? 'Itinerário' : currentLang === 'de' ? 'Reiseplan' : 'Itinerary'}
              </button>
              <button
                type="button"
                className={`tour-tab-btn ${activeTab === 'includes' ? 'active' : ''}`}
                onClick={() => setActiveTab('includes')}
              >
                {currentLang === 'pt' ? 'Incluído' : currentLang === 'de' ? 'Inbegriffen' : 'Includes'}
              </button>
            </div>

            <div className="tour-tab-content">
              {activeTab === 'overview' && (
                <div className="overview-tab-pane">
                  <p className="overview-text">{tour.overview}</p>
                  <h3 className="section-mini-heading">
                    {currentLang === 'pt' ? 'Destaques Principais' : 'Key Highlights'}
                  </h3>
                  <ul className="highlights-list">
                    {tour.highlights.map((h, i) => (
                      <li key={i}>
                        <span className="check-bullet">✓</span> {h}
                      </li>
                    ))}
                  </ul>

                  {/* Photo Gallery */}
                  <h3 className="section-mini-heading">
                    {currentLang === 'pt' ? 'Galeria de Fotografias' : 'Photo Gallery'}
                  </h3>
                  <div className="gallery-slots-grid">
                    {tourImages.length > 0 ? (
                      tourImages.map((imgSrc, idx) => (
                        <div
                          key={idx}
                          style={{
                            borderRadius: '12px',
                            overflow: 'hidden',
                            aspectRatio: '16/10',
                          }}
                        >
                          <img
                            src={imgSrc}
                            alt={`${tour.title} — ${idx + 1}`}
                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                      ))
                    ) : (
                      [1, 2, 3, 4].map((slot) => (
                        <ImagePlaceholder
                          key={slot}
                          alt={`${tour.title} photo slot ${slot}`}
                          aspectRatio="16/10"
                          label={`Photo ${slot}`}
                        />
                      ))
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'itinerary' && (
                <div className="itinerary-tab-pane">
                  <div className="itinerary-timeline">
                    {tour.itinerary.map((step, idx) => (
                      <div key={idx} className="timeline-item">
                        <div className="timeline-time">{step.time}</div>
                        <div className="timeline-card">
                          <h4>{step.title}</h4>
                          <p>{step.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'includes' && (
                <div className="includes-tab-pane">
                  <h3 className="section-mini-heading">
                    {currentLang === 'pt' ? 'O Que Está Incluído' : 'What is Included'}
                  </h3>
                  <ul className="includes-list">
                    {tour.includes.map((inc, i) => (
                      <li key={i}>
                        <span className="check-bullet">✓</span> {inc}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Right: Floating Booking Box */}
          <aside className="tour-detail-right">
            <div className="booking-sidebar-card">
              <h3>{currentLang === 'pt' ? 'Reservar Este Passeio' : 'Book This Tour'}</h3>

              <form onSubmit={handleBook} className="sidebar-form">
                <div className="sidebar-label">
                  <span>{currentLang === 'pt' ? 'Data Pretendida' : 'Select Date'}</span>
                  <DatePicker
                    value={date}
                    onChange={(newVal) => setDate(newVal)}
                    minDate={new Date().toISOString().split('T')[0]}
                    language={currentLang}
                    placeholder="dd/mm/aaaa"
                  />
                </div>

                <div className="sidebar-label">
                  <span>{currentLang === 'pt' ? 'Passageiros' : 'Passengers'}</span>
                  <PassengerPicker
                    value={passengers}
                    onChange={(n) => setPassengers(n)}
                    language={currentLang}
                    min={1}
                    max={8}
                  />
                </div>

                <div className="sidebar-price-breakdown">
                  {hasTieredPricing ? (
                    <>
                      <div className="breakdown-row">
                        <span>1–4 {currentLang === 'pt' ? 'Passageiros' : 'Passengers'}</span>
                        <strong>€{tour.price4}</strong>
                      </div>
                      <div className="breakdown-row">
                        <span>5–8 {currentLang === 'pt' ? 'Passageiros' : 'Passengers'}</span>
                        <strong>€{tour.price8}</strong>
                      </div>
                    </>
                  ) : (
                    <div className="breakdown-row">
                      <span>{currentLang === 'pt' ? 'Preço por pessoa' : 'Price per person'}</span>
                      <strong>€{tour.price}</strong>
                    </div>
                  )}
                  <div className="breakdown-row total">
                    <span>{currentLang === 'pt' ? 'Total Estimado' : 'Estimated Total'}</span>
                    <strong>€{estimatedTotal}</strong>
                  </div>
                </div>

                <button type="submit" className="sidebar-cta-btn">
                  {currentLang === 'pt' ? 'Reservar Online →' : 'Reserve Online →'}
                </button>
              </form>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

