/**
 * 自然言語ツリー修正コンポーネント
 * ユーザーの自然言語指示でツリーを修正
 */

'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { serializeTree } from '@/lib/tree-serializer';
import { dispatchTreeOperations, isDestructiveOperation } from '@/lib/tree-command-dispatcher';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  MessageSquare,
  Send,
  Loader2,
  Check,
  X,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import type { TreeCommandResponse } from '@/types';

type CommandState = 'idle' | 'processing' | 'preview' | 'applied' | 'error' | 'clarification';

export function NLCommandInput() {
  const { t, i18n } = useTranslation(['common', 'analysis']);
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [state, setState] = useState<CommandState>('idle');
  const [pendingResponse, setPendingResponse] = useState<TreeCommandResponse | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const {
    currentSession,
    updateNodeLabel,
    deleteNode,
    addChildNode,
    toggleTerminalNode,
  } = useAnalysisStoreV2();

  const language = (i18n.language || 'ja') as 'ja' | 'en' | 'zh';

  // パネルを開いた時にフォーカス
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  const handleSubmit = useCallback(async () => {
    if (!input.trim() || !currentSession) return;

    setState('processing');
    setStatusMessage('');
    setErrorMessage('');

    try {
      const treeText = serializeTree(currentSession.nodes, currentSession.edges);

      const res = await fetch('/api/tree-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: input.trim(),
          tree: treeText,
          language,
          industry: currentSession.industry,
          problem: currentSession.problem,
          frameworkId: currentSession.frameworkId,
          activeNodeId: currentSession.activeNodeId,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `API error: ${res.status}`);
      }

      const response: TreeCommandResponse = await res.json();

      // 曖昧な指示の場合
      if (response.ambiguous && response.clarificationNeeded) {
        setState('clarification');
        setStatusMessage(response.clarificationNeeded);
        return;
      }

      // confidence が高く、非破壊操作なら自動適用
      if (response.confidence >= 0.8 && !isDestructiveOperation(response.operations)) {
        applyOperations(response);
        return;
      }

      // プレビュー表示
      setPendingResponse(response);
      setState('preview');
      setStatusMessage(response.explanation);
    } catch (err) {
      setState('error');
      setErrorMessage(err instanceof Error ? err.message : String(err));
    }
  }, [input, currentSession, language]);

  const applyOperations = useCallback((response: TreeCommandResponse) => {
    if (!currentSession) return;

    const result = dispatchTreeOperations(response, currentSession.nodes, {
      updateNodeLabel,
      deleteNode,
      addChildNode,
      toggleTerminalNode,
    });

    if (result.appliedCount > 0) {
      setState('applied');
      setStatusMessage(response.explanation);
      setInput('');
      // 3秒後にidleに戻る
      setTimeout(() => {
        setState('idle');
        setStatusMessage('');
      }, 3000);
    } else {
      setState('error');
      setErrorMessage(result.errors.join(', ') || t('common:tree_command.apply_failed'));
    }
  }, [currentSession, updateNodeLabel, deleteNode, addChildNode, toggleTerminalNode, t]);

  const handleConfirmPreview = useCallback(() => {
    if (pendingResponse) {
      applyOperations(pendingResponse);
      setPendingResponse(null);
    }
  }, [pendingResponse, applyOperations]);

  const handleCancelPreview = useCallback(() => {
    setState('idle');
    setPendingResponse(null);
    setStatusMessage('');
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }, [handleSubmit]);

  if (!currentSession || currentSession.nodes.length < 2) {
    return null;
  }

  return (
    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-full max-w-xl px-4">
      {/* トグルボタン */}
      {!isOpen && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => setIsOpen(true)}
          data-testid="nl-command-toggle"
          className="mx-auto flex items-center gap-2 bg-white/90 backdrop-blur shadow-lg border-gray-200 hover:bg-white"
        >
          <MessageSquare className="h-4 w-4" />
          <span className="text-sm">{t('common:tree_command.toggle_button')}</span>
        </Button>
      )}

      {/* 入力パネル */}
      {isOpen && (
        <div className="bg-white/95 backdrop-blur rounded-xl shadow-2xl border border-gray-200 p-3 space-y-2">
          {/* ヘッダー */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500 flex items-center gap-1">
              <MessageSquare className="h-3 w-3" />
              {t('common:tree_command.panel_title')}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setIsOpen(false)}
              className="h-6 w-6 p-0"
            >
              <ChevronDown className="h-4 w-4" />
            </Button>
          </div>

          {/* 入力 */}
          <div className="flex gap-2">
            <Textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t('common:tree_command.placeholder')}
              className="min-h-[40px] max-h-[80px] resize-none text-sm"
              disabled={state === 'processing'}
              data-testid="nl-command-input"
              rows={1}
            />
            <Button
              size="sm"
              onClick={handleSubmit}
              disabled={!input.trim() || state === 'processing'}
              data-testid="nl-command-send"
              className="shrink-0"
            >
              {state === 'processing' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>

          {/* ステータス表示 */}
          {state === 'applied' && statusMessage && (
            <Alert className="bg-green-50 border-green-200">
              <Check className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-700 text-xs">
                {statusMessage}
              </AlertDescription>
            </Alert>
          )}

          {state === 'error' && errorMessage && (
            <Alert className="bg-red-50 border-red-200">
              <X className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-700 text-xs">
                {errorMessage}
              </AlertDescription>
            </Alert>
          )}

          {state === 'clarification' && statusMessage && (
            <Alert className="bg-yellow-50 border-yellow-200">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-700 text-xs">
                {statusMessage}
              </AlertDescription>
            </Alert>
          )}

          {/* プレビュー確認 */}
          {state === 'preview' && pendingResponse && (
            <div className="space-y-2">
              <Alert className="bg-blue-50 border-blue-200">
                <AlertTriangle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-700 text-xs">
                  {statusMessage}
                  {isDestructiveOperation(pendingResponse.operations) && (
                    <span className="block mt-1 font-medium text-orange-600">
                      {t('common:tree_command.destructive_warning')}
                    </span>
                  )}
                </AlertDescription>
              </Alert>
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="outline" onClick={handleCancelPreview} data-testid="nl-command-cancel">
                  {t('common:tree_command.cancel')}
                </Button>
                <Button size="sm" onClick={handleConfirmPreview} data-testid="nl-command-apply">
                  {t('common:tree_command.apply')}
                </Button>
              </div>
            </div>
          )}

          {/* ヒント */}
          {state === 'idle' && (
            <p className="text-[10px] text-gray-400">
              {t('common:tree_command.hint')}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
