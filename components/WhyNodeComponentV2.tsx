/**
 * 5Why分析用のカスタムノードコンポーネント V2
 * 新しい操作フローに対応
 */

'use client';

import { memo, useState, useRef, useEffect } from 'react';
import { Handle, Position, NodeProps, useUpdateNodeInternals } from 'reactflow';
import { 
  Edit2, 
  ChevronDown, 
  X, 
  Lock, 
  Unlock,
  AlertCircle,
  CheckCircle,
  Target,
  Save,
  MoreHorizontal
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { checkPrivacy } from '@/lib/privacy';
import { validateNodeLabel, formatValidationMessage } from '@/lib/validation';
import { MAX_BRANCHES_PER_NODE } from '@/lib/constants/analysis';
import { getNodeCardColorClass, getCategoryDisplayLabel } from '@/lib/frameworks';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './ui/tooltip';
import { useTranslation } from 'react-i18next';
import { logger } from '@/lib/logger';

interface WhyNodeDataV2 {
  label: string;
  depth: number;
  category?: string;
  isActive?: boolean;
  isExpanded?: boolean;
  isTerminal?: boolean;
  parentId?: string;
  isEditing?: boolean;
  isEdited?: boolean; // 編集済みフラグ
  childCount?: number;
  hasCountermeasure?: boolean; // 対策生成済みフラグ
}

interface WhyNodeComponentV2Props extends NodeProps<WhyNodeDataV2> {
  onGenerateCountermeasures?: (node: any) => void;
}

export const WhyNodeComponentV2 = memo(({ data, id, onGenerateCountermeasures }: WhyNodeComponentV2Props) => {
  const { t } = useTranslation(['common', 'analysis']);
  const { 
    setActiveNode, 
    expandNode, 
    updateNodeLabel, 
    deleteNode,
    toggleTerminalNode,
    currentCandidates,
    currentSession,
    isLoading
  } = useAnalysisStoreV2();
  
  const updateNodeInternals = useUpdateNodeInternals();
  
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(data.label);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [privacyWarning, setPrivacyWarning] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isExpanding, setIsExpanding] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  // コンポーネントマウント時のデバッグログ
  useEffect(() => {
    logger.debug('WhyNodeComponentV2 mounted', 'WhyNode', {
      nodeId: id,
      depth: data.depth,
      isTerminal: data.isTerminal,
      hasCountermeasure: data.hasCountermeasure
    });
  }, [id, data.depth, data.isTerminal, data.hasCountermeasure]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  // メニュー外クリックで閉じる
  useEffect(() => {
    const handleClickOutside = () => {
      if (showActionMenu) {
        setShowActionMenu(false);
      }
    };

    if (showActionMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showActionMenu]);

  // ノードの変更後に内部を更新
  useEffect(() => {
    updateNodeInternals(id);
  }, [data, id, updateNodeInternals]);

  const handleNodeClick = () => {
    if (!isEditing && !showDeleteConfirm) {
      setActiveNode(id);
    }
  };

  const handleExpand = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsExpanding(true);
    try {
      await expandNode(id);
    } finally {
      setIsExpanding(false);
    }
  };

  const handleSave = () => {
    if (!validationError && editValue.trim() && editValue !== data.label) {
      // バリデーション済みのテキストを取得
      const validation = validateNodeLabel(editValue);
      let finalText = validation.cleanedValue || editValue.trim();
      
      // プライバシー保護が有効な場合、マスクされたテキストを保存
      const privacyResult = checkPrivacy(finalText);
      if (privacyResult.hasPrivacyRisk) {
        finalText = privacyResult.maskedText;
      }
      updateNodeLabel(id, finalText);
    }
    setIsEditing(false);
    setPrivacyWarning(null);
    setValidationError(null);
  };

  const handleCancel = () => {
    setEditValue(data.label);
    setIsEditing(false);
    setPrivacyWarning(null);
    setValidationError(null);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    deleteNode(id);
    setShowDeleteConfirm(false);
  };

  const handleToggleTerminal = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleTerminalNode(id);
  };

  const getCategoryColor = (category?: string) => {
    // 深さ0（問題ノード）は赤色
    if (data.depth === 0) {
      return 'border-red-500 bg-red-50';
    }

    // フレームワーク定義から動的に色を取得（全フレームワーク対応）
    return getNodeCardColorClass(category);
  };

  // 実際の子ノード数を動的に計算（削除後も正確）
  const actualChildCount = currentSession ?
    currentSession.nodes.filter(n => n.data.parentId === id).length : 0;
  const canExpand = data.depth < 8 && !data.isTerminal && actualChildCount < MAX_BRANCHES_PER_NODE;
  const hasActiveCandidates = currentCandidates.some(c => c.parentNodeId === id);

  return (
    <>
      <Handle type="target" position={Position.Top} />
      
      <div 
        className={cn(
          "px-3 py-2 rounded-lg border-2 shadow-sm transition-all duration-200",
          "hover:shadow-md cursor-pointer",
          getCategoryColor(data.category),
          data.isActive && "ring-2 ring-blue-500 ring-offset-2",
          data.isTerminal && "ring-2 ring-orange-500",
          showDeleteConfirm && "min-h-[125px]" // 削除確認時は高さを確保
        )}
        onClick={handleNodeClick}
        data-node-id={id}
        data-component-version="v2.2-dropdown"
        style={{ 
          minWidth: '220px',  // 最小幅を少し拡大（重なり防止）
          maxWidth: '260px',  // 最大幅を調整（ノード間隔に合わせて）
          fontSize: '13px',   // フォントサイズを少し縮小してより多くのテキストを表示
          lineHeight: '1.4',  // 行間を適切に設定
          ...(showDeleteConfirm && { minHeight: '125px' }) // 削除確認時は高さを確保
        }}
      >
        {/* 削除確認ダイアログ */}
        {showDeleteConfirm && (
          <div className="absolute inset-1 bg-white rounded-lg border-2 border-red-500 z-10 shadow-lg overflow-hidden">
            <div className="h-full flex flex-col justify-center p-3 space-y-2">
              <p className="text-sm font-medium text-center text-red-700">{t('common:node.delete_confirm_title')}</p>
              <p className="text-xs text-gray-600 text-center">{t('common:node.delete_confirm_message')}</p>
              <div className="flex gap-2 mt-2">
                <Button 
                  size="sm" 
                  variant="destructive" 
                  onClick={confirmDelete}
                  className="flex-1 h-7 text-xs"
                >
                  {t('common:node.delete')}
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowDeleteConfirm(false);
                  }}
                  className="flex-1 h-7 text-xs"
                >
                  {t('common:session.cancel')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 通常表示 */}
        {!showDeleteConfirm && (
          <>
            {isEditing ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Input
                    ref={inputRef}
                    value={editValue}
                    onChange={(e) => {
                      const value = e.target.value;
                      setEditValue(value);
                      
                      // バリデーションチェック
                      if (value) {
                        const validation = validateNodeLabel(value);
                        if (!validation.isValid) {
                          const { errorMessage } = formatValidationMessage(validation);
                          setValidationError(errorMessage || null);
                        } else {
                          setValidationError(null);
                        }
                      } else {
                        setValidationError(null);
                      }
                      
                      // プライバシーチェック
                      if (value) {
                        const privacyResult = checkPrivacy(value);
                        if (privacyResult.hasPrivacyRisk) {
                          setPrivacyWarning(privacyResult.summary);
                          // 自動的にマスクされたテキストを適用
                          if (privacyResult.maskedText !== value) {
                            setEditValue(privacyResult.maskedText);
                          }
                        } else {
                          setPrivacyWarning(null);
                        }
                      } else {
                        setPrivacyWarning(null);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        handleCancel();
                      }
                      // ENTERキーでの保存を無効化
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className={`h-6 text-xs ${validationError ? 'border-red-500' : ''}`}
                  />
                  <Button 
                    size="sm" 
                    onClick={handleSave} 
                    className="h-6 px-2 text-xs"
                    disabled={!!validationError}
                  >
                    <Save className="h-2.5 w-2.5 mr-1" />
                    {t('common:node.save')}
                  </Button>
                </div>
                
                {/* バリデーションエラー */}
                {validationError && (
                  <div className="flex items-center gap-1 text-xs text-red-600 bg-red-50 p-2 rounded">
                    <AlertCircle className="h-2.5 w-2.5" />
                    <span>{validationError}</span>
                  </div>
                )}
                
                {/* プライバシー警告 */}
                {privacyWarning && !validationError && (
                  <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 p-2 rounded">
                    <AlertCircle className="h-2.5 w-2.5" />
                    <span>{privacyWarning}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-start gap-1">
                  <p className={cn(
                    "text-sm font-medium flex-1 min-w-0 break-words leading-snug pr-1",
                    data.isTerminal ? "text-orange-800 font-semibold" : "text-gray-800"
                  )} style={{ 
                    wordWrap: 'break-word',
                    overflowWrap: 'break-word',
                    hyphens: 'auto',
                    width: '100%'  // テキストが全幅を使用できるようにする
                  }}>
                    {data.label}
                  </p>
                  {/* アクションメニュー - ドロップダウン版 v2.2 */}
                  <div className="relative flex-shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6 p-0 hover:bg-gray-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        logger.debug('Dropdown button clicked', 'WhyNode', { nodeId: id });
                        setShowActionMenu(!showActionMenu);
                      }}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                    
                    {showActionMenu && (
                      <div className="absolute right-0 top-8 z-50 w-40 bg-white border border-gray-200 rounded-md shadow-lg py-1">
                        <button
                          className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center text-gray-700"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsEditing(true);
                            setShowActionMenu(false);
                          }}
                        >
                          <Edit2 className="h-4 w-4 mr-2 text-blue-600" />
                          {t('common:node.edit')}
                        </button>
                        
                        {data.depth > 0 && (
                          <>
                            <button
                              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center text-gray-700"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleTerminal(e);
                                setShowActionMenu(false);
                              }}
                            >
                              {data.isTerminal ? (
                                <>
                                  <Unlock className="h-4 w-4 mr-2 text-orange-600" />
                                  {t('common:node.terminal_undesignate')}
                                </>
                              ) : (
                                <>
                                  <Lock className="h-4 w-4 mr-2 text-orange-600" />
                                  {t('common:node.terminal_designate')}
                                </>
                              )}
                            </button>
                            
                            <hr className="my-1 border-gray-200" />
                            
                            <button
                              className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center text-red-600"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(e);
                                setShowActionMenu(false);
                              }}
                            >
                              <X className="h-4 w-4 mr-2" />
                              {t('common:node.delete')}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                
                {/* ステータス表示 */}
                <div className="flex items-center gap-2 text-xs">
                  {data.isExpanded && (
                    <span className="flex items-center gap-1 text-green-600">
                      <CheckCircle className="h-2.5 w-2.5" />
                      {t('common:node.expanded')}
                    </span>
                  )}
                  {data.isTerminal && (
                    <span className="flex items-center gap-1 text-orange-600">
                      <Lock className="h-2.5 w-2.5" />
                      {t('common:node.terminal')}
                    </span>
                  )}
                  {data.isEdited && (
                    <span className="flex items-center gap-1 text-blue-600">
                      <Edit2 className="h-2.5 w-2.5" />
                      {t('common:node.edited')}
                    </span>
                  )}
                  {actualChildCount > 0 && (
                    <span className="text-gray-600">
                      {t('common:node.children')}: {actualChildCount}/{MAX_BRANCHES_PER_NODE}
                    </span>
                  )}
                </div>

                {/* 展開ボタン - サイズ調整 */}
                {/* デバッグ：canExpand条件の詳細ログ */}
                {(() => {
                  logger.debug('Expand button check', 'WhyNode', {
                    nodeId: id,
                    depth: data.depth,
                    isTerminal: data.isTerminal,
                    actualChildCount,
                    canExpand,
                    reason: !canExpand ? (data.depth >= 8 ? 'depth>=8' : data.isTerminal ? 'isTerminal=true' : actualChildCount >= MAX_BRANCHES_PER_NODE ? `childCount>=${MAX_BRANCHES_PER_NODE}` : 'unknown') : 'can expand'
                  });
                  return null;
                })()}
                {canExpand && (
                  <Button
                    size="sm"
                    variant={hasActiveCandidates ? "default" : "outline"}
                    className="w-full h-4 text-xs touch-manipulation" // さらに25%縮小（h-5→h-4, 約16px）
                    onClick={handleExpand}
                    disabled={isExpanding}
                  >
                    {isExpanding ? (
                      <div className="flex items-center">
                        <div className="animate-spin rounded-full h-2.5 w-2.5 border-b-2 border-current mr-1"></div>
                        {t('common:node.generating_factors')}
                      </div>
                    ) : (
                      <>
                        <ChevronDown className="h-2.5 w-2.5 mr-1" />
                        {hasActiveCandidates ? t('common:node.confirm_candidates') : t('common:node.add_factors')}
                      </>
                    )}
                  </Button>
                )}

                {/* 対策生成/表示ボタン（末端ノード用） - サイズ調整 */}
                {data.isTerminal && (() => {
                  logger.debug('Countermeasure button render', 'WhyNode', {
                    nodeId: id,
                    hasCountermeasure: data.hasCountermeasure,
                    hasCallback: !!onGenerateCountermeasures
                  });
                  return (
                    <Button
                      size="sm"
                      variant="default"
                      className={`w-full h-4 text-xs mt-1 touch-manipulation ${
                        data.hasCountermeasure 
                          ? "bg-blue-600 hover:bg-blue-700 text-white" 
                          : "bg-green-600 hover:bg-green-700 text-white"
                      }`} // さらに25%縮小（h-5→h-4）
                      onClick={(e) => {
                        e.stopPropagation();
                        logger.debug('Countermeasure button clicked', 'WhyNode', { nodeId: id, hasCallback: !!onGenerateCountermeasures });
                        if (onGenerateCountermeasures) {
                          if (data.hasCountermeasure) {
                            // 対策表示のための関数呼び出し（既存対策の表示）
                            onGenerateCountermeasures({ id, data, displayOnly: true });
                          } else {
                            // 対策生成のための関数呼び出し（新規生成）
                            onGenerateCountermeasures({ id, data, displayOnly: false });
                          }
                        } else {
                          logger.error('onGenerateCountermeasures callback is not available', 'WhyNode', { nodeId: id });
                        }
                      }}
                    >
                      <Target className="h-2.5 w-2.5 mr-1" />
                      {data.hasCountermeasure 
                        ? t('common:node.show_countermeasures') 
                        : t('common:node.generate_countermeasures', '対策生成')
                      }
                    </Button>
                  );
                })()}

                {/* 制限メッセージ */}
                {!canExpand && data.depth >= 8 && (
                  <div className="flex items-center gap-1 text-xs text-orange-600">
                    <AlertCircle className="h-2.5 w-2.5" />
                    {t('common:node.depth_limit')}
                  </div>
                )}
                {!canExpand && actualChildCount >= MAX_BRANCHES_PER_NODE && (
                  <div className="flex items-center gap-1 text-xs text-orange-600">
                    <AlertCircle className="h-2.5 w-2.5" />
                    {t('common:node.branch_limit')}
                  </div>
                )}
              </div>
            )}
            
            {/* カテゴリラベル - 全フレームワーク対応 */}
            {data.category && !isEditing && (
              <div className="text-xs text-gray-600 mt-2">
                {getCategoryDisplayLabel(data.category, 'ja')}
              </div>
            )}
          </>
        )}
      </div>
      
      <Handle type="source" position={Position.Bottom} />
    </>
  );
});

WhyNodeComponentV2.displayName = 'WhyNodeComponentV2';

// Force recompilation - v2.1