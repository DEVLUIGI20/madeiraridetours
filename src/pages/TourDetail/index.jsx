import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { TOURS_DATA } from '../../constants/toursCatalog';
import { MADEIRA_ADVENTURES } from '../../constants/transfersCatalog';
import { getTours } from '../../services/catalogService';
import { supabase } from '../../lib/supabase';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import DatePicker from '../../components/common/DatePicker';
import PassengerPicker from '../../components/common/PassengerPicker';
import { useLanguage } from '../../hooks/useLanguage';
import './TourDetail.css';

export default function TourDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentLang } = useLanguage();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'itinerary', 'includes', 'reviews'
  const [date, setDate] = useState('');
  const [passengers, setPassengers] = useState(1);
  const [toursList, setToursList] = useState(TOURS_DATA);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHoverRating, setReviewHoverRating] = useState(0);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  useEffect(() => {
    let isMounted = true;
    getTours().then((data) => {
      if (isMounted && Array.isArray(data) && data.length > 0) {
        setToursList(data);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const foundTour = toursList.find((t) => t.id === id) || TOURS_DATA.find((t) => t.id === id);
  const foundAdventure = !foundTour ? MADEIRA_ADVENTURES.find((a) => a.id === id) : null;
  const tour = foundTour || (foundAdventure ? {
    ...foundAdventure,
    title: foundAdventure.titlePt || foundAdventure.title,
    titleEn: foundAdventure.title,
    subtitle: foundAdventure.overviewPt || foundAdventure.overview,
    subtitleEn: foundAdventure.overview,
    subtitleDe: foundAdventure.overviewDe,
    subtitleFr: foundAdventure.overviewFr,
    subtitleEs: foundAdventure.overviewEs,
    overview: foundAdventure.overviewPt || foundAdventure.overview,
    overviewEn: foundAdventure.overview,
    highlights: foundAdventure.highlightsPt || foundAdventure.highlights,
    highlightsEn: foundAdventure.highlights,
    highlightsDe: foundAdventure.highlightsDe,
    highlightsFr: foundAdventure.highlightsFr,
    highlightsEs: foundAdventure.highlightsEs,
    price: foundAdventure.price4,
    rating: 5.0,
    reviewsCount: 120,
    itinerary: (foundAdventure.itinerary || []).map((step) => ({
      time: step.time || '',
      title: step.titlePt || step.title || step.stop || '',
      titlePt: step.titlePt || step.title || '',
      titleEn: step.titleEn || step.title || '',
      titleDe: step.titleDe || step.titleEn || step.title || '',
      titleFr: step.titleFr || step.titleEn || step.title || '',
      titleEs: step.titleEs || step.titleEn || step.title || '',
      desc: step.descPt || step.desc || step.description || '',
      descPt: step.descPt || step.desc || '',
      descEn: step.descEn || step.desc || '',
      descDe: step.descDe || step.descEn || step.desc || '',
      descFr: step.descFr || step.descEn || step.desc || '',
      descEs: step.descEs || step.descEn || step.desc || '',
    })),
    includes: foundAdventure.includesPt || foundAdventure.includes || [],
    includesEn: foundAdventure.includes || [],
    includesDe: foundAdventure.includesDe || foundAdventure.includes || [],
    includesFr: foundAdventure.includesFr || foundAdventure.includes || [],
    includesEs: foundAdventure.includesEs || foundAdventure.includes || [],
  } : TOURS_DATA[0]);

  const pickLang = (ptVal, enVal, deVal, frVal, esVal) => {
    if (currentLang === 'pt') return ptVal || enVal || '';
    if (currentLang === 'de') return deVal || enVal || ptVal || '';
    if (currentLang === 'fr') return frVal || enVal || ptVal || '';
    if (currentLang === 'es') return esVal || enVal || ptVal || '';
    return enVal || ptVal || '';
  };

  const displayTitle = pickLang(tour.title, tour.titleEn, tour.titleDe, tour.titleFr, tour.titleEs);
  const displaySubtitle = pickLang(tour.subtitle, tour.subtitleEn, tour.subtitleDe, tour.subtitleFr, tour.subtitleEs);
  const displayOverview = pickLang(tour.overview, tour.overviewEn, tour.overviewDe, tour.overviewFr, tour.overviewEs);
  const displayHighlights =
    currentLang === 'de' ? (tour.highlightsDe?.length ? tour.highlightsDe : tour.highlightsEn || tour.highlights) :
    currentLang === 'fr' ? (tour.highlightsFr?.length ? tour.highlightsFr : tour.highlightsEn || tour.highlights) :
    currentLang === 'es' ? (tour.highlightsEs?.length ? tour.highlightsEs : tour.highlightsEn || tour.highlights) :
    currentLang === 'en' ? (tour.highlightsEn?.length ? tour.highlightsEn : tour.highlights) :
    (tour.highlights || []);
  const displayIncludes =
    currentLang === 'de' ? (tour.includesDe?.length ? tour.includesDe : tour.includesEn || tour.includes) :
    currentLang === 'fr' ? (tour.includesFr?.length ? tour.includesFr : tour.includesEn || tour.includes) :
    currentLang === 'es' ? (tour.includesEs?.length ? tour.includesEs : tour.includesEn || tour.includes) :
    currentLang === 'en' ? (tour.includesEn?.length ? tour.includesEn : tour.includes) :
    (tour.includes || []);
  const tourImages = Array.isArray(tour.image) ? tour.image : (tour.image ? [tour.image] : []);
  const heroImage = tourImages[0] || '/images/hero-banner.webp';
  const price4Num = tour.price4 != null ? Number(tour.price4) : null;
  const price8Num = tour.price8 != null ? Number(tour.price8) : null;
  const basePriceNum = Number(tour.price ?? price4Num ?? 90);
  const hasTieredPricing = Boolean(price4Num && price8Num);
  const estimatedTotal = hasTieredPricing
    ? (passengers <= 4 ? price4Num : price8Num)
    : basePriceNum * passengers;
  const ratingValue = reviews.length > 0
    ? reviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviews.length
    : (Number.isFinite(Number(tour.rating)) ? Number(tour.rating) : 5.0);
  const reviewsCountValue = reviews.length;
  const safeItinerary = Array.isArray(tour.itinerary) ? tour.itinerary : [];
  const safeHighlights = Array.isArray(displayHighlights) ? displayHighlights : [];
  const safeIncludes = Array.isArray(displayIncludes) ? displayIncludes : [];

  useEffect(() => {
    let isMounted = true;
    const activeTourId = tour?.id;
    if (!supabase || !activeTourId) return undefined;

    setReviewsLoading(true);
    supabase
      .from('tour_reviews')
      .select('id, customer_name, rating, comment, created_at')
      .eq('tour_id', activeTourId)
      .eq('approved', true)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!isMounted) return;
        if (!error && Array.isArray(data)) {
          setReviews(data);
        } else if (error) {
          console.warn('[TourDetail] Error fetching reviews:', error.message);
        }
        setReviewsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tour?.id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewFeedback(null);

    const trimmedName = reviewName.trim();
    const trimmedComment = reviewComment.trim();

    if (trimmedName.length < 2) {
      setReviewFeedback({
        type: 'error',
        text: pickLang(
          'Por favor, indique o seu nome (mínimo 2 caracteres).',
          'Please enter your name (at least 2 characters).',
          'Bitte geben Sie Ihren Namen ein (mind. 2 Zeichen).',
          'Veuillez saisir votre nom (au moins 2 caractères).',
          'Por favor, introduzca su nombre (mínimo 2 caracteres).'
        ),
      });
      return;
    }

    if (trimmedComment.length < 5) {
      setReviewFeedback({
        type: 'error',
        text: pickLang(
          'Por favor, escreva um comentário (mínimo 5 caracteres).',
          'Please write a comment (at least 5 characters).',
          'Bitte schreiben Sie einen Kommentar (mind. 5 Zeichen).',
          'Veuillez écrire un commentaire (au moins 5 caractères).',
          'Por favor, escriba un comentario (mínimo 5 caracteres).'
        ),
      });
      return;
    }

    if (!supabase) {
      setReviewFeedback({
        type: 'error',
        text: pickLang(
          'Serviço de avaliações indisponível neste momento.',
          'Reviews service is currently unavailable.',
          'Bewertungsdienst ist derzeit nicht verfügbar.',
          'Le service d’avis est actuellement indisponible.',
          'El servicio de reseñas no está disponible en este momento.'
        ),
      });
      return;
    }

    setReviewSubmitting(true);
    try {
      const { data, error } = await supabase
        .from('tour_reviews')
        .insert([
          {
            tour_id: tour.id,
            customer_name: trimmedName,
            rating: reviewRating,
            comment: trimmedComment,
          },
        ])
        .select('id, customer_name, rating, comment, created_at')
        .single();

      if (error) throw error;

      if (data) {
        setReviews((prev) => [data, ...prev]);
      }
      setReviewName('');
      setReviewRating(5);
      setReviewComment('');
      setReviewFeedback({
        type: 'success',
        text: pickLang(
          'Obrigado pela sua avaliação!',
          'Thank you for your review!',
          'Vielen Dank für Ihre Bewertung!',
          'Merci pour votre avis !',
          '¡Gracias por su reseña!'
        ),
      });
    } catch (err) {
      console.error('[TourDetail] Review submit error:', err);
      setReviewFeedback({
        type: 'error',
        text: pickLang(
          'Não foi possível enviar a avaliação. Tente novamente.',
          'Could not submit your review. Please try again.',
          'Bewertung konnte nicht gesendet werden. Bitte versuchen Sie es erneut.',
          "Impossible d'envoyer l'avis. Veuillez réessayer.",
          'No se pudo enviar la reseña. Inténtelo de nuevo.'
        ),
      });
    } finally {
      setReviewSubmitting(false);
    }
  };

  const formatReviewDate = (isoDate) => {
    if (!isoDate) return '';
    try {
      const localeMap = { pt: 'pt-PT', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', es: 'es-ES' };
      return new Date(isoDate).toLocaleDateString(localeMap[currentLang] || 'pt-PT', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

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
            alt={displayTitle}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
          <div className="tour-detail-hero-overlay" />
        </div>

        <div className="tour-detail-hero-content container-constrained">
          <Link to="/tours" className="tour-back-link">
            {pickLang('← Voltar aos Passeios', '← Back to Tours', '← Zurück zu Touren', '← Retour aux Circuits', '← Volver a los Tours')}
          </Link>
          <div className="tour-header-flex">
            <div>
              <h1 className="tour-detail-title">{displayTitle}</h1>
              <p className="tour-detail-subtitle">{displaySubtitle}</p>
              <button
                type="button"
                className="tour-detail-rating"
                onClick={() => {
                  setActiveTab('reviews');
                  document.querySelector('.tour-nav-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', font: 'inherit' }}
              >
                <span className="star-icon">★</span>
                {reviewsCountValue > 0 ? (
                  <>
                    <strong>{ratingValue.toFixed(1)}</strong>
                    <span>
                      ({reviewsCountValue}{' '}
                      {reviewsCountValue === 1
                        ? pickLang('avaliação', 'review', 'Bewertung', 'avis', 'reseña')
                        : pickLang('avaliações', 'reviews', 'Bewertungen', 'avis', 'reseñas')}
                      )
                    </span>
                  </>
                ) : (
                  <span style={{ textDecoration: 'underline', textUnderlineOffset: '3px' }}>
                    {pickLang('Seja o primeiro a avaliar', 'Be the first to review', 'Erste Bewertung schreiben', 'Soyez le premier à donner un avis', 'Sé el primero en opinar')}
                  </span>
                )}
              </button>
            </div>

            <div className="tour-header-price-badge">
              <strong className="price-val">€{estimatedTotal}</strong>
              <span className="price-unit">
                {hasTieredPricing
                  ? (passengers <= 4
                      ? pickLang('1–4 passageiros', '1–4 passengers', '1–4 Passagiere', '1–4 passagers', '1–4 pasajeros')
                      : pickLang('5–8 passageiros', '5–8 passengers', '5–8 Passagiere', '5–8 passagers', '5–8 pasajeros'))
                  : pickLang('por pessoa', 'per person', 'pro Person', 'par personne', 'por persona')}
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
                {pickLang('Visão Geral', 'Overview', 'Übersicht', 'Aperçu', 'Resumen')}
              </button>
              <button
                type="button"
                className={`tour-tab-btn ${activeTab === 'itinerary' ? 'active' : ''}`}
                onClick={() => setActiveTab('itinerary')}
              >
                {pickLang('Itinerário', 'Itinerary', 'Reiseplan', 'Itinéraire', 'Itinerario')}
              </button>
              <button
                type="button"
                className={`tour-tab-btn ${activeTab === 'includes' ? 'active' : ''}`}
                onClick={() => setActiveTab('includes')}
              >
                {pickLang('Incluído', 'Includes', 'Inbegriffen', 'Inclus', 'Incluido')}
              </button>
              <button
                type="button"
                className={`tour-tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
                onClick={() => setActiveTab('reviews')}
              >
                {pickLang('Avaliações', 'Reviews', 'Bewertungen', 'Avis', 'Reseñas')}
                {reviewsCountValue > 0 ? ` (${reviewsCountValue})` : ''}
              </button>
            </div>

            <div className="tour-tab-content">
              {activeTab === 'overview' && (
                <div className="overview-tab-pane">
                  <p className="overview-text">{displayOverview}</p>
                  <h3 className="section-mini-heading">
                    {pickLang('Destaques Principais', 'Key Highlights', 'Highlights', 'Points Forts', 'Destacados')}
                  </h3>
                  <ul className="highlights-list">
                    {safeHighlights.map((h, i) => (
                      <li key={i}>
                        <span className="check-bullet">✓</span> {h}
                      </li>
                    ))}
                  </ul>

                  {/* Photo Gallery */}
                  <h3 className="section-mini-heading">
                    {pickLang('Galeria de Fotografias', 'Photo Gallery', 'Fotogalerie', 'Galerie Photos', 'Galería de Fotos')}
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
                    {safeItinerary.map((step, idx) => (
                      <div key={idx} className="timeline-item">
                        <div className="timeline-card">
                          <h4>{pickLang(step.titlePt || step.title, step.titleEn || step.title, step.titleDe, step.titleFr, step.titleEs)}</h4>
                          <p>{pickLang(step.descPt || step.desc, step.descEn || step.desc, step.descDe, step.descFr, step.descEs)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'includes' && (
                <div className="includes-tab-pane">
                  <h3 className="section-mini-heading">
                    {pickLang('O Que Está Incluído', 'What is Included', 'Was ist inbegriffen', 'Ce qui est inclus', 'Qué incluye')}
                  </h3>
                  <ul className="includes-list">
                    {safeIncludes.map((inc, i) => (
                      <li key={i}>
                        <span className="check-bullet">✓</span> {inc}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeTab === 'reviews' && (
                <div className="reviews-tab-pane">
                  {/* Summary + Write Review Form */}
                  <div className="review-form-card">
                    <h3 className="review-form-title">
                      {pickLang('Deixe a sua Avaliação', 'Leave a Review', 'Bewertung abgeben', 'Laisser un avis', 'Deje su reseña')}
                    </h3>

                    <form onSubmit={handleReviewSubmit} className="review-form">
                      <div className="review-field">
                        <span className="review-label">
                          {pickLang('Classificação', 'Rating', 'Bewertung', 'Note', 'Puntuación')}
                        </span>
                        <div className="star-picker" role="radiogroup" aria-label="Rating">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const active = star <= (reviewHoverRating || reviewRating);
                            return (
                              <button
                                key={star}
                                type="button"
                                className={`star-picker-btn ${active ? 'active' : ''}`}
                                onClick={() => setReviewRating(star)}
                                onMouseEnter={() => setReviewHoverRating(star)}
                                onMouseLeave={() => setReviewHoverRating(0)}
                                aria-label={`${star} / 5`}
                                aria-checked={reviewRating === star}
                                role="radio"
                              >
                                ★
                              </button>
                            );
                          })}
                          <span className="star-picker-value">{reviewRating}/5</span>
                        </div>
                      </div>

                      <div className="review-field">
                        <label htmlFor="review-name" className="review-label">
                          {pickLang('O seu nome', 'Your name', 'Ihr Name', 'Votre nom', 'Su nombre')}
                        </label>
                        <input
                          id="review-name"
                          type="text"
                          required
                          maxLength={80}
                          value={reviewName}
                          onChange={(e) => setReviewName(e.target.value)}
                          placeholder={pickLang('Ex: Maria Silva', 'e.g. John Smith', 'z.B. Anna Müller', 'Ex: Sophie Martin', 'Ej: Carlos García')}
                          className="sidebar-input"
                        />
                      </div>

                      <div className="review-field">
                        <label htmlFor="review-comment" className="review-label">
                          {pickLang('A sua experiência', 'Your experience', 'Ihre Erfahrung', 'Votre expérience', 'Su experiencia')}
                        </label>
                        <textarea
                          id="review-comment"
                          rows={3}
                          required
                          maxLength={800}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder={pickLang(
                            'Conte como foi o passeio...',
                            'Share how your tour went...',
                            'Erzählen Sie, wie Ihre Tour war...',
                            'Racontez comment s’est passé le circuit...',
                            'Cuente cómo fue su tour...'
                          )}
                          className="sidebar-input review-textarea"
                        />
                      </div>

                      {reviewFeedback && (
                        <div className={`review-feedback ${reviewFeedback.type}`}>
                          {reviewFeedback.text}
                        </div>
                      )}

                      <button type="submit" disabled={reviewSubmitting} className="sidebar-cta-btn review-submit-btn">
                        {reviewSubmitting
                          ? pickLang('A enviar...', 'Submitting...', 'Wird gesendet...', 'Envoi...', 'Enviando...')
                          : pickLang('Publicar Avaliação', 'Submit Review', 'Bewertung senden', 'Publier l’avis', 'Publicar reseña')}
                      </button>
                    </form>
                  </div>

                  {/* Reviews List */}
                  <div className="reviews-list-section">
                    <h3 className="section-mini-heading">
                      {pickLang('Avaliações de Clientes', 'Customer Reviews', 'Kundenbewertungen', 'Avis clients', 'Reseñas de clientes')}
                      {reviewsCountValue > 0 ? ` (${reviewsCountValue})` : ''}
                    </h3>

                    {reviewsLoading ? (
                      <p className="reviews-empty">
                        {pickLang('A carregar avaliações...', 'Loading reviews...', 'Bewertungen werden geladen...', 'Chargement des avis...', 'Cargando reseñas...')}
                      </p>
                    ) : reviews.length === 0 ? (
                      <p className="reviews-empty">
                        {pickLang(
                          'Ainda não existem avaliações para este passeio. Seja o primeiro a partilhar a sua experiência!',
                          'No reviews for this tour yet. Be the first to share your experience!',
                          'Noch keine Bewertungen für diese Tour. Teilen Sie als Erster Ihre Erfahrung!',
                          "Aucun avis pour ce circuit pour l'instant. Soyez le premier à partager votre expérience !",
                          'Todavía no hay reseñas para este tour. ¡Sé el primero en compartir tu experiencia!'
                        )}
                      </p>
                    ) : (
                      <div className="reviews-list">
                        {reviews.map((rev) => (
                          <article key={rev.id} className="review-card">
                            <div className="review-card-header">
                              <div className="review-author">
                                <span className="review-avatar" aria-hidden="true">
                                  {(rev.customer_name || '?').trim().charAt(0).toUpperCase()}
                                </span>
                                <div>
                                  <strong className="review-author-name">{rev.customer_name}</strong>
                                  <span className="review-date">{formatReviewDate(rev.created_at)}</span>
                                </div>
                              </div>
                              <div className="review-stars" aria-label={`${rev.rating} / 5`}>
                                {'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating) || 5)))}
                                <span className="review-stars-empty">
                                  {'★'.repeat(Math.max(0, 5 - (Number(rev.rating) || 5)))}
                                </span>
                              </div>
                            </div>
                            <p className="review-comment">{rev.comment}</p>
                          </article>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Floating Booking Box */}
          <aside className="tour-detail-right">
            <div className="booking-sidebar-card">
              <h3>{pickLang('Reservar Este Passeio', 'Book This Tour', 'Diese Tour buchen', 'Réserver ce circuit', 'Reservar este tour')}</h3>

              <form onSubmit={handleBook} className="sidebar-form">
                <div className="sidebar-label">
                  <span>{pickLang('Data Pretendida', 'Select Date', 'Datum wählen', 'Choisir la date', 'Seleccionar fecha')}</span>
                  <DatePicker
                    value={date}
                    onChange={(newVal) => setDate(newVal)}
                    minDate={new Date().toISOString().split('T')[0]}
                    language={currentLang}
                    placeholder="dd/mm/aaaa"
                  />
                </div>

                <div className="sidebar-label">
                  <span>{pickLang('Passageiros', 'Passengers', 'Passagiere', 'Passagers', 'Pasajeros')}</span>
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
                        <span>1–4 {pickLang('Passageiros', 'Passengers', 'Passagiere', 'Passagers', 'Pasajeros')}</span>
                        <strong>€{price4Num}</strong>
                      </div>
                      <div className="breakdown-row">
                        <span>5–8 {pickLang('Passageiros', 'Passengers', 'Passagiere', 'Passagers', 'Pasajeros')}</span>
                        <strong>€{price8Num}</strong>
                      </div>
                    </>
                  ) : (
                    <div className="breakdown-row">
                      <span>{pickLang('Preço por pessoa', 'Price per person', 'Preis pro Person', 'Prix par personne', 'Precio por persona')}</span>
                      <strong>€{basePriceNum}</strong>
                    </div>
                  )}
                  <div className="breakdown-row total">
                    <span>{pickLang('Total Estimado', 'Estimated Total', 'Geschätzter Gesamtpreis', 'Total estimé', 'Total estimado')}</span>
                    <strong>€{estimatedTotal}</strong>
                  </div>
                </div>

                <button type="submit" className="sidebar-cta-btn">
                  {pickLang('Reservar Online →', 'Reserve Online →', 'Online buchen →', 'Réserver en ligne →', 'Reservar online →')}
                </button>
              </form>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

