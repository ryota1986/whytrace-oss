/**
 * モバイルデバイス検出フック
 * レスポンシブデザインとモバイル固有の機能制御
 */

'use client';

import { useState, useEffect } from 'react';

interface MobileInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTouchDevice: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isSafari: boolean;
  isChrome: boolean;
  viewportWidth: number;
  viewportHeight: number;
  orientation: 'portrait' | 'landscape';
  devicePixelRatio: number;
}

export function useMobile(): MobileInfo {
  const [mobileInfo, setMobileInfo] = useState<MobileInfo>({
    isMobile: false,
    isTablet: false,
    isDesktop: true,
    isTouchDevice: false,
    isIOS: false,
    isAndroid: false,
    isSafari: false,
    isChrome: false,
    viewportWidth: 1024,
    viewportHeight: 768,
    orientation: 'landscape',
    devicePixelRatio: 1,
  });

  useEffect(() => {
    function detectDevice(): MobileInfo {
      const userAgent = navigator.userAgent;
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      // デバイス種別の判定
      const isMobile = width <= 768;
      const isTablet = width > 768 && width <= 1024;
      const isDesktop = width > 1024;
      
      // タッチデバイスの判定
      const isTouchDevice = 'ontouchstart' in window || 
                           navigator.maxTouchPoints > 0 || 
                           (navigator as any).msMaxTouchPoints > 0;
      
      // OS判定
      const isIOS = /iPad|iPhone|iPod/.test(userAgent);
      const isAndroid = /Android/.test(userAgent);
      
      // ブラウザ判定
      const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
      const isChrome = /Chrome/.test(userAgent);
      
      // 画面向きの判定
      const orientation = width > height ? 'landscape' : 'portrait';
      
      // デバイスピクセル比
      const devicePixelRatio = window.devicePixelRatio || 1;
      
      return {
        isMobile,
        isTablet,
        isDesktop,
        isTouchDevice,
        isIOS,
        isAndroid,
        isSafari,
        isChrome,
        viewportWidth: width,
        viewportHeight: height,
        orientation,
        devicePixelRatio,
      };
    }

    // 初期設定
    setMobileInfo(detectDevice());

    // リサイズイベントリスナー
    function handleResize() {
      setMobileInfo(detectDevice());
    }

    // 画面向き変更イベントリスナー
    function handleOrientationChange() {
      // 向き変更後の寸法更新を待つ
      setTimeout(() => {
        setMobileInfo(detectDevice());
      }, 100);
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleOrientationChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleOrientationChange);
    };
  }, []);

  return mobileInfo;
}

/**
 * モバイル専用機能フック
 */
export function useMobileFeatures() {
  const mobileInfo = useMobile();

  // ハプティックフィードバック（振動）
  const vibrate = (pattern: number | number[] = 50) => {
    if ('vibrate' in navigator && mobileInfo.isTouchDevice) {
      navigator.vibrate(pattern);
    }
  };

  // デバイス向きロック（対応ブラウザのみ）
  const lockOrientation = async (orientation: string) => {
    if ('orientation' in screen && 'lock' in (screen as any).orientation) {
      try {
        await (screen as any).orientation.lock(orientation);
        return true;
      } catch (error) {
        console.warn('画面向きロックに失敗:', error);
        return false;
      }
    }
    return false;
  };

  // 向きロック解除
  const unlockOrientation = () => {
    if ('orientation' in screen && 'unlock' in (screen as any).orientation) {
      (screen as any).orientation.unlock();
    }
  };

  // Wake Lock（画面オフ防止）
  const keepScreenOn = async () => {
    if ('wakeLock' in navigator) {
      try {
        const wakeLock = await (navigator as any).wakeLock.request('screen');
        return wakeLock;
      } catch (error) {
        console.warn('Wake Lock失敗:', error);
        return null;
      }
    }
    return null;
  };

  // フルスクリーンモード
  const requestFullscreen = async () => {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        return true;
      }
    } catch (error) {
      console.warn('フルスクリーン失敗:', error);
    }
    return false;
  };

  const exitFullscreen = async () => {
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
        return true;
      }
    } catch (error) {
      console.warn('フルスクリーン終了失敗:', error);
    }
    return false;
  };

  // ネットワーク状態の監視
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    function handleOnline() {
      setIsOnline(true);
    }

    function handleOffline() {
      setIsOnline(false);
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return {
    ...mobileInfo,
    isOnline,
    vibrate,
    lockOrientation,
    unlockOrientation,
    keepScreenOn,
    requestFullscreen,
    exitFullscreen,
  };
}