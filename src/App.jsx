import { LanguageProvider } from './context/LanguageProvider';
import { BookingProvider } from './context/BookingContext';
import AppRouter from './routes/AppRouter';
import MaintenancePage from './pages/MaintenancePage';

// Altere para false quando quiser abrir o site ao público
const MAINTENANCE_MODE = false
  ;

function App() {
  if (MAINTENANCE_MODE) {
    return <MaintenancePage />;
  }

  return (
    <LanguageProvider>
      <BookingProvider>
        <AppRouter />
      </BookingProvider>
    </LanguageProvider>
  );
}

export default App;
