/**
 * ユーザー候補入力コンポーネント
 * ユーザーが手動で原因候補を追加できるUI
 * Phase 6: フレームワーク対応
 */

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, AlertCircle, Shield, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { CauseCategory } from '@/types';
import { checkPrivacy } from '@/lib/privacy';
import { validateUserCandidateInput, formatValidationMessage } from '@/lib/validation';
import { getFramework, type FrameworkId } from '@/lib/frameworks';

export function UserCandidateInput() {
  const { t, i18n } = useTranslation();
  const [candidateText, setCandidateText] = useState('');
  const [category, setCategory] = useState<CauseCategory | string>('');
  const [privacyWarning, setPrivacyWarning] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    addUserCandidate,
    currentSession,
    privacyProtectionEnabled,
    togglePrivacyProtection,
  } = useAnalysisStoreV2();

  const activeNode = currentSession?.nodes.find(n => n.id === currentSession.activeNodeId);

  // フレームワークに基づくカテゴリ一覧を取得
  const frameworkId: FrameworkId = currentSession?.frameworkId || 'general';
  const locale = (i18n.language?.substring(0, 2) || 'ja') as 'ja' | 'en' | 'zh';

  const frameworkCategories = useMemo(() => {
    const framework = getFramework(frameworkId);
    return framework.categories.map(cat => ({
      key: cat.key,
      label: cat.label[locale] || cat.label.ja,
    }));
  }, [frameworkId, locale]);

  // 初期カテゴリを設定
  useEffect(() => {
    if (frameworkCategories.length > 0 && !category) {
      setCategory(frameworkCategories[0].key);
    }
  }, [frameworkCategories, category]);

  // プライバシーチェック（リアルタイム）
  const handleTextChange = (text: string) => {
    setCandidateText(text);
    
    // バリデーションチェック
    const validation = validateUserCandidateInput(text);
    if (!validation.isValid) {
      const { errorMessage } = formatValidationMessage(validation);
      setValidationError(errorMessage || null);
    } else {
      setValidationError(null);
    }
    
    // プライバシーチェック
    if (privacyProtectionEnabled && text) {
      const privacyResult = checkPrivacy(text);
      if (privacyResult.hasPrivacyRisk) {
        setPrivacyWarning(privacyResult.summary);
      } else {
        setPrivacyWarning(null);
      }
    } else {
      setPrivacyWarning(null);
    }
  };

  // 候補追加
  const handleAddCandidate = () => {
    if (!candidateText.trim() || !activeNode || validationError || !category) return;

    // バリデーション済みのテキストを取得
    const validation = validateUserCandidateInput(candidateText);
    const cleanedText = validation.cleanedValue || candidateText.trim();

    // フレームワークのカテゴリを CauseCategory として渡す
    addUserCandidate(cleanedText, category as CauseCategory);
    setCandidateText('');
    setPrivacyWarning(null);
    setValidationError(null);
  };

  // カテゴリの表示ラベルを取得（フレームワーク対応）
  const getCategoryLabel = (catKey: string): string => {
    const found = frameworkCategories.find(c => c.key === catKey);
    return found?.label || catKey;
  };

  if (!activeNode) {
    return (
      <div className="p-4 text-center text-gray-500">
        <p>{t('analysis.select_node_to_add')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 bg-white rounded-lg shadow-sm border">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">
          {t('analysis.add_manual_candidate')}
        </h3>
        
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                onClick={togglePrivacyProtection}
                className={privacyProtectionEnabled ? 'text-green-600' : 'text-gray-400'}
              >
                {privacyProtectionEnabled ? <Shield className="h-4 w-4" /> : <ShieldOff className="h-4 w-4" />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>{privacyProtectionEnabled ? t('privacy.protection_enabled') : t('privacy.protection_disabled')}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Input
            value={candidateText}
            onChange={(e) => handleTextChange(e.target.value)}
            placeholder={t('analysis.enter_cause')}
            className={`pr-20 ${validationError ? 'border-red-500' : ''}`}
            onKeyPress={(e) => {
              if (e.key === 'Enter' && candidateText.trim() && !validationError) {
                handleAddCandidate();
              }
            }}
          />
          
          {/* カテゴリ選択（フレームワーク対応） */}
          <div className="absolute right-1 top-1 bottom-1">
            <Select value={category} onValueChange={(val) => setCategory(val)}>
              <SelectTrigger className="h-full w-28 border-0 bg-gray-50 text-xs">
                <SelectValue placeholder={t('analysis.select_category')} />
              </SelectTrigger>
              <SelectContent>
                {frameworkCategories.map((cat) => (
                  <SelectItem key={cat.key} value={cat.key}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* バリデーションエラー */}
        {validationError && (
          <Alert className="bg-red-50 border-red-200">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {validationError}
            </AlertDescription>
          </Alert>
        )}

        {/* プライバシー警告 */}
        {privacyWarning && !validationError && (
          <Alert className="bg-yellow-50 border-yellow-200">
            <AlertCircle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              {privacyWarning}
              <br />
              <span className="text-lg font-medium">{t('privacy.will_be_masked')}</span>
            </AlertDescription>
          </Alert>
        )}

        {/* 追加ボタン */}
        <Button
          onClick={handleAddCandidate}
          disabled={!candidateText.trim() || !!validationError}
          className="w-full"
          size="sm"
        >
          <Plus className="h-4 w-4 mr-1" />
          {t('analysis.add_candidate')}
        </Button>
      </div>

      {/* 現在のノード情報 */}
      <div className="text-xs text-gray-500 border-t pt-2">
        <p>{t('analysis.adding_to')}: <span className="font-medium text-gray-700">{activeNode.data.label}</span></p>
        <p>{t('analysis.depth')}: {activeNode.data.depth}/8</p>
      </div>
    </div>
  );
}