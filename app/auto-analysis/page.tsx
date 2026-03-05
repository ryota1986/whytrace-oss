/**
 * 自動分析専用ページ（OSS版）
 * AIによる自動生成された分析を表示
 */

'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { RotateCcw, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { logger } from '@/lib/logger';
import { GeneratingLoadingDialog } from '@/components/GeneratingLoadingDialog';

const AnalysisViewV2 = dynamic(() => import('@/components/AnalysisViewV2').then(mod => ({ default: mod.AnalysisViewV2 })), {
  loading: () => <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
  </div>,
  ssr: false,
});

function GeneratingOverlay() {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  return (
    <>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          zIndex: 9998,
        }}
      />
      <div
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 9999,
        }}
      >
        <Card className="p-6 max-w-lg w-full mx-4">
          <GeneratingLoadingDialog
            isGenerating={true}
            title="AI自動分析を実行中"
            subtitle="なぜなぜ分析ツリーを自動生成しています"
            waitTimeText="通常1-3分程度"
          />
        </Card>
      </div>
    </>
  );
}

function AutoAnalysisContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { currentSession, startNewAnalysis, setWhyTree, setCountermeasures, resetAnalysis } = useAnalysisStoreV2();

  const isGenerating = searchParams.get('generating') === 'true';

  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);

  const industry = searchParams.get('industry') || currentSession?.industry;
  const problem = searchParams.get('problem') || currentSession?.problem;
  const frameworkId = searchParams.get('frameworkId') || currentSession?.frameworkId || 'general';
  const analysisMode = searchParams.get('analysisMode') || 'why5';

  const handleRegenerate = async () => {
    if (!industry || !problem) {
      setError('分析情報が見つかりません。ホームから再度開始してください。');
      return;
    }

    setIsRegenerating(true);
    setError(null);

    try {
      resetAnalysis();
      startNewAnalysis(industry as any, problem, frameworkId as any);

      const queryParams = new URLSearchParams({
        industry,
        problem,
        frameworkId,
        analysisMode,
        generating: 'true'
      });

      sessionStorage.setItem('autoAnalysisRequest', JSON.stringify({
        industry,
        problem,
        frameworkId,
        analysisMode,
      }));

      router.replace(`/auto-analysis?${queryParams.toString()}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '再生成中にエラーが発生しました');
      setIsRegenerating(false);
    }
  };

  useEffect(() => {
    if (isProcessing) return;

    const loadOrGenerateAnalysis = async () => {
      setIsProcessing(true);

      try {
        // 既に生成済みの結果がある場合
        const savedResultStr = sessionStorage.getItem('autoAnalysisResult');
        if (savedResultStr) {
          const savedResult = JSON.parse(savedResultStr);
          startNewAnalysis(savedResult.industry as any, savedResult.problem, savedResult.frameworkId || 'general');

          if (savedResult.whyTree) {
            setWhyTree(savedResult.whyTree);
          }
          if (savedResult.countermeasures) {
            setCountermeasures(savedResult.countermeasures);
          }

          sessionStorage.removeItem('autoAnalysisResult');
          return;
        }

        // 生成中フラグがある場合
        const requestDataStr = sessionStorage.getItem('autoAnalysisRequest');
        const isGeneratingMode = searchParams.get('generating') === 'true';

        if (isGeneratingMode && requestDataStr) {
          const requestData = JSON.parse(requestDataStr);
          startNewAnalysis(requestData.industry as any, requestData.problem, requestData.frameworkId || 'general');

          // 重複実行防止
          const executionKey = `executing_${requestData.industry}_${requestData.problem}`;
          if (sessionStorage.getItem(executionKey)) {
            return;
          }
          sessionStorage.setItem(executionKey, 'true');

          try {
            const response = await fetch('/api/auto-analysis/generate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                industry: requestData.industry,
                problem: requestData.problem,
                frameworkId: requestData.frameworkId || 'general',
                analysisMode: requestData.analysisMode || 'why5',
              })
            });

            if (!response.ok) {
              throw new Error(`分析生成に失敗しました: ${response.status}`);
            }

            const result = await response.json();

            if (result.success && result.whyTree) {
              setWhyTree(result.whyTree);

              if (result.countermeasures) {
                setCountermeasures(result.countermeasures);
              }

              logger.info('Auto-analysis completed', 'AutoAnalysis');

              sessionStorage.removeItem('autoAnalysisRequest');
              const url = new URL(window.location.href);
              url.searchParams.delete('generating');
              router.replace(url.pathname + url.search);
            } else {
              throw new Error(result.error || '分析生成に失敗しました');
            }
          } catch (apiError) {
            const url = new URL(window.location.href);
            url.searchParams.delete('generating');
            router.replace(url.pathname + url.search);
            throw apiError;
          } finally {
            sessionStorage.removeItem(executionKey);
          }

          return;
        }

        // パラメータのみで生成リクエストなし
        const urlIndustry = searchParams.get('industry');
        const urlProblem = searchParams.get('problem');

        if (!urlIndustry || !urlProblem) {
          if (!currentSession || !currentSession.nodes || currentSession.nodes.length === 0) {
            setError('分析データが見つかりません。ホームから開始してください。');
          }
        }

      } catch (err) {
        logger.error('Auto analysis error', 'AutoAnalysis', { error: err });
        setError(err instanceof Error ? err.message : '分析中にエラーが発生しました');
      } finally {
        setIsProcessing(false);
      }
    };

    loadOrGenerateAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 max-w-md">
          <h2 className="text-lg font-semibold text-red-800 mb-2">エラーが発生しました</h2>
          <p className="text-sm text-red-600 mb-4">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
          >
            ホームに戻る
          </button>
        </div>
      </div>
    );
  }

  if (!currentSession && !isGenerating) {
    router.push('/');
    return null;
  }

  const isAnalysisComplete = !isGenerating && currentSession && currentSession.nodes && currentSession.nodes.length > 0;

  return (
    <>
      {isGenerating && <GeneratingOverlay />}
      <div className={isGenerating ? 'pointer-events-none opacity-50' : ''}>
        {isAnalysisComplete && (
          <div className="fixed bottom-4 right-4 z-50">
            <Button
              onClick={handleRegenerate}
              disabled={isRegenerating}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg hover:shadow-xl transition-all duration-200 px-4 py-2 rounded-full"
            >
              {isRegenerating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  再生成中...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  AIで再分析
                </>
              )}
            </Button>
          </div>
        )}
        <AnalysisViewV2 />
      </div>
    </>
  );
}

export default function AutoAnalysisPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    }>
      <AutoAnalysisContent />
    </Suspense>
  );
}
