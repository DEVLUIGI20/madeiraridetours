import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import ImagePlaceholder from './ImagePlaceholder';
import { useLanguage } from '../../hooks/useLanguage';
import './TourCard.css';

/**
 * Translates a PT duration string ("4 horas", "8 horas", "5–6 horas") into the target language.
 * DE, FR, ES, EN each have their own word for "hours".
 */
function translateDuration(duration, lang) {
  if (!duration) return duration;
  if (lang === 'pt') return duration;

  const hourWord = {
    en: 'hours',
    de: 'Stunden',
    fr: 'heures',
    es: 'horas', // same as PT in ES
  }[lang] || 'hours';

  // Replace "horas" (PT) with the target language word
  return duration.replace('horas', hourWord);
}

/**
 * Returns the best-match content for a given language from a map of fields.
 * Falls back: lang-specific → EN → PT
 */
function pick(lang, { pt, en, de, fr, es }) {
  if (lang === 'pt') return pt || en;
  if (lang === 'de') return de || en || pt;
  if (lang === 'fr') return fr || en || pt;
  if (lang === 'es') return es || en || pt;
  return en || pt; // default EN
}

export default function TourCard({ tour, reviewStats = null }) {
  const { currentLang, t } = useLanguage();
  const {
    id,
    title,
    titleEn,
    titleDe,
    titleFr,
    titleEs,
    subtitle,
    subtitleEn,
    subtitleDe,
    subtitleFr,
    subtitleEs,
    duration,
    price,
    price4,
    price8,
    category,
    highlights = [],
    highlightsEn = [],
    highlightsDe = [],
    highlightsFr = [],
    highlightsEs = [],
    image = null,
  } = tour;

  // ── Slideshow state ───────────────────────────────────
  const images = Array.isArray(image) ? image : (image ? [image] : []);
  const hasSlideshow = images.length > 1;
  const [activeIdx, setActiveIdx] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!hasSlideshow) return;
    timerRef.current = setInterval(() => {
      setActiveIdx(prev => (prev + 1) % images.length);
    }, 10000); // 10 segundos por imagem
    return () => clearInterval(timerRef.current);
  }, [hasSlideshow, images.length]);

  const singleImage = images.length > 0 ? images[0] : null;

  // Translation object for this section
  const tc = t('tourCard') || {};

  // ── Multilingual content ──────────────────────────────
  const displayTitle = pick(currentLang, {
    pt: title,
    en: titleEn || title,
    de: titleDe || titleEn || title,
    fr: titleFr || titleEn || title,
    es: titleEs || titleEn || title,
  });

  const displaySubtitle = (() => {
    if (currentLang === 'pt') return subtitle !== undefined ? subtitle : subtitleEn;
    if (currentLang === 'de') return subtitleDe || subtitleEn || (titleDe ? '' : subtitle);
    if (currentLang === 'fr') return subtitleFr || subtitleEn || (titleFr ? '' : subtitle);
    if (currentLang === 'es') return subtitleEs || subtitleEn || (titleEs ? '' : subtitle);
    return subtitleEn || (titleEn ? '' : subtitle);
  })();

  const displayHighlights = (() => {
    let list;
    if (currentLang === 'de') {
      list = (highlightsDe && highlightsDe.length > 0) ? highlightsDe : (highlightsEn && highlightsEn.length > 0) ? highlightsEn : highlights;
    } else if (currentLang === 'fr') {
      list = (highlightsFr && highlightsFr.length > 0) ? highlightsFr : (highlightsEn && highlightsEn.length > 0) ? highlightsEn : highlights;
    } else if (currentLang === 'es') {
      list = (highlightsEs && highlightsEs.length > 0) ? highlightsEs : (highlightsEn && highlightsEn.length > 0) ? highlightsEn : highlights;
    } else if (currentLang !== 'pt') {
      list = (highlightsEn && highlightsEn.length > 0) ? highlightsEn : highlights;
    } else {
      list = highlights;
    }
    return (list || []).slice(0, 3);
  })();

  const displayDuration = translateDuration(duration, currentLang);

  // ── Pricing ──────────────────────────────────────────
  const p4 = price4 || price || 90;

  // ── UI labels from translations ──────────────────────
  const categoryKey = `category_${category}`;
  const categoryLabel = tc[categoryKey] || category || '';
  const bookText = tc.book || 'Book';
  const fromText = tc.from || 'from';

  return (
    <article className="tour-card-mockup">
      {/* Media */}
      <div className="tour-card-mockup__media">
        {hasSlideshow ? (
          /* ── Crossfade slideshow ── */
          <div className="tour-card-mockup__slideshow">
            {images.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`${displayTitle} — ${i + 1}`}
                className={`tour-card-mockup__slide${i === activeIdx ? ' tour-card-mockup__slide--active' : ''}`}
                loading={i === 0 ? 'eager' : 'lazy'}
              />
            ))}
            {/* Ken Burns overlay — subtil movimento de zoom */}
            <div className="tour-card-mockup__kb-overlay" />
          </div>
        ) : singleImage ? (
          <img
            src={singleImage}
            alt={displayTitle}
            className="tour-card-mockup__img"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <ImagePlaceholder
            src={singleImage}
            alt={displayTitle}
            aspectRatio="16/10"
            className="tour-card-mockup__img"
          />
        )}
        {categoryLabel && (
          <span className="tour-card-mockup__badge">{categoryLabel}</span>
        )}
        {/* Slideshow dots */}
        {hasSlideshow && (
          <div className="tour-card-mockup__dots">
            {images.map((_, i) => (
              <button
                key={i}
                className={`tour-card-mockup__dot${i === activeIdx ? ' tour-card-mockup__dot--active' : ''}`}
                onClick={() => { setActiveIdx(i); clearInterval(timerRef.current); }}
                aria-label={`Imagem ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      <div className="tour-card-mockup__body">
        {/* Title */}
        <h3 className="tour-card-mockup__title">
          <Link to={tour.bookingUrl || `/tours/${id}`}>{displayTitle}</Link>
        </h3>

        {/* Subtitle */}
        {displaySubtitle && (
          <p className="tour-card-mockup__subtitle">{displaySubtitle}</p>
        )}

        {/* Duration + from price */}
        <div className="tour-card-mockup__meta">
          <span className="tour-card-mockup__duration">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
            </svg>
            {displayDuration}
          </span>
          <span className="tour-card-mockup__separator">•</span>
          <span className="tour-card-mockup__price-inline">
            {fromText} <strong>{p4}€</strong>
          </span>
        </div>

        {/* Highlights */}
        {displayHighlights.length > 0 && (
          <ul className="tour-card-mockup__highlights">
            {displayHighlights.map((h, i) => (
              <li key={i}>
                <span className="tour-card-mockup__check" aria-hidden="true">✓</span>
                {h}
              </li>
            ))}
          </ul>
        )}

        {/* Footer: rating + book button */}
        <div className="tour-card-mockup__footer">
          {reviewStats && reviewStats.count > 0 && (
            <Link
              to={`/tours/${id}`}
              className="tour-card-mockup__rating"
              aria-label={`${reviewStats.avg.toFixed(1)} / 5 (${reviewStats.count})`}
            >
              <span className="tour-card-mockup__star" aria-hidden="true">★</span>
              <strong>{reviewStats.avg.toFixed(1)}</strong>
              <span className="tour-card-mockup__review-count">({reviewStats.count})</span>
            </Link>
          )}
          <Link to={tour.bookingUrl || `/booking?service=${id}`} className="tour-card-mockup__btn">
            {bookText}
          </Link>
        </div>
      </div>
    </article>
  );
}
