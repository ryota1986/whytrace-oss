/**
 * 分析ビュー V2
 * 新しい操作フローに対応した分析画面
 */

'use client';

import React, { useEffect, useCallback, useState, useRef, useMemo, memo } from 'react';
import { flushSync } from 'react-dom';
import dynamic from 'next/dynamic';
import { useTranslation } from 'react-i18next';
import i18n from 'i18next';
import {
  Node,
  Edge,
  Controls,
  Background,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  ConnectionMode,
  useReactFlow,
  ReactFlowProvider,
  NodeTypes,
} from 'reactflow';
import 'reactflow/dist/style.css';

// React FlowをSSR無効で動的インポート
const ReactFlow = dynamic(
  () => import('reactflow').then((mod) => mod.default),
  { ssr: false }
);
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
// 重要コンポーネントを動的インポートで最適化
const WhyNodeComponentV2 = dynamic(() => import('./WhyNodeComponentV2').then(mod => ({ default: mod.WhyNodeComponentV2 })), {
  loading: () => <div className="animate-pulse bg-gray-200 rounded h-20"></div>,
  ssr: false,
});

// Force component reload by adding a timestamp comment
// Updated: 2024-08-05 19:35


const UserCandidateInput = dynamic(() => import('./UserCandidateInput').then(mod => ({ default: mod.UserCandidateInput })), {
  loading: () => <div className="animate-pulse bg-gray-200 rounded h-12"></div>,
  ssr: false,
});

const CountermeasureDisplay = dynamic(() => import('./CountermeasureDisplay').then(mod => ({ default: mod.CountermeasureDisplay })), {
  loading: () => <div className="animate-pulse bg-gray-200 rounded h-32"></div>,
  ssr: false,
});

const GeneratingLoadingDialog = dynamic(() => import('./GeneratingLoadingDialog').then(mod => ({ default: mod.GeneratingLoadingDialog })), {
  loading: () => <div className="animate-pulse bg-gray-200 rounded h-48"></div>,
  ssr: false,
});
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Checkbox } from './ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Alert, AlertDescription } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Undo2,
  Redo2,
  Sparkles,
  RefreshCcw,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Layers,
  Shield,
  ShieldOff,
  Plus,
  Target,
  HelpCircle,
  Info,
  Download,
  FileText,
  Home,
  GitBranch,
  AlignCenter
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CountermeasurePackage, WhyNode, CauseCategory } from '@/types';
import { getPrivacyRecommendations } from '@/lib/privacy';
import { getPerspectiveTemplate, getTranslatedPerspectiveTemplate } from '@/lib/perspectives';
import { CountermeasureData } from '@/lib/pdfExport';
import { exportToMermaidPDF } from '@/lib/mermaidPdfExportV2';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { mapApiCountermeasurePackage } from '@/lib/apiMapper';
import { HelpButton, TutorialGuide } from './TutorialGuide';
import { useTutorial } from '@/hooks/useTutorial';
import { logger } from '@/lib/logger';
import { getCategoryColorClasses, getCategoryDisplayLabel } from '@/lib/frameworks';

// Static depth limit for OSS version
const DEPTH_LIMIT = 8;

// Create context to pass generateCountermeasures function
const AnalysisViewContext = React.createContext<{ generateCountermeasures: (node: any) => void } | null>(null);

// カスタムノードコンポーネントをファイルのトップレベルで定義
// React.memoでラップして不要な再レンダリングを防ぐ
const WhyNodeWithCountermeasures = React.memo((props: any) => {
  const analysisView = React.useContext(AnalysisViewContext);
  return <WhyNodeComponentV2 {...props} onGenerateCountermeasures={analysisView?.generateCountermeasures} />;
});
// デバッグしやすいように表示名を設定
WhyNodeWithCountermeasures.displayName = 'WhyNodeWithCountermeasures';

// nodeTypesオブジェクトもトップレベルで定義（静的に）
const nodeTypes: NodeTypes = {
  whyNode: WhyNodeWithCountermeasures,
  default: WhyNodeWithCountermeasures,
};

// Inner component that uses useReactFlow
function AnalysisViewV2Inner({ locale = 'ja' }: { locale?: 'ja' | 'en' | 'zh' }) {
  const { fitView } = useReactFlow();
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const {
    openTutorial,
    isTutorialOpen,
    closeTutorial,
    completeTutorial,
    skipTutorial
  } = useTutorial();
  const {
    currentSession,
    currentCandidates,
    isLoading,
    error,
    privacyProtectionEnabled,
    togglePrivacyProtection,
    layoutMode,
    toggleLayoutMode,
    setActiveNode,
    expandNode,
    addNodesFromCandidates,
    autoGenerate,
    undo,
    redo,
    saveSession,
    loadSession,
    completeAnalysis,
    setNodeCountermeasureFlag,
    resetAnalysis,
  } = useAnalysisStoreV2();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [showCountermeasures, setShowCountermeasures] = useState(false);
  const [selectedNodeForCountermeasures, setSelectedNodeForCountermeasures] = useState<WhyNode | null>(null);
  const [countermeasurePackage, setCountermeasurePackage] = useState<CountermeasurePackage | null>(null);
  const [showPerspectiveHelp, setShowPerspectiveHelp] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isGeneratingCountermeasures, setIsGeneratingCountermeasures] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [currentGeneratingNode, setCurrentGeneratingNode] = useState<string>('');
  const [hasGeneratedCountermeasures, setHasGeneratedCountermeasures] = useState(false);
  const [countermeasureDataStore, setCountermeasureDataStore] = useState<Map<string, CountermeasureData>>(new Map());
  // フル対策パッケージストア（rationale付きデータ）
  const [countermeasurePackageStore, setCountermeasurePackageStore] = useState<Map<string, CountermeasurePackage>>(new Map());
  const [showHomeConfirmDialog, setShowHomeConfirmDialog] = useState(false);
  const [showRegenerateConfirmDialog, setShowRegenerateConfirmDialog] = useState(false);

  // 新しい分析を開始（事例入力画面に戻る）
  const startNewAnalysis = useCallback(() => {
    // カスタム確認ダイアログを表示
    setShowHomeConfirmDialog(true);
  }, []);

  // start-v2画面への動的パス生成
  const getStartV2Path = useCallback(() => {
    if (locale === 'en') return '/en/start-v2';
    if (locale === 'zh') return '/zh/start-v2';
    return '/start-v2'; // 日本語はデフォルト
  }, [locale]);

  // ホーム確認ダイアログの処理
  const handleHomeConfirm = useCallback(() => {
    setShowHomeConfirmDialog(false);
    // 分析データをリセット
    resetAnalysis();
    // start-v2ページに戻る（言語対応）
    router.push(getStartV2Path());
  }, [resetAnalysis, router, getStartV2Path]);

  // 再生成ボタンのクリック処理
  const handleShowRegenerateConfirm = useCallback(() => {
    setShowRegenerateConfirmDialog(true);
  }, []);

  // 再生成確認ダイアログの処理
  const handleRegenerateConfirm = useCallback(async () => {
    setShowRegenerateConfirmDialog(false);

    // 現在のセッションを保存
    const sessionId = await saveSession(true);

    if (currentSession) {
      // 再分析用のデータをsessionStorageに保存
      sessionStorage.setItem('reanalyzeData', JSON.stringify({
        industry: currentSession.industry,
        problem: currentSession.problem,
        framework: currentSession.frameworkId || 'basic'
      }));
    }

    // start-v2ページに戻る（言語対応）
    router.push(getStartV2Path());
  }, [saveSession, currentSession, router, getStartV2Path]);

  // localStorage簡易読み込み機能
  const loadFromLocalStorage = useCallback(async () => {
    try {
      // IndexedDB（localforage）から履歴を取得
      const localforage = (await import('localforage')).default;
      const sessionHistory = (await localforage.getItem<string[]>('sessionHistory')) || [];

      if (sessionHistory.length === 0) {
        alert(t('analysis.alerts.no_saved_session'));
        return;
      }

      // 最新のセッションを選択（複数ある場合は選択UIを表示）
      let selectedSessionId: string;
      if (sessionHistory.length === 1) {
        selectedSessionId = sessionHistory[0];
      } else {
        // 各セッションの詳細を取得して選択肢を作成
        const sessionList = await Promise.all(
          sessionHistory.map(async (sessionId) => {
            try {
              const sessionData = await localforage.getItem(sessionId);
              const parsed = sessionData as any;
              const problemText = parsed?.problem ? parsed.problem.slice(0, 30) : t('analysis:ui.no_data');
              const saveTime = parsed?.lastSavedAt ? new Date(parsed.lastSavedAt).toLocaleString() : t('analysis:ui.unknown');
              return `${problemText} (${saveTime})`;
            } catch {
              return `${t('session.load_error')} (${sessionId})`;
            }
          })
        );

        const choice = prompt(`${t('analysis:ui.select_session_to_load')}:\n${sessionList.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\n${t('analysis:ui.enter_number')}`);
        const index = parseInt(choice || '1') - 1;

        if (index < 0 || index >= sessionHistory.length) {
          alert(t('analysis.alerts.invalid_selection'));
          return;
        }
        selectedSessionId = sessionHistory[index];
      }

      // セッションを読み込み
      const sessionData = await localforage.getItem(selectedSessionId);
      if (!sessionData) {
        alert(t('analysis.alerts.session_load_failed'));
        return;
      }

      // セッションIDを使用してストアのloadSessionを呼び出し
      await loadSession(selectedSessionId);
      alert(t('session.session_loaded', { id: selectedSessionId }));

    } catch (error) {
      logger.error('Load error', 'AnalysisView', { error });
      alert(t('analysis.alerts.load_error') + (error as Error).message);
    }
  }, [loadSession, t]);

  // nodeTypesは既にトップレベルで定義済み

  // カスタムイベントリスナーを追加（対策データのストア保存用）
  useEffect(() => {
    const handleStoreCountermeasure = (event: CustomEvent) => {
      const { nodeId, countermeasures } = event.detail;
      logger.debug('Storing countermeasure for node', 'AnalysisView', { nodeId, countermeasures });

      setCountermeasurePackageStore(prev => {
        const newMap = new Map(prev);
        newMap.set(nodeId, countermeasures);
        return newMap;
      });
    };

    window.addEventListener('storeCountermeasure', handleStoreCountermeasure as EventListener);

    return () => {
      window.removeEventListener('storeCountermeasure', handleStoreCountermeasure as EventListener);
    };
  }, []);

  // 言語設定の初期化
  useEffect(() => {
    if (locale && i18n.language !== locale) {
      i18n.changeLanguage(locale);
    }
  }, [locale, i18n]);

  // セッションの変更を反映
  useEffect(() => {
    if (currentSession) {
      setNodes(currentSession.nodes.map((node, index) => {
        // プライバシー保護設定に応じてラベルを調整
        let displayLabel = node.data.label;
        if (privacyProtectionEnabled) {
          const { checkPrivacy } = require('@/lib/privacy');
          const privacyResult = checkPrivacy(node.data.label);
          if (privacyResult.hasPrivacyRisk) {
            displayLabel = privacyResult.maskedText;
          }
        }

        return {
          ...node,
          type: 'whyNode', // 明示的にwhyNodeタイプを設定
          data: {
            ...node.data,
            label: displayLabel
          }
        } as Node;
      }));
      setEdges(currentSession.edges);

      // ノードが増えたときに自動フィット（パディングを増やしてより見やすく）
      // 自動分析で多数のノードが追加される場合に備えて、複数回のfitViewを実行
      if (currentSession.nodes.length > 1) {
        // requestAnimationFrameを使用してDOMの更新を待つ
        requestAnimationFrame(() => {
          // 初回: 500ms後（React Flowのレイアウト完了を待つ）
          setTimeout(() => {
            fitView({ padding: 0.3, duration: 600 });
          }, 500);

          // 確実にフィットするよう、追加で1200ms後にも実行（大規模ツリー対応）
          setTimeout(() => {
            fitView({ padding: 0.3, duration: 400 });
          }, 1200);

          // 最終確認として2秒後にも実行
          setTimeout(() => {
            fitView({ padding: 0.3, duration: 300 });
          }, 2000);
        });
      }
    }
  }, [currentSession, privacyProtectionEnabled, setNodes, setEdges, fitView]);

  // 候補の選択/解除
  const toggleCandidate = (candidateId: string) => {
    setSelectedCandidates(prev =>
      prev.includes(candidateId)
        ? prev.filter(id => id !== candidateId)
        : [...prev, candidateId]
    );
  };

  // 選択した候補を追加
  const handleAddCandidates = () => {
    if (selectedCandidates.length > 0) {
      // 現在の最大深度を取得
      const currentDepth = stats.maxDepth;

      // 深度制限チェック
      if (currentDepth >= DEPTH_LIMIT) {
        alert(`深さの上限(${DEPTH_LIMIT})に達しています。`);
        return;
      }

      addNodesFromCandidates(selectedCandidates);
      setSelectedCandidates([]);
      // ノード追加後に自動フィット（パディングを増やしてより見やすく）
      setTimeout(() => {
        fitView({ padding: 0.3, duration: 800 });
      }, 100);
    }
  };

  // 対策パッケージを生成または表示（startTransitionでSuspense警告を回避）
  const generateCountermeasures = async (nodeInfo: any, forceRegenerate: boolean = false) => {
    const node = nodeInfo.data ? nodeInfo : nodeInfo; // WhyNode形式に統一
    const displayOnly = nodeInfo.displayOnly || false;

    setSelectedNodeForCountermeasures(node);
    setShowCountermeasures(true);

    // 自動分析で生成された対策データがnode.dataに直接保存されている場合
    if (displayOnly && !forceRegenerate && node.data?.countermeasures) {
      const autoGenCountermeasures = node.data.countermeasures;
      logger.debug('Found auto-generated countermeasures in node data', 'AnalysisView', {
        nodeId: node.id,
        shortTermCount: autoGenCountermeasures?.shortTerm?.length,
        midTermCount: autoGenCountermeasures?.midTerm?.length,
        longTermCount: autoGenCountermeasures?.longTerm?.length,
        preventionCount: autoGenCountermeasures?.prevention?.length
      });

      // 自動分析形式 → CountermeasurePackage形式に変換
      const packageData: CountermeasurePackage = {
        id: `countermeasure-auto-${node.id}`,
        nodeId: node.id,
        category: (node.data.category || 'technical') as CauseCategory,
        shortTerm: Array.isArray(autoGenCountermeasures.shortTerm) ?
          autoGenCountermeasures.shortTerm.map((text: string, index: number) => ({
            id: `short-${index}`,
            description: text,
            priority: 'high' as const,
            estimatedDays: 7,
            requiredResources: [],
            expectedEffect: '',
            kpi: ''
          })) : [],
        mediumTerm: Array.isArray(autoGenCountermeasures.midTerm) ?
          autoGenCountermeasures.midTerm.map((text: string, index: number) => ({
            id: `medium-${index}`,
            description: text,
            priority: 'medium' as const,
            estimatedDays: 90,
            requiredResources: [],
            expectedEffect: '',
            kpi: ''
          })) : [],
        longTerm: Array.isArray(autoGenCountermeasures.longTerm) ?
          autoGenCountermeasures.longTerm.map((text: string, index: number) => ({
            id: `long-${index}`,
            description: text,
            priority: 'low' as const,
            estimatedDays: 365,
            requiredResources: [],
            expectedEffect: '',
            kpi: ''
          })) : [],
        preventive: Array.isArray(autoGenCountermeasures.prevention) ?
          autoGenCountermeasures.prevention.map((text: string, index: number) => ({
            id: `preventive-${index}`,
            description: text,
            priority: 'high' as const,
            estimatedDays: 0,
            requiredResources: [],
            expectedEffect: '',
            kpi: ''
          })) : [],
        monitoring: {
          frequency: 'monthly' as const,
          metrics: [],
          thresholds: [],
          reviewCycle: 30
        }
      };

      // 有効なデータがあれば表示
      const hasValidData = (
        (Array.isArray(packageData.shortTerm) && packageData.shortTerm.length > 0) ||
        (Array.isArray(packageData.mediumTerm) && packageData.mediumTerm.length > 0) ||
        (Array.isArray(packageData.longTerm) && packageData.longTerm.length > 0) ||
        (Array.isArray(packageData.preventive) && packageData.preventive.length > 0)
      );

      if (hasValidData) {
        logger.debug('Using auto-generated countermeasures from node data', 'AnalysisView', {
          nodeId: node.id,
          shortTermCount: packageData.shortTerm?.length,
          mediumTermCount: packageData.mediumTerm?.length,
          longTermCount: packageData.longTerm?.length,
          preventiveCount: packageData.preventive?.length
        });
        setCountermeasurePackage(packageData);
        return;
      }
    }

    // 既存の対策データがある場合はそれを表示（forceRegenerateが指定されていない場合のみ）
    if (displayOnly && !forceRegenerate && countermeasurePackageStore.has(node.id)) {
      const existingPackage = countermeasurePackageStore.get(node.id);
      logger.debug('Found existing package in store with rationale', 'AnalysisView', {
        nodeId: node.id,
        shortTermCount: existingPackage?.shortTerm?.length,
        mediumTermCount: existingPackage?.mediumTerm?.length,
        longTermCount: existingPackage?.longTerm?.length,
        preventiveCount: existingPackage?.preventive?.length
      });

      if (existingPackage && (
        (Array.isArray(existingPackage.shortTerm) && existingPackage.shortTerm.length > 0) ||
        (Array.isArray(existingPackage.mediumTerm) && existingPackage.mediumTerm.length > 0) ||
        (Array.isArray(existingPackage.longTerm) && existingPackage.longTerm.length > 0) ||
        (Array.isArray(existingPackage.preventive) && existingPackage.preventive.length > 0)
      )) {
        logger.debug('Using existing countermeasure package for display', 'AnalysisView', { nodeId: node.id });
        setCountermeasurePackage(existingPackage);
        return;
      } else {
        logger.debug('Existing package is empty, will generate new countermeasures', 'AnalysisView', { nodeId: node.id });
        setCountermeasurePackageStore(prev => {
          const newMap = new Map(prev);
          newMap.delete(node.id);
          return newMap;
        });
      }
    } else if (displayOnly && !forceRegenerate && countermeasureDataStore.has(node.id)) {
      const existingData = countermeasureDataStore.get(node.id);
      logger.debug('Found existing data in store', 'AnalysisView', {
        nodeId: node.id,
        shortTermCount: existingData?.shortTerm?.length,
        mediumTermCount: existingData?.mediumTerm?.length,
        longTermCount: existingData?.longTerm?.length
      });

      // 既存データが空の場合は新しく生成する
      const hasValidData = existingData && (
        (Array.isArray(existingData.shortTerm) && existingData.shortTerm.length > 0) ||
        (Array.isArray(existingData.mediumTerm) && existingData.mediumTerm.length > 0) ||
        (Array.isArray(existingData.longTerm) && existingData.longTerm.length > 0) ||
        (Array.isArray(existingData.riskFactors) && existingData.riskFactors.length > 0)
      );

      if (existingData && hasValidData) {
        // 既存データを CountermeasurePackage 形式に変換（Immutableな新しいオブジェクトとして）
        const packageData: CountermeasurePackage = {
          id: `countermeasure-${existingData.nodeId}`,
          nodeId: existingData.nodeId,
          category: (node.data.category || 'technical') as CauseCategory,
          shortTerm: Array.isArray(existingData.shortTerm) ?
            existingData.shortTerm.map((text, index) => ({
              id: `short-${index}`,
              description: text,
              priority: 'medium' as const,
              estimatedDays: 30,
              requiredResources: [],
              expectedEffect: '',
              kpi: ''
            })) : [],
          mediumTerm: Array.isArray(existingData.mediumTerm) ?
            existingData.mediumTerm.map((text, index) => ({
              id: `medium-${index}`,
              description: text,
              priority: 'medium' as const,
              estimatedDays: 180,
              requiredResources: [],
              expectedEffect: '',
              kpi: ''
            })) : [],
          longTerm: Array.isArray(existingData.longTerm) ?
            existingData.longTerm.map((text, index) => ({
              id: `long-${index}`,
              description: text,
              priority: 'low' as const,
              estimatedDays: 365,
              requiredResources: [],
              expectedEffect: '',
              kpi: ''
            })) : [],
          preventive: Array.isArray(existingData.riskFactors) ?
            existingData.riskFactors.map((text, index) => ({
              id: `preventive-${index}`,
              description: text,
              priority: 'high' as const,
              estimatedDays: 0,
              requiredResources: [],
              expectedEffect: '',
              kpi: ''
            })) : [],
          monitoring: {
            frequency: 'monthly' as const,
            metrics: Array.isArray(existingData.successMetrics) ? [...existingData.successMetrics] : [],
            thresholds: [],
            reviewCycle: 30
          }
        };

        // デバッグログ追加
        logger.debug('Existing data converted to package', 'AnalysisView', {
          nodeId: packageData.nodeId,
          shortTermType: Array.isArray(packageData.shortTerm),
          shortTermLength: packageData.shortTerm?.length
        });

        setCountermeasurePackage(packageData);
        return;
      } else {
        logger.debug('Existing data is empty, will generate new countermeasures', 'AnalysisView', { nodeId: node.id });
        // 空データを削除して新しく生成する
        setCountermeasureDataStore(prev => {
          const newMap = new Map(prev);
          newMap.delete(node.id);
          return newMap;
        });
      }
    }

    logger.debug('Starting countermeasure generation', 'AnalysisView', {
      nodeId: node.id,
      nodeLabel: node.data.label,
      forceRegenerate,
      displayOnly,
      hasExistingData: countermeasureDataStore.has(node.id)
    });

    setIsGeneratingCountermeasures(true);
    setGenerationProgress(0);
    setCurrentGeneratingNode(node.data.label);

    // startTransitionを削除して直接非同期処理を実行（flushSyncを有効にするため）
    (async () => {
      try {
        // プログレス更新: 初期化（flushSyncで即座に反映）
        await new Promise(resolve => {
          flushSync(() => {
            setGenerationProgress(5);
            setCurrentGeneratingNode(t('analysis:ui.preparing_analysis_info'));
          });
          setTimeout(resolve, 100); // UIが更新される時間を確保
        });

        // ノードまでのパスを取得
        const path: string[] = [];
        let current: WhyNode | undefined = node;
        while (current && currentSession) {
          path.unshift(current.data.label);
          current = currentSession.nodes.find(n => n.id === current?.data.parentId);
        }

        // プログレス更新: パス解析完了（flushSyncで即座に反映）
        await new Promise(resolve => {
          flushSync(() => {
            setGenerationProgress(15);
            setCurrentGeneratingNode(t('analysis:ui.analyzing_cause_path'));
          });
          setTimeout(resolve, 300);
        });

        // プログレス更新: API呼び出し開始（flushSyncで即座に反映）
        await new Promise(resolve => {
          flushSync(() => {
            setGenerationProgress(25);
            setCurrentGeneratingNode(t('analysis:ui.generating_countermeasures') + ` (${node.data.label})`);
          });
          setTimeout(resolve, 100);
        });

        const response = await fetch('/api/generate-countermeasures', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              industry: currentSession?.industry,
              problem: currentSession?.problem,
              node,
              causePath: path,
              language: i18n.language || 'ja', // 現在の言語設定を追加
              forceRegenerate, // テスト用のキャッシュ回避フラグ
            }),
          });

          // プログレス更新: API応答受信（flushSyncで即座に反映）
          await new Promise(resolve => {
            flushSync(() => {
              setGenerationProgress(60);
              setCurrentGeneratingNode(t('analysis:ui.receiving_countermeasure_data'));
            });
            setTimeout(resolve, 100);
          });

          if (response.ok) {
            const data = await response.json();

            // デバッグ: APIレスポンスを確認
            logger.debug('API Response received', 'AnalysisView', {
              shortTermType: Array.isArray(data.shortTerm),
              shortTermLength: data.shortTerm?.length,
              dataKeys: Object.keys(data)
            });

            // プログレス更新: 短期対策処理（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(70);
                setCurrentGeneratingNode(t('analysis_flow.processing_stage.short_term'));
              });
              setTimeout(resolve, 500);
            });

            // プログレス更新: 中期対策処理（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(75);
                setCurrentGeneratingNode(t('analysis_flow.processing_stage.medium_term'));
              });
              setTimeout(resolve, 500);
            });

            // プログレス更新: 長期対策処理（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(80);
                setCurrentGeneratingNode(t('analysis_flow.processing_stage.long_term'));
              });
              setTimeout(resolve, 500);
            });

            // プログレス更新: 予防策処理（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(85);
                setCurrentGeneratingNode(t('analysis_flow.processing_stage.preventive'));
              });
              setTimeout(resolve, 500);
            });

            // プログレス更新: データ構造化（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(90);
                setCurrentGeneratingNode(t('analysis:ui.structuring_countermeasure_data'));
              });
              setTimeout(resolve, 100);
            });

            // APIレスポンスを型安全なCountermeasurePackageに変換
            // APIから返されるcountermeasurePackageは既に正しい形式なので、直接使用
            logger.debug('Raw API Response', 'AnalysisView', {
              hasCountermeasurePackage: !!data.countermeasurePackage,
              countermeasurePackageType: typeof data.countermeasurePackage,
              responseKeys: Object.keys(data)
            });

            let newCountermeasurePackage;
            if (data.countermeasurePackage) {
              logger.debug('Using direct countermeasurePackage', 'AnalysisView');
              newCountermeasurePackage = data.countermeasurePackage;
            } else {
              logger.debug('Fallback to mapApiCountermeasurePackage', 'AnalysisView');
              newCountermeasurePackage = mapApiCountermeasurePackage(data, node.id);
            }

            logger.debug('Final countermeasure package', 'AnalysisView', {
              shortTermExists: !!newCountermeasurePackage?.shortTerm,
              shortTermType: typeof newCountermeasurePackage?.shortTerm,
              shortTermLength: newCountermeasurePackage?.shortTerm?.length,
              allKeys: Object.keys(newCountermeasurePackage || {})
            });

            // デバッグデータを保存（デバッグ機能が有効な場合のみ）
            if (data.debugData) {
              logger.debug('Debug data available', 'AnalysisView', { debugData: data.debugData });
              // デバッグデータをstorageに保存
              if (typeof window !== 'undefined') {
                const { saveDebugToStorage } = await import('@/lib/debugExport');
                saveDebugToStorage(data.debugData);
              }
            }

            // デバッグ: Store更新前のデータ確認
            logger.debug('Setting to store', 'AnalysisView', {
              nodeId: node.id,
              shortTermType: Array.isArray(newCountermeasurePackage.shortTerm),
              shortTermLength: newCountermeasurePackage.shortTerm?.length
            });

            setCountermeasurePackage(newCountermeasurePackage);
            setHasGeneratedCountermeasures(true);

            // フル対策パッケージをストアに保存（rationale付きデータ）
            setCountermeasurePackageStore(prev => {
              const newMap = new Map(prev);
              newMap.set(node.id, newCountermeasurePackage);
              return newMap;
            });

            // 対策データを保存（Immutableな新しいMapとして作成）
            const countermeasureData: CountermeasureData = {
              nodeId: node.id,
              nodeName: node.data.label,
              depth: node.data.depth,
              shortTerm: Array.isArray(newCountermeasurePackage.shortTerm) ?
                newCountermeasurePackage.shortTerm.map((m: any) => m.description) : [],
              mediumTerm: Array.isArray(newCountermeasurePackage.mediumTerm) ?
                newCountermeasurePackage.mediumTerm.map((m: any) => m.description) : [],
              longTerm: Array.isArray(newCountermeasurePackage.longTerm) ?
                newCountermeasurePackage.longTerm.map((m: any) => m.description) : [],
              riskFactors: Array.isArray(newCountermeasurePackage.preventive) ?
                newCountermeasurePackage.preventive.map((m: any) => m.description) : [],
              successMetrics: Array.isArray(newCountermeasurePackage.monitoring?.metrics) ?
                [...newCountermeasurePackage.monitoring.metrics] : []
            };

            logger.debug('Saving countermeasure data to store', 'AnalysisView', {
              nodeId: countermeasureData.nodeId,
              shortTermCount: countermeasureData.shortTerm.length,
              mediumTermCount: countermeasureData.mediumTerm.length,
              longTermCount: countermeasureData.longTerm.length
            });

            // Immutableな新しいMapを作成
            setCountermeasureDataStore(prev => {
              const newMap = new Map(prev);
              newMap.set(node.id, countermeasureData);
              return newMap;
            });

            // 対策生成完了フラグを設定
            setNodeCountermeasureFlag(node.id, true);

            // プログレス更新: ストア保存完了（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(95);
                setCurrentGeneratingNode(t('analysis_flow.processing_stage.saving'));
              });
              setTimeout(resolve, 200);
            });

            // プログレス更新: 100%（flushSyncで即座に反映）
            await new Promise(resolve => {
              flushSync(() => {
                setGenerationProgress(100);
                setCurrentGeneratingNode(t('analysis:ui.countermeasure_generation_complete'));
              });
              setTimeout(resolve, 500);
            });

            // 表示を更新
            setShowCountermeasures(true);
          }
        } catch (error) {
          logger.error('Failed to generate countermeasures', 'AnalysisView', { error });
        } finally {
          setTimeout(() => {
            setIsGeneratingCountermeasures(false);
            setGenerationProgress(0);
            setCurrentGeneratingNode('');
          }, 500);
        }
      })();
  };

  // 並列処理によるバッチ対策生成（GPT-5推奨の堅牢な実装）
  const generateCountermeasuresForAllTerminals = async () => {
    if (!currentSession) return;

    // 全ての末端ノードを取得
    const terminalNodes = currentSession.nodes.filter(n => n.data.isTerminal);
    if (terminalNodes.length === 0) return;

    setIsGeneratingCountermeasures(true);
    setGenerationProgress(0);

    try {
      // 既存データをチェックし、新規生成が必要なノードをフィルタリング
      const nodesToGenerate = terminalNodes.filter(node => {
        const existingPackage = countermeasurePackageStore.get(node.id);
        const existingData = countermeasureDataStore.get(node.id);

        const hasValidPackage = existingPackage && (
          (Array.isArray(existingPackage.shortTerm) && existingPackage.shortTerm.length > 0) ||
          (Array.isArray(existingPackage.mediumTerm) && existingPackage.mediumTerm.length > 0) ||
          (Array.isArray(existingPackage.longTerm) && existingPackage.longTerm.length > 0) ||
          (Array.isArray(existingPackage.preventive) && existingPackage.preventive.length > 0)
        );

        const hasValidData = existingData && (
          (Array.isArray(existingData.shortTerm) && existingData.shortTerm.length > 0) ||
          (Array.isArray(existingData.mediumTerm) && existingData.mediumTerm.length > 0) ||
          (Array.isArray(existingData.longTerm) && existingData.longTerm.length > 0) ||
          (Array.isArray(existingData.riskFactors) && existingData.riskFactors.length > 0)
        );

        if (hasValidPackage || hasValidData) {
          logger.debug('Using existing valid countermeasure data', 'AnalysisView', { nodeId: node.id, hasFullPackage: hasValidPackage });
          return false; // 既存データがあるため生成不要
        }

        logger.debug('New generation required', 'AnalysisView', { nodeId: node.id });
        return true; // 新規生成が必要
      });

      if (nodesToGenerate.length === 0) {
        logger.debug('All terminal nodes have valid countermeasure data', 'AnalysisView');
        setGenerationProgress(100);
        setHasGeneratedCountermeasures(true);
        return;
      }

      // 並列処理用のデータ準備
      const nodeData = nodesToGenerate.map(node => {
        // ノードまでのパスを取得
        const path: string[] = [];
        let current: WhyNode | undefined = node;
        while (current && currentSession) {
          path.unshift(current.data.label);
          current = currentSession.nodes.find(n => n.id === current?.data.parentId);
        }
        return { node, causePath: path };
      });

      logger.debug('Starting parallel countermeasure generation', 'AnalysisView', { nodeCount: nodesToGenerate.length });

      // 新しいバッチAPIを呼び出し
      const response = await fetch('/api/generate-countermeasures-batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          industry: currentSession.industry,
          problem: currentSession.problem,
          nodes: nodesToGenerate,
          causePaths: nodeData.map(item => item.causePath),
          language: i18n.language || 'ja',
        }),
      });

      if (!response.ok) {
        throw new Error(`バッチAPI呼び出しに失敗: ${response.status} ${response.statusText}`);
      }

      const batchResult = await response.json();
      logger.debug('Batch countermeasure generation result', 'AnalysisView', { resultsCount: batchResult.results?.length });

      // 結果を処理
      let successCount = 0;
      let failureCount = 0;

      batchResult.results.forEach((result: any) => {
        if (result.success && result.countermeasurePackage) {
          const nodeId = result.nodeId;
          const terminalNode = nodesToGenerate.find(n => n.id === nodeId);

          if (terminalNode) {
            // APIマッパーを使用してデータ変換
            const mappedData = mapApiCountermeasurePackage(result.countermeasurePackage, nodeId);

            // フル対策パッケージをストアに保存
            setCountermeasurePackageStore(prev => {
              const newMap = new Map(prev);
              newMap.set(nodeId, mappedData);
              return newMap;
            });

            // CountermeasureDataに変換
            const convertedData: CountermeasureData = {
              nodeId: nodeId,
              nodeName: terminalNode.data.label,
              depth: terminalNode.data.depth,
              shortTerm: Array.isArray(mappedData.shortTerm) ?
                mappedData.shortTerm.map((m: any) => m.description) : [],
              mediumTerm: Array.isArray(mappedData.mediumTerm) ?
                mappedData.mediumTerm.map((m: any) => m.description) : [],
              longTerm: Array.isArray(mappedData.longTerm) ?
                mappedData.longTerm.map((m: any) => m.description) : [],
              riskFactors: Array.isArray(mappedData.preventive) ?
                mappedData.preventive.map((m: any) => m.description) : [],
              successMetrics: Array.isArray(mappedData.monitoring?.metrics) ?
                [...mappedData.monitoring.metrics] : [],
            };

            setCountermeasureDataStore(prev => new Map(prev).set(nodeId, convertedData));
            setNodeCountermeasureFlag(nodeId, true);
            successCount++;
          }
        } else {
          logger.error('Node countermeasure generation failed', 'AnalysisView', { nodeId: result.nodeId, error: result.error });
          failureCount++;
        }
      });

      // プログレス完了
      setGenerationProgress(100);
      setHasGeneratedCountermeasures(true);

      logger.debug('Parallel countermeasure generation completed', 'AnalysisView', { successCount, failureCount, fallbackUsed: batchResult.fallbackUsed });

    } catch (error) {
      logger.error('Parallel countermeasure generation failed', 'AnalysisView', { error });

      // エラー時は従来の順次処理にフォールバック
      logger.debug('Falling back to sequential processing', 'AnalysisView');
      await generateCountermeasuresSequentially();

    } finally {
      setIsGeneratingCountermeasures(false);
      setTimeout(() => setGenerationProgress(0), 2000);
    }
  };

  // フォールバック用の順次処理関数
  const generateCountermeasuresSequentially = async () => {
    if (!currentSession) return;

    const terminalNodes = currentSession.nodes.filter(n => n.data.isTerminal);
    if (terminalNodes.length === 0) return;

    logger.debug('Starting sequential countermeasure generation', 'AnalysisView', { totalNodes: terminalNodes.length });

    for (let i = 0; i < terminalNodes.length; i++) {
      const terminalNode = terminalNodes[i];

      try {
        // 既存データチェック
        const existingPackage = countermeasurePackageStore.get(terminalNode.id);
        if (existingPackage) {
          logger.debug('Skipping existing data', 'AnalysisView', { nodeId: terminalNode.id });
          continue;
        }

        // パス取得
        const path: string[] = [];
        let current: WhyNode | undefined = terminalNode;
        while (current && currentSession) {
          path.unshift(current.data.label);
          current = currentSession.nodes.find(n => n.id === current?.data.parentId);
        }

        // 個別API呼び出し
        const response = await fetch('/api/generate-countermeasures', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            industry: currentSession.industry,
            problem: currentSession.problem,
            node: terminalNode,
            causePath: path,
            language: i18n.language || 'ja',
          }),
        });

        if (response.ok) {
          const data = await response.json();
          if (data.countermeasurePackage) {
            const mappedData = mapApiCountermeasurePackage(data.countermeasurePackage, terminalNode.id);

            setCountermeasurePackageStore(prev => {
              const newMap = new Map(prev);
              newMap.set(terminalNode.id, mappedData);
              return newMap;
            });

            const convertedData: CountermeasureData = {
              nodeId: terminalNode.id,
              nodeName: terminalNode.data.label,
              depth: terminalNode.data.depth,
              shortTerm: Array.isArray(mappedData.shortTerm) ?
                mappedData.shortTerm.map((m: any) => m.description) : [],
              mediumTerm: Array.isArray(mappedData.mediumTerm) ?
                mappedData.mediumTerm.map((m: any) => m.description) : [],
              longTerm: Array.isArray(mappedData.longTerm) ?
                mappedData.longTerm.map((m: any) => m.description) : [],
              riskFactors: Array.isArray(mappedData.preventive) ?
                mappedData.preventive.map((m: any) => m.description) : [],
              successMetrics: Array.isArray(mappedData.monitoring?.metrics) ?
                [...mappedData.monitoring.metrics] : [],
            };

            setCountermeasureDataStore(prev => new Map(prev).set(terminalNode.id, convertedData));
            setNodeCountermeasureFlag(terminalNode.id, true);
          }
        }

        // プログレス更新
        const progress = Math.round(((i + 1) / terminalNodes.length) * 100);
        setGenerationProgress(progress);

      } catch (error) {
        logger.error('Sequential node generation failed', 'AnalysisView', { nodeId: terminalNode.id, error });
      }
    }

    setHasGeneratedCountermeasures(true);
  };

  // 統合PDF出力ハンドラー（Mermaid樹形図+対策）
  const handleExportPDF = async () => {
    if (!currentSession) return;
    setIsExporting(true);
    try {
      logger.debug('Starting integrated Mermaid PDF export', 'AnalysisView');

      // 対策データを収集（PDF表示用に整形）
      const countermeasures = countermeasurePackageStore.size > 0 ?
        Array.from(countermeasurePackageStore.values()).map(pkg => {
          // ノード情報を取得
          const node = currentSession.nodes.find(n => n.id === pkg.nodeId);
          return {
            ...pkg,
            nodeName: node?.data.label || 'Unknown Node',
            depth: node?.data.depth || 0,
            shortTerm: pkg.shortTerm || [],
            mediumTerm: pkg.mediumTerm || [],
            longTerm: pkg.longTerm || [],
            preventive: pkg.preventive || []
          };
        }) : undefined;

      logger.debug('PDF countermeasure data', 'AnalysisView', {
        storeSize: countermeasurePackageStore.size,
        countermeasuresCount: countermeasures?.length
      });

      await exportToMermaidPDF(currentSession, countermeasures, {
        format: 'A4',
        orientation: 'landscape',
        includeTitle: true,
        includeMetadata: true,
        nodeColors: {
          root: '#ffebee',    // GUIと同じルートノード色
          terminal: '#fff3e0', // GUIと同じ末端ノード色
          normal: '#ffffff'    // GUIと同じ通常ノード色
        },
        printDialog: false  // 自動印刷ダイアログを無効化
      });
      logger.debug('Integrated Mermaid PDF export completed', 'AnalysisView');
    } catch (error) {
      logger.error('Integrated PDF export error', 'AnalysisView', { error });
      alert(t('analysis.alerts.pdf_export_failed') + (error as Error).message);
    } finally {
      setIsExporting(false);
    }
  };


  // カテゴリの色 - 全フレームワーク対応
  const getCategoryColor = (category?: string) => {
    const colors = getCategoryColorClasses(category);
    return `${colors.bgColor} ${colors.textColor}`;
  };

  // カテゴリの多言語対応名 - 全フレームワーク対応
  const getCategoryLabel = (category?: string) => {
    return getCategoryDisplayLabel(category, locale as 'ja' | 'en' | 'zh');
  };

  // 履歴の状態を確認
  const canUndo = currentSession?.history && currentSession.historyIndex !== undefined &&
    currentSession.historyIndex > 0;
  const canRedo = currentSession?.history && currentSession.historyIndex !== undefined &&
    currentSession.historyIndex < currentSession.history.length - 1;

  // 分析の統計情報
  const stats = {
    totalNodes: currentSession?.nodes.length || 0,
    maxDepth: currentSession?.nodes
      .filter(n => n.data.depth > 0) // 深さ0（ユーザーの問題）を除外
      .reduce((max, node) => Math.max(max, node.data.depth), 0) || 0,
    terminalNodes: currentSession?.nodes.filter(n => n.data.isTerminal).length || 0,
  };

  return (
    <AnalysisViewContext.Provider value={{ generateCountermeasures }}>
      <div className="flex flex-col lg:flex-row" style={{ height: '100vh', width: '100vw' }}>
      {/* 左サイドパネル（候補表示） - レスポンシブ対応 */}
      <div className="w-full lg:w-96 border-r lg:border-r lg:border-b-0 border-b bg-gray-50 flex flex-col lg:max-h-screen max-h-80 lg:min-h-0">
        <div className="p-4 bg-white border-b">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg mb-1">{t('analysis.cause_candidates')}</h3>
              <p className="text-sm text-gray-600">
                {t('analysis.select_from_ai')}
              </p>
            </div>

            {/* 手動入力欄を常時表示 */}
            <div className="border-t pt-4">
              <UserCandidateInput />
            </div>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {currentCandidates.length > 0 ? currentCandidates.map((candidate) => (
              <Card
                key={candidate.id}
                className={cn(
                  "p-3 cursor-pointer transition-all",
                  selectedCandidates.includes(candidate.id) &&
                  "ring-2 ring-blue-500 bg-blue-50"
                )}
                onClick={() => toggleCandidate(candidate.id)}
              >
                <div className="flex items-start gap-3">
                  <div onClick={(e) => e.stopPropagation()}>
                    <Checkbox
                      checked={selectedCandidates.includes(candidate.id)}
                      onCheckedChange={() => toggleCandidate(candidate.id)}
                      className="mt-0.5"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium mb-1">
                      {candidate.text}
                    </p>
                    <Badge
                      variant="secondary"
                      className={cn("text-xs", getCategoryColor(candidate.category))}
                    >
                      {getCategoryLabel(candidate.category)}
                    </Badge>
                  </div>
                </div>
              </Card>
            )) : (
              <div className="text-center text-gray-500 py-8">
                <p className="text-sm">{t('analysis:ui.candidates_will_appear')}</p>
                <p className="text-xs text-gray-400 mt-1">{t('analysis:ui.select_node_to_expand')}</p>
              </div>
            )}
          </div>
        </ScrollArea>

        <div className="p-4 bg-white border-t">
          <div className="mb-3 text-sm text-gray-600">
            {selectedCandidates.length > 0 ? (
              <span>{t('analysis:selection.selected_count', { count: selectedCandidates.length })}</span>
            ) : (
              <span>{t('analysis:selection.please_select_candidates')}</span>
            )}
            {selectedCandidates.length > 5 && (
              <span className="text-red-600 ml-2">{t('analysis:selection.max_five_only')}</span>
            )}
          </div>
          <Button
            onClick={handleAddCandidates}
            disabled={selectedCandidates.length === 0 || selectedCandidates.length > 5}
            className="w-full mb-2"
          >
            <ChevronRight className="h-4 w-4 mr-1" />
            {t('analysis:ui.add_selected_factors')}
          </Button>

          {/* 深度制限表示 */}
          <div className="text-base font-medium text-gray-700 flex justify-between items-center">
            <span>深度: {stats.maxDepth}/{DEPTH_LIMIT}</span>
          </div>


        </div>
      </div>

      {/* メインエリア */}
      <div className="flex-1 relative" style={{ height: '100%', width: '100%' }}>
        {/* ツールバー - レスポンシブ対応 */}
        <div className="absolute top-2 lg:top-4 left-2 lg:left-4 right-2 lg:right-4 z-10 flex flex-col sm:flex-row justify-between items-start gap-2">
          <Card className="p-1 lg:p-2 shadow-lg w-full sm:w-auto">
            <div className="flex items-center gap-1 lg:gap-2 flex-wrap min-w-0">
              <Button
                size="sm"
                variant="ghost"
                onClick={startNewAnalysis}
                title={t('analysis:ui.start_new_analysis')}
                className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              >
                <Home className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={handleShowRegenerateConfirm}
                title={t('analysis:ui.regenerate_analysis')}
                className="text-green-600 hover:text-green-700 hover:bg-green-50"
              >
                <RefreshCcw className="h-4 w-4" />
              </Button>
              {/* レイアウト切り替えボタン */}
              <Button
                size="sm"
                variant="ghost"
                onClick={toggleLayoutMode}
                title={layoutMode === 'centered'
                  ? t('analysis:ui.layout_hierarchical')
                  : t('analysis:ui.layout_centered')}
                className="text-purple-600 hover:text-purple-700 hover:bg-purple-50"
              >
                {layoutMode === 'centered' ? (
                  <GitBranch className="h-4 w-4" />
                ) : (
                  <AlignCenter className="h-4 w-4" />
                )}
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <Button
                size="sm"
                variant="ghost"
                onClick={undo}
                disabled={!canUndo}
                title={t('analysis:ui.undo_action')}
              >
                <Undo2 className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={redo}
                disabled={!canRedo}
                title={t('analysis:ui.redo_action')}
              >
                <Redo2 className="h-4 w-4" />
              </Button>
              <Separator orientation="vertical" className="h-6" />
              <Button
                size="sm"
                variant="ghost"
                onClick={togglePrivacyProtection}
                title={privacyProtectionEnabled ? t('privacy.protection_enabled') : t('privacy.protection_disabled')}
              >
                {privacyProtectionEnabled ?
                  <Shield className="h-4 w-4 text-green-600" /> :
                  <ShieldOff className="h-4 w-4 text-gray-400" />
                }
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setShowPerspectiveHelp(true)}
                title={t('analysis:ui.analysis_perspective_help')}
                className="flex items-center gap-1"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden lg:inline text-xs">{t('analysis:ui.perspective_view')}</span>
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={openTutorial}
                title={t('analysis:ui.usage_guide')}
                className="flex items-center gap-1"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden lg:inline text-xs">{t('analysis:ui.guide_view')}</span>
              </Button>
              <Separator orientation="vertical" className="h-6 hidden sm:block" />
              {/* 統合PDF出力ボタンのみ - レスポンシブ対応 */}
              <div className="flex items-center gap-1 lg:gap-2 flex-wrap">
                <Button
                  size="sm"
                  variant="default"
                  onClick={handleExportPDF}
                  disabled={isExporting || !currentSession}
                  className="bg-blue-600 hover:bg-blue-700 text-white shadow-md"
                  title="PDF"
                >
                  <FileText className="h-3 w-3 lg:h-4 lg:w-4 lg:mr-1" />
                  <span className="hidden sm:inline">PDF</span>
                </Button>

              </div>
            </div>
          </Card>

          <Card className="p-2 lg:p-3 shadow-lg w-full sm:w-auto">
            <div className="flex items-center gap-2 lg:gap-4 text-xs lg:text-sm flex-wrap">
              <div className="flex items-center gap-1 lg:gap-2">
                <Layers className="h-3 w-3 lg:h-4 lg:w-4 text-gray-500" />
                <span className="text-gray-600 hidden sm:inline">{t('analysis_flow.node_count')}:</span>
                <span className="text-gray-600 sm:hidden">{t('analysis_flow.node_count')}:</span>
                <span className="font-semibold">{stats.totalNodes}/80</span>
              </div>
              <Separator orientation="vertical" className="h-3 lg:h-4 hidden sm:block" />
              <div className="flex items-center gap-1 lg:gap-2">
                <span className="text-gray-600">{t('analysis:ui.depth')}:</span>
                <span className="font-semibold">{stats.maxDepth}/{DEPTH_LIMIT}</span>
              </div>
              <Separator orientation="vertical" className="h-3 lg:h-4 hidden sm:block" />
              <div className="flex items-center gap-1 lg:gap-2">
                <span className="text-gray-600">{t('analysis:ui.terminal_nodes')}:</span>
                <span className="font-semibold">{stats.terminalNodes}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* 階層別視点ガイド - レスポンシブ対応 */}
        {currentSession && (
          <div className="absolute top-24 lg:top-20 left-2 lg:left-4 right-2 lg:right-auto z-10">
            <Card className="p-2 lg:p-3 shadow-lg bg-blue-50 border-blue-200 max-w-sm lg:max-w-md">
              <div className="flex items-center gap-1 lg:gap-2 mb-1 lg:mb-2">
                <Info className="h-3 w-3 lg:h-4 lg:w-4 text-blue-600" />
                <span className="text-sm lg:text-base font-medium text-blue-800">
                  {t('analysis:analysis_perspective.title', { level: Math.min(stats.maxDepth + 1, 5) })}
                </span>
              </div>
              <div className="text-sm lg:text-sm text-blue-700">
                {t('analysis:analysis_perspective.direct_cause')}
              </div>
              {currentSession && (
                <div className="mt-1 lg:mt-2 text-sm lg:text-base text-blue-600">
                  {(() => {
                    const nextLevel = Math.min(stats.maxDepth + 1, 5);
                    const perspective = getTranslatedPerspectiveTemplate(currentSession.industry, nextLevel, t);
                    if (perspective && perspective.questions.length > 0) {
                      return (
                        <div>
                          <span className="font-medium">{t('analysis:ui.focus_point_label')}</span>
                          <span className="hidden sm:inline">{perspective.questions[0]}</span>
                          <span className="sm:hidden">{perspective.questions[0].substring(0, 30)}...</span>
                        </div>
                      );
                    }
                    return null;
                  })()}
                </div>
              )}
            </Card>
          </div>
        )}

        {/* エラー表示 */}
        {error && (
          <div className="absolute top-20 left-4 right-4 z-10">
            <Card className="p-3 bg-red-50 border-red-200">
              <div className="flex items-center gap-2 text-red-700">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">{error}</span>
              </div>
            </Card>
          </div>
        )}

        {/* ReactFlow - 明示的な高さを持つコンテナ */}
        <div className="absolute inset-0" style={{ zIndex: 0, width: '100%', height: '100%' }}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodeTypes={nodeTypes}
            connectionMode={ConnectionMode.Loose}
            fitView
            fitViewOptions={{ padding: 0.3 }}
            minZoom={0.1}
            maxZoom={1.5}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            <Controls />
          </ReactFlow>
        </div>

        {/* 対策生成中のオーバーレイ表示 */}
        {isGeneratingCountermeasures && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <Card className="p-6 max-w-lg w-full mx-4">
              <GeneratingLoadingDialog
                isGenerating={isGeneratingCountermeasures}
                title={t('analysis:ui.generating_countermeasures_title')}
                subtitle={t('analysis:ui.creating_countermeasure_packages')}
                waitTimeText={t('analysis:ui.wait_moment_dialog')}
              />
            </Card>
          </div>
        )}

        {/* 分析完了/対策生成ボタン - レスポンシブ対応 */}
        {currentSession && stats.maxDepth >= 2 && (
          <div className="absolute bottom-2 lg:bottom-4 left-1/2 transform -translate-x-1/2 z-10 px-2 w-full max-w-sm lg:max-w-none lg:w-auto">
            {!currentSession.isCompleted && stats.terminalNodes === 0 ? (
              <Button
                onClick={completeAnalysis}
                size="lg"
                className="shadow-lg w-full lg:w-auto"
                disabled={isGeneratingCountermeasures}
              >
                <CheckCircle className="h-4 w-4 lg:h-5 lg:w-5 mr-1 lg:mr-2" />
                <span className="text-sm lg:text-base">{t('analysis:ui.complete_analysis')}</span>
              </Button>
            ) : stats.terminalNodes > 0 && (
              <Button
                onClick={generateCountermeasuresForAllTerminals}
                size="lg"
                className={cn(
                  "shadow-lg w-full lg:w-auto",
                  hasGeneratedCountermeasures
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-green-600 hover:bg-green-700"
                )}
                disabled={isGeneratingCountermeasures}
              >
                <Target className="h-4 w-4 lg:h-5 lg:w-5 mr-1 lg:mr-2" />
                <span className="text-sm lg:text-base">
                  {isGeneratingCountermeasures
                    ? t('analysis:ui.generating_all_countermeasures')
                    : hasGeneratedCountermeasures
                      ? t('analysis:ui.regenerate_all_countermeasures')
                      : t('analysis:ui.generate_all_countermeasures')
                  }
                </span>
              </Button>
            )}
          </div>
        )}
      </div>


      {/* 対策パッケージ表示ダイアログ */}
      <Dialog open={showCountermeasures} onOpenChange={(open) => {
        // 対策生成中は外側クリックでダイアログを閉じないように制御
        if (isGeneratingCountermeasures && !open) {
          // 生成中の場合は閉じない
          return;
        }

        setShowCountermeasures(open);
        if (!open) {
          // ダイアログを閉じる時にリセット（生成完了後のみ）
          if (!isGeneratingCountermeasures) {
            setGenerationProgress(0);
            setCurrentGeneratingNode('');
          }
        }
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex justify-between items-start">
              <div>
                <DialogTitle>{t('countermeasure.dialog_title')}</DialogTitle>
                <DialogDescription>
                  {t('analysis:ui.countermeasure_dialog_description')}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div>
            {isGeneratingCountermeasures ? (
              <GeneratingLoadingDialog
                isGenerating={isGeneratingCountermeasures}
                title={t('analysis:ui.generating_countermeasures_dialog_title')}
                subtitle={t('analysis:ui.ai_generating_countermeasures')}
                waitTimeText={t('analysis:ui.wait_moment_dialog')}
              />
            ) : selectedNodeForCountermeasures && countermeasurePackage ? (
              <>
                <CountermeasureDisplay
                  countermeasurePackage={countermeasurePackage}
                  nodeName={selectedNodeForCountermeasures.data.label}
                  depth={selectedNodeForCountermeasures.data.depth}
                />
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">{t('analysis:ui.countermeasure_generation_failed')}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>


      {/* 階層別視点ヘルプダイアログ */}
      <Dialog open={showPerspectiveHelp} onOpenChange={setShowPerspectiveHelp}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('analysis.perspective_guide')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {currentSession && [1, 2, 3, 4, 5].map(level => {
              const perspective = getTranslatedPerspectiveTemplate(currentSession.industry, level, t);
              const isCurrentLevel = currentSession.nodes.some(n => n.data.depth === level && n.data.isActive);

              return (
                <Card key={level} className={cn(
                  "p-4",
                  isCurrentLevel && "border-blue-500 bg-blue-50"
                )}>
                  <div className="flex items-start gap-3">
                    <Badge className="mt-0.5">{level}</Badge>
                    <div className="flex-1">
                      <h4 className="font-medium mb-2">
                        {(() => {
                          const levelKey = `level_${Math.min(level, 5)}`;
                          return t(`analysis:analysis_perspective.${levelKey}`) !== `analysis_perspective.${levelKey}`
                            ? t(`analysis:analysis_perspective.${levelKey}`)
                            : t('analysis:analysis_perspective.deep_cause');
                        })()}
                      </h4>
                      {perspective && (
                        <>
                          <div className="text-sm text-gray-600 mb-2">
                            <p className="font-medium mb-1">{t('analysis.focus_areas')}:</p>
                            <div className="flex flex-wrap gap-1">
                              {perspective.focusAreas.map((area, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {area}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <div className="text-sm text-gray-600">
                            <p className="font-medium mb-1">{t('analysis.key_questions')}:</p>
                            <ul className="list-disc list-inside space-y-1">
                              {perspective.questions.slice(0, 2).map((q, i) => (
                                <li key={i} className="text-xs">{q}</li>
                              ))}
                            </ul>
                          </div>
                        </>
                      )}
                    </div>
                    {isCurrentLevel && (
                      <Badge className="bg-blue-600">{t('analysis.current_level')}</Badge>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* プライバシー保護の状態表示 */}
      {privacyProtectionEnabled && (
        <div className="fixed bottom-4 right-4 z-50">
          <Alert className="w-64 bg-green-50 border-green-200">
            <Shield className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800 text-lg">
              {t('privacy.protection_active')}
            </AlertDescription>
          </Alert>
        </div>
      )}

      {/* チュートリアルガイド */}
      <TutorialGuide
        open={isTutorialOpen}
        onOpenChange={(open) => {
          if (!open) {
            skipTutorial();
          }
          closeTutorial();
        }}
        onStartWithSample={(sampleIndustry, sampleProblem) => {
          // 分析画面では既に開始されているためスキップ
          completeTutorial();
        }}
      />

      {/* ホーム確認ダイアログ */}
      <Dialog open={showHomeConfirmDialog} onOpenChange={setShowHomeConfirmDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('analysis_flow.new_analysis_confirm').split('\\n')[0].replace('？', '？')}</DialogTitle>
            <DialogDescription className="whitespace-pre-line">
              {t('analysis_flow.new_analysis_confirm').replace('\\n', '\n')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setShowHomeConfirmDialog(false)}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              onClick={handleHomeConfirm}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {t('actions.confirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 再生成確認ダイアログ */}
      <Dialog open={showRegenerateConfirmDialog} onOpenChange={setShowRegenerateConfirmDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t('analysis:ui.regenerate_confirm_title')}</DialogTitle>
            <DialogDescription className="whitespace-pre-line">
              {t('analysis:ui.regenerate_confirm_description')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 mt-4">
            <Button
              variant="outline"
              onClick={() => setShowRegenerateConfirmDialog(false)}
            >
              {t('actions.cancel')}
            </Button>
            <Button
              onClick={handleRegenerateConfirm}
              className="bg-green-600 hover:bg-green-700"
            >
              {t('actions.confirm')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </AnalysisViewContext.Provider>
  );
}

// Props interface for AnalysisViewV2
interface AnalysisViewV2Props {
  locale?: 'ja' | 'en' | 'zh';
}

// Export wrapped component with ReactFlowProvider
export function AnalysisViewV2({ locale = 'ja' }: AnalysisViewV2Props) {
  return (
    <ReactFlowProvider>
      <AnalysisViewV2Inner locale={locale} />
    </ReactFlowProvider>
  );
}
