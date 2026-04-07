import { useAuthStore } from '../store/authStore';
import { translations, TranslationKey, Language } from '../i18n/translations';

export const useTranslation = () => {
  const user = useAuthStore((state) => state.user);
  const language: Language = (user?.language as Language) || 'fr';
  
  const t = (key: TranslationKey): string => {
    return translations[language][key] || translations.en[key] || key;
  };
  
  return { t, language };
};
