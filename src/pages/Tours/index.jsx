import { useState, useMemo, useEffect } from 'react';
import { TOURS_DATA, TOUR_CATEGORIES } from '../../constants/toursCatalog';
import { MADEIRA_ADVENTURES } from '../../constants/transfersCatalog';
import { makeWhatsAppUrl } from '../../constants';
import { getTours, getTourRatingsMap } from '../../services/catalogService';

const ADVENTURE_TOUR_IDS = [
  'cabo-girao-southern-viewpoints',
  'wicker-toboggans-tropical-garden',
  'wild-north-fanal-seixal-porto-moniz',
];

const EXTRA_ADVENTURE_TOURS = ADVENTURE_TOUR_IDS
  .map((id) => MADEIRA_ADVENTURES.find((a) => a.id === id))
  .filter(Boolean)
  .map((adv) => ({
    ...adv,
    category: 'nature',
    // TourCard espera PT como campo base e EN nos campos *En
    title: adv.titlePt || adv.title,
    titleEn: adv.title,
    subtitle: adv.overviewPt || adv.overview,
    subtitleEn: adv.overview,
    subtitleDe: adv.overviewDe,
    subtitleFr: adv.overviewFr,
    subtitleEs: adv.overviewEs,
    overview: adv.overviewPt || adv.overview,
    overviewEn: adv.overview,
    highlights: adv.highlightsPt || adv.highlights,
    highlightsEn: adv.highlights,
    highlightsDe: adv.highlightsDe,
    highlightsFr: adv.highlightsFr,
    highlightsEs: adv.highlightsEs,
    price: adv.price4,
  }));
import { useLanguage } from '../../hooks/useLanguage';
import TourCard from '../../components/common/TourCard';
import ImagePlaceholder from '../../components/common/ImagePlaceholder';
import usePageTitle from '../../hooks/usePageTitle';
import './Tours.css';

export default function Tours() {
  const { currentLang } = useLanguage();

  usePageTitle(
    currentLang === 'pt'
      ? 'Passeios Privados na Madeira — Experiências e Excursões'
      : currentLang === 'de'
        ? 'Private Touren auf Madeira — Erlebnisse & Ausflüge'
        : currentLang === 'fr'
          ? 'Circuits Privés à Madère — Expériences & Excursions'
          : currentLang === 'es'
            ? 'Tours Privados en Madeira — Experiencias y Excursiones'
            : 'Private Tours in Madeira — Experiences & Excursions',
    currentLang === 'pt'
      ? 'Conheça as melhores excursões privadas na Madeira: Tour Oeste, Tour Este, Fanal e levadas guiadas.'
      : 'Discover the best private tours in Madeira: West Tour, East Tour, Fanal and guided levada walks.'
  );

  const [toursList, setToursList] = useState(TOURS_DATA);
  const [ratingsMap, setRatingsMap] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState('popular');

  // Live Sync from Supabase 'tours' table with caching
  useEffect(() => {
    let isMounted = true;
    getTours().then((data) => {
      if (isMounted && data && data.length > 0) {
        setToursList(data);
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

  const allFilterOptions = [
    ...TOUR_CATEGORIES,
    { id: 'half-day', label: 'Half Day' },
    { id: 'full-day', label: 'Full Day' },
  ];

  const getCategoryLabel = (cat) => {
    if (cat.id === 'half-day') {
      return currentLang === 'pt' ? 'Meio Dia' : currentLang === 'de' ? 'Halbtags' : currentLang === 'fr' ? 'Demi-journée' : currentLang === 'es' ? 'Medio Día' : 'Half Day';
    }
    if (cat.id === 'full-day') {
      return currentLang === 'pt' ? 'Todo o Dia' : currentLang === 'de' ? 'Ganztags' : currentLang === 'fr' ? 'Journée complète' : currentLang === 'es' ? 'Día Completo' : 'Full Day';
    }
    if (cat.id === 'all') {
      return currentLang === 'pt' ? 'Todos' : currentLang === 'de' ? 'Alle' : currentLang === 'fr' ? 'Tous' : currentLang === 'es' ? 'Todos' : 'All Tours';
    }
    if (cat.id === 'nature') {
      return currentLang === 'pt' ? 'Natureza' : currentLang === 'de' ? 'Natur' : currentLang === 'fr' ? 'Nature' : currentLang === 'es' ? 'Naturaleza' : 'Nature';
    }
    if (cat.id === 'levada') {
      return currentLang === 'pt' ? 'Levadas' : currentLang === 'de' ? 'Levada-Wanderungen' : currentLang === 'fr' ? 'Levadas' : currentLang === 'es' ? 'Levadas' : 'Levada Walks';
    }
    if (cat.id === 'adventure') {
      return currentLang === 'pt' ? 'Aventura' : currentLang === 'de' ? 'Abenteuer' : currentLang === 'fr' ? 'Aventure' : currentLang === 'es' ? 'Aventura' : 'Adventure';
    }
    if (cat.id === 'sightseeing') {
      return currentLang === 'pt' ? 'Panorâmicos' : currentLang === 'de' ? 'Sightseeing' : currentLang === 'fr' ? 'Panoramique' : currentLang === 'es' ? 'Panorámicos' : 'Sightseeing';
    }
    if (cat.id === 'luxury') {
      return currentLang === 'pt' ? 'Exclusivos' : currentLang === 'de' ? 'Exklusiv' : currentLang === 'fr' ? 'Exclusif' : currentLang === 'es' ? 'Exclusivos' : 'Luxury';
    }
    return cat.label;
  };

  const isHalfDayTour = (tour) => {
    if (typeof tour.isHalfDay === 'boolean') return tour.isHalfDay;
    const match = String(tour.duration || '').match(/\d+/);
    return match ? Number(match[0]) <= 6 : false;
  };

  const filteredTours = useMemo(() => {
    const combined = [...toursList, ...EXTRA_ADVENTURE_TOURS];
    let list = combined.filter((tour) => {
      if (selectedCategory === 'all') return true;
      if (selectedCategory === 'half-day') return isHalfDayTour(tour);
      if (selectedCategory === 'full-day') return !isHalfDayTour(tour);
      return tour.category === selectedCategory;
    });

    if (sortBy === 'price-low') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-high') {
      list = [...list].sort((a, b) => b.price - a.price);
    } else {
      list = [...list].sort((a, b) => (b.rating || 5) - (a.rating || 5));
    }

    return list;
  }, [toursList, selectedCategory, sortBy]);

  return (
    <div className="tours-page-mockup">
      {/* ── Sub-Hero Banner ── */}
      <section className="tours-hero-banner">
        <div className="tours-hero-bg">
          <ImagePlaceholder
            src="/images/tours-hero-banner.jpg"
            alt="Scenic Madeira Mountain Peaks"
            height="100%"
          />
          <div className="tours-hero-overlay" />
        </div>
        <div className="tours-hero-content container-constrained">
          <h1 className="tours-hero-title">
            {currentLang === 'pt' ? 'Os Nossos Passeios' : currentLang === 'de' ? 'Unsere Touren' : currentLang === 'fr' ? 'Nos Circuits' : currentLang === 'es' ? 'Nuestros Tours' : 'Our Tours'}
          </h1>
          <p className="tours-hero-subtitle">
            {currentLang === 'pt'
              ? 'Descubra as paisagens deslumbrantes da Madeira com motoristas locais certificados.'
              : currentLang === 'de'
                ? 'Entdecken Sie atemberaubende Landschaften Madeiras mit zertifizierten lokalen Fahrern.'
                : currentLang === 'fr'
                  ? 'Découvrez les paysages spectaculaires de Madère avec des chauffeurs locaux certifiés.'
                  : currentLang === 'es'
                    ? 'Descubra los impresionantes paisajes de Madeira con conductores locales certificados.'
                    : 'Discover Madeira breathtaking landscapes with certified local drivers.'}
          </p>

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
                ? 'Outras levadas e passeios? Peça orçamento pelo WhatsApp'
                : currentLang === 'de'
                  ? 'Andere Levadas und Touren? Fordern Sie ein Angebot per WhatsApp an'
                  : currentLang === 'fr'
                    ? 'Autres levadas et excursions ? Demandez un devis sur WhatsApp'
                    : currentLang === 'es'
                      ? '¿Otras levadas y paseos? Pida presupuesto por WhatsApp'
                      : 'Other levadas and tours? Request a quote via WhatsApp'}
            </span>
            <a
              href={makeWhatsAppUrl(
                currentLang === 'pt'
                  ? 'Olá! Gostaria de pedir um orçamento para outras levadas e passeios na Madeira.'
                  : currentLang === 'de'
                    ? 'Hallo! Ich möchte ein Angebot für weitere Levadas und Touren auf Madeira anfordern.'
                    : currentLang === 'fr'
                      ? "Bonjour ! J'aimerais demander un devis pour d'autres levadas et excursions à Madère."
                      : currentLang === 'es'
                        ? '¡Hola! Me gustaría pedir un presupuesto para otras levadas y paseos en Madeira.'
                        : 'Hello! I would like to request a quote for other levadas and tours in Madeira.'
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
              <span>
                {currentLang === 'pt'
                  ? 'Pedir Orçamento'
                  : currentLang === 'de'
                    ? 'Angebot anfordern'
                    : currentLang === 'fr'
                      ? 'Demander un devis'
                      : currentLang === 'es'
                        ? 'Pedir presupuesto'
                        : 'WhatsApp Quote'}
              </span>
            </a>
          </div>
        </div>
      </section>

      {/* ── Category Filters & Sort Bar ── */}
      <section className="tours-controls-section container-constrained">
        <div className="tours-categories-pills">
          {allFilterOptions.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`category-pill ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {getCategoryLabel(cat)}
            </button>
          ))}
        </div>
      </section>

      {/* ── Tours Grid ── */}
      <section className="tours-list-section container-constrained">
        {filteredTours.length === 0 ? (
          <div className="tours-empty-state">
            <p>
              {currentLang === 'pt' ? 'Nenhum passeio encontrado nesta categoria.' : 'No tours found in this category.'}
            </p>
          </div>
        ) : (
          <div className="tours-grid-mockup">
            {filteredTours.map((tour) => (
              <TourCard key={tour.id} tour={tour} reviewStats={ratingsMap[tour.id] || null} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
