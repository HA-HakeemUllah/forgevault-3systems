// ForgeVault design system, shared by Shop, Seller and Admin.
// Idea: a vault (deep indigo-ink surfaces) lit by forge-glow (amber). Products are the visual hero.
const plugin = require('tailwindcss/plugin');

module.exports = {
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0F0D2E', 950: '#09081F', 900: '#0F0D2E', 800: '#1A1747', 700: '#272366', 600: '#34308A' },
        brand: { 50: '#F5F4FF', 100: '#E9E7FF', 200: '#D5D1FE', 300: '#B6AFFC', 400: '#8F85F8', 500: '#6B5FF2', 600: '#4F46E5', 700: '#4338CA', 800: '#3730A3', 900: '#312E81' },
        ember: { 50: '#FFFAEB', 100: '#FEF0C7', 200: '#FEDF89', 300: '#FEC84B', 400: '#FDB022', 500: '#F79009', 600: '#DC6803', 700: '#B54708' },
        accent: { 50: '#FFFAEB', 100: '#FEF0C7', 400: '#FDB022', 500: '#F79009', 600: '#DC6803' },
        mist: { 50: '#F8F7FE', 100: '#F2F1FB', 200: '#E7E5F5', 300: '#D6D3EC', 400: '#A9A5CB', 500: '#7B77A3', 600: '#5B5880', 700: '#403D66' },
      },
      fontFamily: {
        sans: ['var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'var(--font-body)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: { vault: '1.75rem', card: '1.25rem' },
      boxShadow: {
        soft: '0 1px 2px rgba(15,13,46,.04), 0 10px 28px -12px rgba(79,70,229,.16)',
        lift: '0 2px 4px rgba(15,13,46,.05), 0 22px 44px -14px rgba(79,70,229,.34)',
        ember: '0 1px 0 rgba(255,255,255,.45) inset, 0 12px 26px -10px rgba(247,144,9,.7)',
        deep: '0 30px 60px -20px rgba(9,8,31,.7)',
      },
      keyframes: {
        'fan-in': {
          '0%': { opacity: '0', transform: 'translateY(34px) rotate(var(--r, 0deg)) scale(.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) rotate(var(--r, 0deg)) scale(1)' },
        },
      },
      animation: { 'fan-in': 'fan-in .9s cubic-bezier(.2,.8,.2,1) both' },
    },
  },
  plugins: [
    plugin(({ addBase, addComponents }) => {
      addBase({
        html: { scrollBehavior: 'smooth' },
        body: {
          backgroundColor: '#F6F5FD',
          backgroundImage: 'radial-gradient(1100px 420px at 50% -120px, rgba(107,95,242,.13), transparent 70%)',
          backgroundRepeat: 'no-repeat',
          color: '#1B1A33',
          fontFamily: 'var(--font-body), ui-sans-serif, system-ui, sans-serif',
          WebkitFontSmoothing: 'antialiased',
        },
        'h1, h2, h3': { fontFamily: 'var(--font-display), var(--font-body), sans-serif', letterSpacing: '-0.02em' },
        '::selection': { backgroundColor: '#D5D1FE' },
        ':focus-visible': { outline: '2px solid #6B5FF2', outlineOffset: '2px' },
        '@media (prefers-reduced-motion: reduce)': { '*': { animation: 'none !important', transition: 'none !important', scrollBehavior: 'auto !important' } },
      });

      addComponents({
        '.btn': {
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '.5rem',
          borderRadius: '.8rem', padding: '.65rem 1.1rem', fontSize: '.875rem', fontWeight: '700', lineHeight: '1.25',
          transition: 'transform .16s ease, box-shadow .16s ease, background-color .16s ease, filter .16s ease', cursor: 'pointer',
          '&:disabled': { opacity: '.6', cursor: 'not-allowed' },
        },
        '.btn-primary': {
          backgroundImage: 'linear-gradient(180deg,#5D54F2,#4F46E5)', color: '#fff',
          boxShadow: '0 1px 0 rgba(255,255,255,.28) inset, 0 12px 22px -10px rgba(79,70,229,.75)',
          '&:hover': { filter: 'brightness(1.07)', transform: 'translateY(-1px)' },
        },
        '.btn-accent': {
          backgroundImage: 'linear-gradient(180deg,#FDB022,#F79009)', color: '#2A1500',
          boxShadow: '0 1px 0 rgba(255,255,255,.45) inset, 0 12px 26px -10px rgba(247,144,9,.7)',
          '&:hover': { filter: 'brightness(1.05)', transform: 'translateY(-1px)' },
        },
        '.btn-ghost': {
          backgroundColor: '#fff', color: '#2D2A63', border: '1px solid #E1DEF3',
          '&:hover': { backgroundColor: '#F6F5FF', borderColor: '#C9C4EE' },
        },
        '.btn-danger': { backgroundColor: '#FFF1F3', color: '#BE123C', border: '1px solid #FFD9DF', '&:hover': { backgroundColor: '#FFE4E8' } },
        '.btn-glass': {
          backgroundColor: 'rgba(255,255,255,.09)', color: '#fff', border: '1px solid rgba(255,255,255,.22)', backdropFilter: 'blur(8px)',
          '&:hover': { backgroundColor: 'rgba(255,255,255,.16)' },
        },
        '.btn-sm': { padding: '.4rem .8rem', fontSize: '.78rem', borderRadius: '.65rem' },
        '.btn-lg': { padding: '.85rem 1.5rem', fontSize: '.95rem', borderRadius: '.95rem' },

        '.card': {
          backgroundColor: '#fff', border: '1px solid #ECEAF8', borderRadius: '1.25rem', padding: '1.25rem',
          boxShadow: '0 1px 2px rgba(15,13,46,.04), 0 10px 28px -14px rgba(79,70,229,.18)',
        },
        '.card-lift': {
          transition: 'transform .2s ease, box-shadow .2s ease, border-color .2s ease',
          '&:hover': { transform: 'translateY(-3px)', borderColor: '#D5D1FE', boxShadow: '0 2px 4px rgba(15,13,46,.05), 0 22px 44px -14px rgba(79,70,229,.34)' },
        },
        '.panel-ink': {
          position: 'relative', overflow: 'hidden', color: '#fff', borderRadius: '1.75rem',
          backgroundColor: '#0F0D2E',
          backgroundImage: 'radial-gradient(700px 360px at 85% -10%, rgba(107,95,242,.55), transparent 65%), radial-gradient(520px 300px at 0% 110%, rgba(253,176,34,.22), transparent 60%)',
        },
        '.grid-lines': {
          backgroundImage: 'linear-gradient(rgba(255,255,255,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.055) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          WebkitMaskImage: 'radial-gradient(ellipse at 70% 30%, #000 25%, transparent 75%)', maskImage: 'radial-gradient(ellipse at 70% 30%, #000 25%, transparent 75%)',
        },
        '.input': {
          width: '100%', border: '1px solid #DAD7EF', backgroundColor: '#FCFCFF', borderRadius: '.8rem', padding: '.65rem .9rem',
          fontSize: '.9rem', color: '#1B1A33', transition: 'box-shadow .15s ease, border-color .15s ease',
          '&::placeholder': { color: '#A09DBE' },
          '&:focus': { outline: 'none', borderColor: '#6B5FF2', boxShadow: '0 0 0 4px rgba(79,70,229,.14)', backgroundColor: '#fff' },
        },
        '.label': { display: 'block', marginBottom: '.35rem', fontSize: '.8rem', fontWeight: '700', color: '#4B4878' },
        '.badge': { display: 'inline-flex', alignItems: 'center', gap: '.3rem', borderRadius: '999px', padding: '.18rem .65rem', fontSize: '.72rem', fontWeight: '700', lineHeight: '1.3' },
        '.chip': {
          display: 'inline-flex', alignItems: 'center', gap: '.4rem', borderRadius: '999px', padding: '.45rem .95rem', fontSize: '.85rem', fontWeight: '600',
          backgroundColor: '#fff', color: '#403D66', border: '1px solid #E1DEF3', transition: 'all .15s ease',
          '&:hover': { borderColor: '#B6AFFC', color: '#4338CA', backgroundColor: '#F5F4FF' },
        },
        '.chip-active': { backgroundColor: '#0F0D2E', color: '#fff', borderColor: '#0F0D2E', '&:hover': { backgroundColor: '#1A1747', color: '#fff', borderColor: '#1A1747' } },
        '.alert-error': { borderRadius: '.85rem', padding: '.7rem .95rem', fontSize: '.85rem', backgroundColor: '#FFF1F3', color: '#9F1239', border: '1px solid #FFD9DF' },
        '.alert-ok': { borderRadius: '.85rem', padding: '.7rem .95rem', fontSize: '.85rem', backgroundColor: '#ECFDF3', color: '#05603A', border: '1px solid #C0F0D6' },
        '.th': { padding: '.7rem .9rem', textAlign: 'left', fontSize: '.75rem', fontWeight: '700', color: '#6C6992', backgroundColor: '#FAF9FF', borderBottom: '1px solid #EEECF9', whiteSpace: 'nowrap' },
        '.td': { padding: '.85rem .9rem', fontSize: '.875rem', color: '#34325A', verticalAlign: 'middle' },
        '.card tbody tr': { transition: 'background-color .12s ease' },
        '.card tbody tr:hover': { backgroundColor: '#FBFAFF' },
        '.h1': { fontFamily: 'var(--font-display), var(--font-body), sans-serif', fontSize: 'clamp(1.6rem, 3vw, 2.15rem)', fontWeight: '700', letterSpacing: '-0.03em', lineHeight: '1.1', color: '#0F0D2E' },
        '.h2': { fontFamily: 'var(--font-display), var(--font-body), sans-serif', fontSize: '1.25rem', fontWeight: '700', letterSpacing: '-0.02em', color: '#0F0D2E' },
        '.lead': { fontSize: '1.05rem', lineHeight: '1.6', color: '#5B5880' },
        '.side-link': {
          display: 'flex', alignItems: 'center', gap: '.7rem', whiteSpace: 'nowrap', borderRadius: '.8rem', padding: '.6rem .85rem', fontSize: '.875rem', fontWeight: '600',
          color: '#B9B6E6', transition: 'background-color .15s ease, color .15s ease',
          '&:hover': { backgroundColor: 'rgba(255,255,255,.07)', color: '#fff' },
        },
        '.side-link-active': { backgroundColor: 'rgba(255,255,255,.11)', color: '#fff', boxShadow: 'inset 3px 0 0 #FDB022' },
        '.side-link-light': { color: '#5B5880', '&:hover': { backgroundColor: '#F2F1FB', color: '#312E81' } },
        '.side-link-light-active': { backgroundColor: '#ECEBFF', color: '#3730A3', boxShadow: 'inset 3px 0 0 #4F46E5' },
      });
    }),
  ],
};
