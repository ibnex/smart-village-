import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LANGUAGES } from '../../lib/constants';
import { useAuth } from '../../app/AuthContext';

export function LanguageSwitcher({ compact = false }) {
  const { i18n } = useTranslation();
  const { changeLanguage } = useAuth();
  const active = i18n.language || 'en';

  if (compact) {
    return (
      <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-civic border border-border bg-canvas px-2.5 text-xs font-medium text-ink-primary">
        <Globe className="h-3.5 w-3.5 text-ink-secondary" />
        <select
          aria-label="Select language"
          value={active}
          onChange={(e) => changeLanguage(e.target.value)}
          className="bg-transparent pr-1 font-medium text-navy-900 focus:outline-none"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.nativeLabel}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <div
      className="inline-flex items-center gap-1 rounded-civic border border-border bg-canvas p-1"
      role="group"
      aria-label="Language selection"
    >
      <Globe className="ml-1.5 h-3.5 w-3.5 text-ink-secondary" />
      {LANGUAGES.map((lang) => (
        <button
          key={lang.code}
          type="button"
          onClick={() => changeLanguage(lang.code)}
          className={`min-h-[32px] rounded px-2.5 py-1 text-xs font-semibold transition ${
            active === lang.code
              ? 'bg-navy-900 text-white'
              : 'text-ink-secondary hover:bg-subtle hover:text-ink-primary'
          }`}
        >
          {lang.nativeLabel}
        </button>
      ))}
    </div>
  );
}
