/**
 * 言語選択コンポーネント
 * ヘッダーに配置して言語を切り替える
 */

'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Globe } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

const languages = [
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
];

export function LanguageSelector() {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  
  // パスから初期ロケールを決定
  const getInitialLocale = useCallback(() => {
    if (pathname.startsWith('/en')) return 'en';
    if (pathname.startsWith('/zh')) return 'zh';
    return 'ja';
  }, [pathname]);

  const [currentLocale, setCurrentLocale] = useState(getInitialLocale);

  useEffect(() => {
    setMounted(true);
    // 現在のロケールを判定
    const locale = getInitialLocale();
    setCurrentLocale(locale);
  }, [pathname, getInitialLocale]);

  const handleLanguageChange = (locale: string) => {
    let newPath = pathname;
    
    // 現在のパスからロケール部分を除去
    let basePath = pathname;
    if (pathname.startsWith('/en')) {
      basePath = pathname.replace(/^\/en/, '') || '/';
    } else if (pathname.startsWith('/zh')) {
      basePath = pathname.replace(/^\/zh/, '') || '/';
    }
    
    // 新しいロケールに応じてパスを構築
    if (locale === 'ja') {
      // 日本語（デフォルト）はプレフィックスなし
      newPath = basePath === '/' ? '/' : basePath;
    } else if (locale === 'en') {
      // 英語にはenプレフィックス
      newPath = basePath === '/' ? '/en' : '/en' + basePath;
    } else if (locale === 'zh') {
      // 中国語にはzhプレフィックス
      newPath = basePath === '/' ? '/zh' : '/zh' + basePath;
    }
    
    // ページを移動
    router.push(newPath);
  };

  const currentLanguage = languages.find(lang => lang.code === currentLocale) || languages[0];

  if (!mounted) {
    return (
      <div className="flex items-center">
        <Select disabled>
          <SelectTrigger className="w-[140px] h-10 border-2 border-gray-300 bg-white">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-gray-600" />
              <span>日本語</span>
            </div>
          </SelectTrigger>
        </Select>
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <Select value={currentLocale} onValueChange={handleLanguageChange}>
        <SelectTrigger className="w-[140px] h-10 border-2 border-gray-300 bg-white">
          <div className="flex items-center gap-2">
            <Globe className="w-4 h-4 text-gray-600" />
            <SelectValue>
              <span className="flex items-center gap-2">
                <span>{currentLanguage.flag}</span>
                <span className="hidden sm:inline text-sm">{currentLanguage.name}</span>
              </span>
            </SelectValue>
          </div>
        </SelectTrigger>
        <SelectContent className="bg-white border-2 border-gray-300">
          {languages.map((lang) => (
            <SelectItem key={lang.code} value={lang.code} className="hover:bg-gray-100">
              <span className="flex items-center gap-2">
                <span>{lang.flag}</span>
                <span>{lang.name}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}