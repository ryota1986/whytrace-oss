'use client';

import Image, { ImageProps } from 'next/image';
import { useState } from 'react';

interface OptimizedImageProps extends Omit<ImageProps, 'src'> {
  /** 画像の基本パス (拡張子なし) */
  basePath: string;
  /** 元画像のパス (フォールバック用) */
  fallbackSrc: string;
  /** 最大表示幅 */
  maxWidth?: number;
  /** 画像の説明 (アクセシビリティ) */
  alt: string;
  /** 優先読み込み */
  priority?: boolean;
  /** プレースホルダー表示 */
  placeholder?: 'blur' | 'empty';
  /** ブラー用データURL */
  blurDataURL?: string;
}

/**
 * 最適化された画像コンポーネント
 * 
 * 機能:
 * - WebP/AVIF対応のピクチャー要素生成
 * - レスポンシブサイズ自動選択
 * - フォールバック画像対応
 * - 遅延読み込み対応
 * 
 * @example
 * <OptimizedImage
 *   basePath="/images/optimized/hero-illustration"
 *   fallbackSrc="/images/hero-illustration.png"
 *   alt="ヒーロー画像"
 *   width={1280}
 *   height={853}
 *   priority
 * />
 */
export function OptimizedImage({
  basePath,
  fallbackSrc,
  maxWidth = 1920,
  alt,
  width,
  height,
  priority = false,
  placeholder = 'blur',
  blurDataURL,
  className,
  style,
  ...props
}: OptimizedImageProps) {
  const [imageError, setImageError] = useState(false);
  const [formatError, setFormatError] = useState<Set<string>>(new Set());

  // レスポンシブサイズの定義
  const responsiveSizes = [480, 640, 768, 1024, 1280, 1600, 1920, 2560];
  
  // 最大幅以下のサイズを取得
  const availableSizes = responsiveSizes.filter(size => size <= maxWidth);
  
  // ソースセットの生成
  const generateSrcSet = (format: 'webp' | 'avif') => {
    if (formatError.has(format)) return '';
    
    return availableSizes
      .map(size => `${basePath}-${size}w.${format} ${size}w`)
      .join(', ');
  };

  // サイズ属性の生成
  const generateSizes = () => {
    return [
      '(max-width: 480px) 480px',
      '(max-width: 640px) 640px', 
      '(max-width: 768px) 768px',
      '(max-width: 1024px) 1024px',
      '(max-width: 1280px) 1280px',
      '(max-width: 1600px) 1600px',
      '(max-width: 1920px) 1920px',
      '100vw'
    ].join(', ');
  };

  // フォーマットエラーハンドラー
  const handleFormatError = (format: string) => {
    setFormatError(prev => new Set([...prev, format]));
  };

  // メインエラーハンドラー
  const handleMainError = () => {
    setImageError(true);
  };

  // エラー時のフォールバック
  if (imageError) {
    return (
      <Image
        src={fallbackSrc}
        alt={alt}
        width={width}
        height={height}
        priority={priority}
        placeholder={placeholder}
        blurDataURL={blurDataURL}
        className={className}
        style={style}
        onError={() => console.warn(`Failed to load fallback image: ${fallbackSrc}`)}
        {...props}
      />
    );
  }

  // モダンブラウザ用のpicture要素
  if (typeof window !== 'undefined') {
    return (
      <picture className={className} style={style}>
        {/* AVIF対応 (最高効率) */}
        {!formatError.has('avif') && (
          <source
            srcSet={generateSrcSet('avif')}
            sizes={generateSizes()}
            type="image/avif"
            onError={() => handleFormatError('avif')}
          />
        )}
        
        {/* WebP対応 (広範囲サポート) */}
        {!formatError.has('webp') && (
          <source
            srcSet={generateSrcSet('webp')}
            sizes={generateSizes()}
            type="image/webp"
            onError={() => handleFormatError('webp')}
          />
        )}
        
        {/* フォールバック画像 */}
        <Image
          src={fallbackSrc}
          alt={alt}
          width={width}
          height={height}
          priority={priority}
          placeholder={placeholder}
          blurDataURL={blurDataURL}
          onError={handleMainError}
          {...props}
        />
      </picture>
    );
  }

  // SSR用のフォールバック
  return (
    <Image
      src={fallbackSrc}
      alt={alt}
      width={width}
      height={height}
      priority={priority}
      placeholder={placeholder}
      blurDataURL={blurDataURL}
      className={className}
      style={style}
      onError={handleMainError}
      {...props}
    />
  );
}

/**
 * レスポンシブ画像用のユーティリティ関数
 */
export const imageUtils = {
  /**
   * 最適化された画像のパスを生成
   */
  getOptimizedPath: (baseName: string, size: number, format: 'webp' | 'avif') => {
    return `/images/optimized/${baseName}-${size}w.${format}`;
  },

  /**
   * 利用可能なサイズを取得
   */
  getAvailableSizes: (maxWidth: number) => {
    const allSizes = [480, 640, 768, 1024, 1280, 1600, 1920, 2560];
    return allSizes.filter(size => size <= maxWidth);
  },

  /**
   * デバイス用最適サイズを計算
   */
  getOptimalSize: (deviceWidth: number, pixelRatio: number = 1) => {
    const targetWidth = deviceWidth * pixelRatio;
    const sizes = [480, 640, 768, 1024, 1280, 1600, 1920, 2560];
    
    return sizes.find(size => size >= targetWidth) || sizes[sizes.length - 1];
  }
};

export default OptimizedImage;