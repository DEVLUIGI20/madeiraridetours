import { useState, useMemo, useEffect } from 'react';
import { TOURS_DATA, TOUR_CATEGORIES } from '../../constants/toursCatalog';
import { MADEIRA_ADVENTURES } from '../../constants/transfersCatalog';
import { getTours } from '../../services/catalogService';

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
    subtitle: adv.overview,
    subtitlePt: adv.overviewPt,
    subtitleDe: adv.overviewDe,
    subtitleFr: adv.overviewFr,
    subtitleEs: adv.overviewEs,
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
              <TourCard key={tour.id} tour={tour} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
