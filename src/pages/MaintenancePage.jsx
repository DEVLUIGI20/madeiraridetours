export default function MaintenancePage() {
  return (
    <main
      style={{
        position: 'relative',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        fontFamily: 'var(--font-family, system-ui, sans-serif)',
        color: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <img
        src="/images/hero-banner.webp"
        alt="Madeira Ride Tours"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          zIndex: 0,
        }}
      />

      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(15, 23, 42, 0.55) 0%, rgba(15, 23, 42, 0.78) 100%)',
          zIndex: 1,
        }}
        aria-hidden="true"
      />

      <section
        style={{
          position: 'relative',
          zIndex: 2,
          maxWidth: '560px',
          width: '100%',
          padding: '24px',
          textAlign: 'center',
          textShadow: '0 2px 16px rgba(0, 0, 0, 0.55)',
        }}
      >
        <p
          style={{
            fontSize: '13px',
            fontWeight: 700,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#e2e8f0',
            margin: '0 0 16px',
          }}
        >
          Madeira Ride Tours
        </p>

        <h1
          style={{
            fontSize: 'clamp(1.85rem, 4.5vw, 2.5rem)',
            fontWeight: 700,
            lineHeight: 1.2,
            margin: '0 0 16px',
            letterSpacing: '-0.01em',
          }}
        >
          Site em Manutenção
        </h1>

        <p
          style={{
            fontSize: '1.05rem',
            lineHeight: 1.65,
            color: '#e2e8f0',
            margin: '0 0 14px',
          }}
        >
          Estamos a atualizar o nosso website para lhe proporcionar uma experiência ainda melhor na Ilha da Madeira.
        </p>

        <p
          style={{
            fontSize: '0.95rem',
            lineHeight: 1.5,
            color: '#cbd5e1',
            margin: 0,
          }}
        >
          Voltaremos em breve. Obrigado pela sua compreensão!
        </p>
      </section>
    </main>
  );
}
