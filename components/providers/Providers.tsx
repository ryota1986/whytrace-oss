/**
 * アプリケーション全体のプロバイダー
 * i18nコンテキストを提供
 */

'use client';

import { I18nProvider } from './I18nProvider';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <I18nProvider>
      {children}
    </I18nProvider>
  );
}
