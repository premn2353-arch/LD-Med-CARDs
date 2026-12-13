import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export function PublicNavbar() {
  const { isAuthenticated, user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const location = useLocation();

  const dashboardPath = user ? `/${user.role}/dashboard` : '/login';

  const navItems = [
    { label: t('nav.features'), to: '/features' },
    { label: t('nav.howItWorks'), to: '/how-it-works' },
    { label: t('nav.about'), to: '/about' },
    { label: t('nav.contact'), to: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          LD Med-CARD
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 ${
                  active ? 'text-sky-800 font-semibold' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <div
            role="group"
            aria-label="Language selector"
            className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden text-xs font-semibold shrink-0"
          >
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                language === 'en' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('ta')}
              className={`px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                language === 'ta' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:text-slate-900'
              }`}
            >
              தமிழ்
            </button>
          </div>

          <Link
            to={isAuthenticated ? dashboardPath : '/login'}
            className="px-4 py-2 text-sm font-medium text-white bg-sky-800 hover:bg-sky-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {isAuthenticated ? t('nav.openPortal') : t('nav.signIn')}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  const { t } = useLanguage();
  return (
    <footer className="bg-white border-t border-slate-200 mt-20">
      <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <p className="font-display text-base font-bold text-slate-900">LD Med-CARD</p>
          <p className="text-xs font-medium text-teal-700 mt-0.5">Lifetime Digital Med Cards</p>
          <p className="mt-2 text-sm text-slate-600 max-w-md leading-relaxed">
            {t('hero.title')} Built for patient-controlled healthcare interoperability, English & Tamil accessibility,
            and privacy-first emergency readiness.
          </p>
          <p className="mt-4 text-xs text-slate-500">
            HACKSPARK 2026 Platform · Synthetic demonstration data only · Architecture designed for future FHIR alignment.
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">Platform</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/features" className="hover:text-slate-900">{t('nav.features')}</Link></li>
            <li><Link to="/how-it-works" className="hover:text-slate-900">{t('nav.howItWorks')}</Link></li>
            <li><Link to="/emergency" className="hover:text-slate-900">Emergency QR Lookup</Link></li>
            <li><Link to="/about" className="hover:text-slate-900">{t('nav.about')}</Link></li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-slate-900">Access</p>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/login" className="hover:text-slate-900">{t('nav.signIn')}</Link></li>
            <li><Link to="/register" className="hover:text-slate-900">Create Account</Link></li>
            <li><Link to="/contact" className="hover:text-slate-900">{t('nav.contact')}</Link></li>
            <li>
              <a href="/api/project/download-zip" className="text-sky-800 hover:underline font-medium">
                {t('hero.downloadZip')}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
