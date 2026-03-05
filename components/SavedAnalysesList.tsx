/**
 * 保存済み分析一覧コンポーネント
 * localStorageに保存された分析データを折りたたみ式で表示
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getSavedAnalyses, deleteAnalysis, type SavedAnalysis } from '@/lib/analysisStorage';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { useTranslation } from 'react-i18next';
import { FolderOpen, ChevronDown, ChevronUp, Play, RefreshCw, Trash2 } from 'lucide-react';

interface SavedAnalysesListProps {
  locale?: 'ja' | 'en' | 'zh';
  onReanalyze?: (industry: string, problem: string, framework: string) => void;
}

export function SavedAnalysesList({ locale = 'ja', onReanalyze }: SavedAnalysesListProps) {
  const router = useRouter();
  const { t } = useTranslation(['common', 'analysis']);
  const { loadSession } = useAnalysisStoreV2();
  const [analyses, setAnalyses] = useState<SavedAnalysis[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // 保存済み分析を読み込み
  const loadAnalyses = useCallback(() => {
    const saved = getSavedAnalyses();
    setAnalyses(saved);
  }, []);

  useEffect(() => {
    loadAnalyses();
  }, [loadAnalyses]);

  // 分析を再開（続きから）
  const handleResume = async (analysis: SavedAnalysis) => {
    setIsLoading(true);
    try {
      await loadSession(analysis.id);
      // 自動分析か通常分析かで遷移先を変える
      if (analysis.isAutoAnalysis) {
        const path = locale === 'ja' ? '/auto-analysis' : `/${locale}/auto-analysis`;
        router.push(`${path}?industry=${encodeURIComponent(analysis.industry)}&problem=${encodeURIComponent(analysis.problem)}`);
      } else {
        const path = locale === 'ja' ? '/analysis' : `/${locale}/analysis`;
        router.push(path);
      }
    } catch (error) {
      console.error('Failed to load session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 再分析（新規プロジェクトとして）
  const handleReanalyze = (analysis: SavedAnalysis) => {
    if (onReanalyze) {
      onReanalyze(analysis.industry, analysis.problem, analysis.framework);
    }
  };

  // 削除確認ダイアログを開く
  const openDeleteDialog = (id: string) => {
    setDeleteTarget(id);
    setDeleteDialogOpen(true);
  };

  // 削除を実行
  const handleDelete = () => {
    if (deleteTarget) {
      deleteAnalysis(deleteTarget);
      loadAnalyses();
      setDeleteDialogOpen(false);
      setDeleteTarget(null);
    }
  };

  // 日時フォーマット
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 60) {
      return `${diffMins}分前`;
    } else if (diffHours < 24) {
      return `${diffHours}時間前`;
    } else if (diffDays < 7) {
      return `${diffDays}日前`;
    } else {
      return date.toLocaleDateString(locale === 'ja' ? 'ja-JP' : locale === 'zh' ? 'zh-CN' : 'en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  // 最新の分析のプレビューテキストを取得
  const getPreviewText = () => {
    if (analyses.length === 0) return '';
    const latest = analyses[0];
    const truncated = latest.problem.length > 30
      ? latest.problem.substring(0, 30) + '...'
      : latest.problem;
    return truncated;
  };

  if (analyses.length === 0) {
    return null; // 保存データがなければ何も表示しない
  }

  return (
    <>
      <Card className="mb-6 shadow-md border-blue-100 bg-gradient-to-r from-blue-50/50 to-white overflow-hidden">
        {/* クリック可能なヘッダー */}
        <CardHeader
          className="py-3 px-4 cursor-pointer hover:bg-blue-50/50 transition-colors"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-shrink-0">
              <div className="relative">
                <FolderOpen className="w-5 h-5 text-blue-600" />
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white" />
              </div>
              <span className="font-semibold whitespace-nowrap">保存済み</span>
            </div>
            <div className="flex items-center gap-2 flex-1 min-w-0 justify-end">
              {/* 折りたたみ時は最新の分析をプレビュー */}
              {!isExpanded && (
                <span className="text-sm text-gray-500 truncate">
                  {getPreviewText()}
                </span>
              )}
              {isExpanded
                ? <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0" />
                : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0" />
              }
            </div>
          </div>
        </CardHeader>

        {/* 展開時のみコンテンツを表示 */}
        {isExpanded && (
          <CardContent className="space-y-3 pt-0">
            <p className="text-sm text-gray-600 mb-3">
              過去の分析を再開または同条件で再分析できます
            </p>
            {analyses.map((analysis) => (
              <div
                key={analysis.id}
                className="flex items-start justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors"
              >
                <div className="flex-1 min-w-0 mr-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={analysis.isAutoAnalysis ? 'default' : 'secondary'} className="text-xs">
                      {analysis.isAutoAnalysis ? 'AI自動' : '手動'}
                    </Badge>
                    <span className="text-xs text-gray-500">
                      {formatDate(analysis.savedAt)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-gray-900 truncate" title={analysis.problem}>
                    {analysis.problem}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                    <span>{t(`common:industries.${analysis.industry}`, analysis.industry)}</span>
                    <span>•</span>
                    <span>深度{analysis.maxDepth}</span>
                    <span>•</span>
                    <span>{analysis.nodeCount}ノード</span>
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleResume(analysis)}
                    disabled={isLoading}
                    className="h-8 px-2"
                    title="続きから"
                  >
                    <Play className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleReanalyze(analysis)}
                    className="h-8 px-2"
                    title="再分析"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openDeleteDialog(analysis.id)}
                    className="h-8 px-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                    title="削除"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        )}
      </Card>

      {/* 削除確認ダイアログ */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>分析データを削除</DialogTitle>
            <DialogDescription>
              この分析データを削除しますか？この操作は取り消せません。
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              キャンセル
            </Button>
            <Button onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">
              削除
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
