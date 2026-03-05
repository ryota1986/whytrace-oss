/**
 * i18n設定とヘルパー関数
 */

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// 翻訳リソースを直接インポート
import commonJa from '../public/locales/ja/common.json';
import analysisJa from '../public/locales/ja/analysis.json';
import privacyJa from '../public/locales/ja/privacy.json';
import countermeasureJa from '../public/locales/ja/countermeasure.json';

import commonEn from '../public/locales/en/common.json';
import analysisEn from '../public/locales/en/analysis.json';
import privacyEn from '../public/locales/en/privacy.json';
import countermeasureEn from '../public/locales/en/countermeasure.json';

import commonZh from '../public/locales/zh/common.json';
import analysisZh from '../public/locales/zh/analysis.json';
import privacyZh from '../public/locales/zh/privacy.json';
import countermeasureZh from '../public/locales/zh/countermeasure.json';

// i18n初期化
if (!i18n.isInitialized) {
  i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      fallbackLng: 'ja',
      debug: false,
      ns: ['common', 'analysis', 'privacy', 'countermeasure'],
      defaultNS: 'common',
      supportedLngs: ['ja', 'en', 'zh'],

      // 翻訳リソースを直接設定
      resources: {
        ja: {
          common: commonJa,
          analysis: analysisJa,
          privacy: privacyJa,
          countermeasure: countermeasureJa,
        },
        en: {
          common: commonEn,
          analysis: analysisEn,
          privacy: privacyEn,
          countermeasure: countermeasureEn,
        },
        zh: {
          common: commonZh,
          analysis: analysisZh,
          privacy: privacyZh,
          countermeasure: countermeasureZh,
        },
      },

      interpolation: {
        escapeValue: false,
      },

      detection: {
        order: ['localStorage', 'navigator'],
        caches: ['localStorage'],
        lookupFromPathIndex: 0,
        lookupFromSubdomainIndex: 0,
        // Convert browser language codes to our supported languages
        convertDetectedLanguage: (lng) => {
          const languageOnly = lng.split('-')[0];
          return ['ja', 'en', 'zh'].includes(languageOnly) ? languageOnly : 'ja';
        }
      },

      // Simplify language codes
      load: 'languageOnly',

      // Add React Suspense support
      react: {
        useSuspense: false,
      },
    });
}

export default i18n;
