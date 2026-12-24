import 'dayjs/locale/de';
import 'dayjs/locale/es';
import 'dayjs/locale/fr';
import 'dayjs/locale/pt';
import 'dayjs/locale/ru';
import React, {
  useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { DEFAULT_LANGUAGE } from '@labrute/core';
import { Lang } from '@labrute/prisma';
import { getInitialLanguage } from '../i18n';
import { LS_KEY_LANGUAGE } from '../utils/constants';
import dayjs from 'dayjs';

type LanguageContextInterface = {
  language: Lang;
  setLanguage: (lang: Lang) => void;
}

const LanguageContext = React.createContext<LanguageContextInterface>({
  language: DEFAULT_LANGUAGE as Lang,
  setLanguage: () => {
    console.error('LanguageContext.setLanguage() not implemented');
  },
});

export const useLanguage = () => {
  const context = useContext(LanguageContext);

  return context;
};

type LanguageProviderProps = {
  children: React.ReactNode;
}

export const LanguageProvider = ({ children }: LanguageProviderProps) => {
  const [language, setLanguageState] = useState<Lang>(getInitialLanguage);
  const { i18n } = useTranslation();

  const setLanguage = useCallback((nextLang: Lang) => {
    setLanguageState(nextLang);
    localStorage.setItem(LS_KEY_LANGUAGE, nextLang);
    document.documentElement.lang = nextLang;
    dayjs.locale(nextLang);

    void i18n.changeLanguage(nextLang).catch((error) => {
      console.error(error);
    });
  }, [i18n]);

  useEffect(() => {
    // Keep i18n, document lang, dayjs locale, and localStorage synchronized
    if (i18n.language !== language) {
      void i18n.changeLanguage(language).catch((error) => {
        console.error(error);
      });
    }

    document.documentElement.lang = language;
    dayjs.locale(language);
    localStorage.setItem(LS_KEY_LANGUAGE, language);
  }, [i18n, language]);

  const methods = useMemo(() => ({
    language,
    setLanguage,
  }), [language, setLanguage]);

  return (
    <LanguageContext.Provider value={methods}>
      {children}
    </LanguageContext.Provider>
  );
};
