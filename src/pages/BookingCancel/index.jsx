import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { makeWhatsAppUrl } from '../../constants';
import usePageTitle from '../../hooks/usePageTitle';

export default function BookingCancel() {
  const [searchParams] = useSearchParams();
  const refParam = searchParams.get('ref') || '';
  const { currentLang } = useLanguage();

  const copy = {
    pt: {
      pageTitle: 'Pagamento Cancelado',
      title: 'Pagamento Cancelado',
      subtitle:
        'A sua reserva ainda não foi concluída e nenhum valor foi cobrado. Pode tentar novamente quando quiser ou falar connosco pelo WhatsApp.',
      refLabel: 'Referência',
      retryBtn: 'Voltar às Reservas',
      homeBtn: 'Voltar ao Início',
      whatsappBtn: 'Apoio via WhatsApp',
      whatsappMsg: refParam
        ? `Olá! Cancelei o pagamento da reserva ${refParam} e gostaria de ajuda.`
        : 'Olá! Tive um problema ao concluir o pagamento e gostaria de ajuda.',
    },
    en: {
      pageTitle: 'Payment Cancelled',
      title: 'Payment Cancelled',
      subtitle:
        'Your booking has not been completed and you have not been charged. You can try again anytime or contact us via WhatsApp.',
      refLabel: 'Reference',
      retryBtn: 'Back to Booking',
      homeBtn: 'Back to Home',
      whatsappBtn: 'WhatsApp Support',
      whatsappMsg: refParam
        ? `Hello! I cancelled the payment for booking ${refParam} and would like some help.`
        : 'Hello! I had an issue completing payment and would like some help.',
    },
    de: {
      pageTitle: 'Zahlung abgebrochen',
      title: 'Zahlung abgebrochen',
      subtitle:
        'Ihre Buchung wurde nicht abgeschlossen und es wurde nichts berechnet. Sie können es jederzeit erneut versuchen oder uns über WhatsApp kontaktieren.',
      refLabel: 'Referenz',
      retryBtn: 'Zurück zur Buchung',
      homeBtn: 'Zur Startseite',
      whatsappBtn: 'WhatsApp-Support',
      whatsappMsg: refParam
        ? `Hallo! Ich habe die Zahlung für die Buchung ${refParam} abgebrochen und brauche Hilfe.`
        : 'Hallo! Ich hatte ein Problem bei der Zahlung und brauche Hilfe.',
    },
    fr: {
      pageTitle: 'Paiement annulé',
      title: 'Paiement annulé',
      subtitle:
        "Votre réservation n'a pas été finalisée et aucun montant n'a été débité. Vous pouvez réessayer à tout moment ou nous contacter via WhatsApp.",
      refLabel: 'Référence',
      retryBtn: 'Retour à la réservation',
      homeBtn: "Retour à l'accueil",
      whatsappBtn: 'Support WhatsApp',
      whatsappMsg: refParam
        ? `Bonjour ! J'ai annulé le paiement de la réservation ${refParam} et j'aimerais de l'aide.`
        : "Bonjour ! J'ai eu un problème lors du paiement et j'aimerais de l'aide.",
    },
    es: {
      pageTitle: 'Pago cancelado',
      title: 'Pago cancelado',
      subtitle:
        'Su reserva no se ha completado y no se ha realizado ningún cargo. Puede intentarlo de nuevo cuando quiera o contactarnos por WhatsApp.',
      refLabel: 'Referencia',
      retryBtn: 'Volver a reservar',
      homeBtn: 'Volver al inicio',
      whatsappBtn: 'Soporte por WhatsApp',
      whatsappMsg: refParam
        ? `¡Hola! Cancelé el pago de la reserva ${refParam} y necesito ayuda.`
        : '¡Hola! Tuve un problema al completar el pago y necesito ayuda.',
    },
  };

  const t = copy[currentLang] || copy.pt;
  usePageTitle(t.pageTitle);

  return (
    <main
      style={{
        minHeight: '70vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px 20px',
        backgroundColor: 'var(--color-bg, #f8fafc)',
      }}
    >
      <section
        style={{
          maxWidth: '520px',
          width: '100%',
          backgroundColor: 'var(--color-surface, #ffffff)',
          border: '1px solid var(--color-border, #e2e8f0)',
          borderRadius: 'var(--radius-card, 18px)',
          padding: '40px 28px',
          textAlign: 'center',
          boxShadow: 'var(--shadow-card, 0 10px 25px -5px rgba(15, 23, 42, 0.06))',
        }}
      >
        <div
          aria-hidden="true"
          style={{
            width: '64px',
            height: '64px',
            margin: '0 auto 20px',
            borderRadius: '50%',
            backgroundColor: '#fef3c7',
            color: '#b45309',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '28px',
          }}
        >
          !
        </div>

        <h1
          style={{
            fontSize: '1.65rem',
            fontWeight: 700,
            color: 'var(--color-text-main, #0f172a)',
            margin: '0 0 12px',
          }}
        >
          {t.title}
        </h1>

        <p
          style={{
            fontSize: '0.95rem',
            lineHeight: 1.6,
            color: 'var(--color-text-muted, #64748b)',
            margin: '0 0 20px',
          }}
        >
          {t.subtitle}
        </p>

        {refParam && (
          <div
            style={{
              display: 'inline-block',
              padding: '8px 16px',
              borderRadius: '10px',
              backgroundColor: '#f1f5f9',
              color: '#0f172a',
              fontSize: '0.875rem',
              fontWeight: 600,
              marginBottom: '24px',
              fontFamily: 'monospace',
            }}
          >
            {t.refLabel}: {refParam}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <Link
            to="/booking"
            style={{
              display: 'block',
              backgroundColor: 'var(--color-primary, #4338ca)',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 600,
              padding: '12px 20px',
              borderRadius: 'var(--radius-pill, 9999px)',
            }}
          >
            {t.retryBtn}
          </Link>

          <a
            href={makeWhatsAppUrl(t.whatsappMsg)}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'block',
              backgroundColor: '#25D366',
              color: '#ffffff',
              textDecoration: 'none',
              fontWeight: 600,
              padding: '12px 20px',
              borderRadius: 'var(--radius-pill, 9999px)',
            }}
          >
            {t.whatsappBtn}
          </a>

          <Link
            to="/"
            style={{
              display: 'block',
              color: 'var(--color-text-muted, #64748b)',
              textDecoration: 'none',
              fontWeight: 500,
              fontSize: '0.9rem',
              padding: '8px',
            }}
          >
            {t.homeBtn}
          </Link>
        </div>
      </section>
    </main>
  );
}
