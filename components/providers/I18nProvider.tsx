/**
 * i18n Provider
 * クライアントサイドでi18nを初期化
 */

'use client';

import { I18nextProvider } from 'react-i18next';
import i18n from '@/lib/i18n';
import { useEffect, useState } from 'react';

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // i18nの初期化状態を確認
    const checkI18n = async () => {
      try {
        // i18nが初期化されていない場合は待つ（3秒でタイムアウト）
        if (!i18n.isInitialized) {
          await Promise.race([
            new Promise((resolve) => {
              const checkInterval = setInterval(() => {
                if (i18n.isInitialized) {
                  clearInterval(checkInterval);
                  resolve(true);
                }
              }, 100);
            }),
            new Promise((resolve) => setTimeout(() => resolve(true), 3000)) // 3秒でタイムアウト
          ]);
        }
        
        // ブラウザの言語設定を検出して初期化
        const savedLanguage = typeof window !== 'undefined' ? localStorage.getItem('i18nextLng') : null;
        const browserLanguage = typeof window !== 'undefined' ? navigator.language.split('-')[0] : 'ja';
        const supportedLanguages = ['ja', 'en', 'zh'];
        
        const defaultLanguage = savedLanguage || 
          (supportedLanguages.includes(browserLanguage) ? browserLanguage : 'ja');
        
        // 言語を設定
        await i18n.changeLanguage(defaultLanguage);
        
        // 翻訳がロードされるまで待つ（短いタイムアウト付き）
        try {
          await Promise.race([
            i18n.loadNamespaces(['common', 'analysis']),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Namespace load timeout')), 2000)) // 2秒に短縮
          ]);
        } catch (loadError) {
          console.warn('Failed to load namespaces (timeout), continuing with fallback:', loadError);
          // ネームスペースの読み込みに失敗しても続行
        }
        
        // ブラウザでデバッグできるようにwindow.i18nを設定
        if (typeof window !== 'undefined') {
          (window as any).i18n = i18n;
        }

        setIsReady(true);
      } catch (error) {
        console.warn('Failed to initialize i18n:', error);
        // エラーが発生しても表示を続ける（警告レベルに変更）
        setIsReady(true);
      }
    };

    // 全体のタイムアウトを5秒に設定
    const timeoutId = setTimeout(() => {
      console.warn('i18n initialization timeout, proceeding anyway');
      setIsReady(true);
    }, 5000);

    checkI18n().finally(() => {
      clearTimeout(timeoutId);
    });
  }, []);

  // 初期化が完了するまでローディング表示
  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <div className="text-neutral-600">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <I18nextProvider i18n={i18n}>
      {children}
    </I18nextProvider>
  );
}