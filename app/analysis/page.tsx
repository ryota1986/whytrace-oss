'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AnalysisViewV2 } from '@/components/AnalysisViewV2';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { useAutoSave, useSessionRestore } from '@/hooks/useAutoSave';

export default function AnalysisPage() {
  const router = useRouter();
  const { currentSession } = useAnalysisStoreV2();

  useSessionRestore();
  useAutoSave({
    enabled: true,
    interval: 5 * 60 * 1000,
    showNotifications: false
  });

  useEffect(() => {
    if (!currentSession) {
      router.push('/');
    }
  }, [currentSession, router]);

  if (!currentSession) {
    return null;
  }

  return <AnalysisViewV2 />;
}
