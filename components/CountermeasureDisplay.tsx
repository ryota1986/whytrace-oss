/**
 * 対策パッケージ表示コンポーネント
 * 生成された対策を体系的に表示
 */

'use client';

import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Clock, 
  Target, 
  Users, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Calendar,
  BarChart3,
  Shield,
  Eye
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CountermeasurePackage, Countermeasure } from '@/types';
import { convertExistingCountermeasureData } from '@/lib/apiMapper';
import { CountermeasureSchema, CountermeasurePackageSchema } from '@/schema/countermeasure';

interface CountermeasureDisplayProps {
  countermeasurePackage: CountermeasurePackage;
  nodeName: string;
  depth: number;
}

export function CountermeasureDisplay({ 
  countermeasurePackage, 
  nodeName,
  depth 
}: CountermeasureDisplayProps) {
  const { t } = useTranslation('common');
  const { t: tCounter } = useTranslation('countermeasure');
  const [selectedTab, setSelectedTab] = useState('overview');

  // Zodを使用した型安全なデータ検証
  const validateCountermeasures = (measures: any[]): measures is Countermeasure[] => {
    console.log('🔍 Zod検証開始:', { measures, isArray: Array.isArray(measures) });
    
    if (!Array.isArray(measures)) {
      console.log('❌ 配列ではありません');
      return false;
    }
    
    // 空配列の場合は有効
    if (measures.length === 0) {
      console.log('✅ 空配列 - 有効');
      return true;
    }
    
    // 各要素をZodスキーマで検証
    const validationResults = measures.map((measure, index) => {
      const result = CountermeasureSchema.safeParse(measure);
      
      console.log(`🔍 対策 ${index} 検証:`, {
        isValid: result.success,
        measure,
        error: result.success ? null : result.error.issues
      });
      
      return result.success;
    });
    
    const allValid = validationResults.every(isValid => isValid);
    console.log('✅ 全体検証結果:', allValid);
    
    return allValid;
  };

  // データの前処理: APIレスポンスを内部形式に変換
  const processedPackage = useMemo(() => {
    console.log('📦 対策パッケージ前処理開始:', countermeasurePackage);
    
    // 先に元データがそのまま使えるかチェック
    const result = CountermeasurePackageSchema.safeParse(countermeasurePackage);
    if (result.success) {
      console.log('✅ 元データが有効な形式です:', result.data);
      return result.data;
    }
    
    // 既存データを新しい形式に変換を試行
    const convertedData = convertExistingCountermeasureData(countermeasurePackage);
    
    if (convertedData) {
      console.log('✅ データ変換成功:', convertedData);
      return convertedData;
    }
    
    console.log('⚠️ データ変換失敗、安全なフォールバック:', countermeasurePackage);
    // 最後の手段として、安全な形式で返す
    return {
      id: countermeasurePackage.id || `fallback-${Date.now()}`,
      nodeId: countermeasurePackage.nodeId || 'unknown',
      category: countermeasurePackage.category || 'process',
      shortTerm: [],
      mediumTerm: [],
      longTerm: [],
      preventive: [],
      monitoring: {
        frequency: 'monthly' as const,
        metrics: [],
        thresholds: [],
        reviewCycle: 30
      }
    };
  }, [countermeasurePackage]);

  // 安全なデータ取得
  const safeShortTerm = validateCountermeasures(processedPackage.shortTerm || []) 
    ? processedPackage.shortTerm 
    : [];
  const safeMediumTerm = validateCountermeasures(processedPackage.mediumTerm || []) 
    ? processedPackage.mediumTerm 
    : [];
  const safeLongTerm = validateCountermeasures(processedPackage.longTerm || []) 
    ? processedPackage.longTerm 
    : [];
  const safePreventive = validateCountermeasures(processedPackage.preventive || []) 
    ? processedPackage.preventive 
    : [];

  // デバッグ: データ構造を確認（③コンポーネント頭）
  console.log('③ CountermeasureDisplay 処理後データ:', {
    original: countermeasurePackage,
    processed: processedPackage,
    // 安全データの詳細
    safeShortTermLength: safeShortTerm?.length,
    safeMediumTermLength: safeMediumTerm?.length,
    safeLongTermLength: safeLongTerm?.length,
    safePreventiveLength: safePreventive?.length,
    // サンプルデータ
    shortTermSample: safeShortTerm?.[0],
    validation: {
      shortTermValid: validateCountermeasures(processedPackage.shortTerm || []),
      mediumTermValid: validateCountermeasures(processedPackage.mediumTerm || []),
      longTermValid: validateCountermeasures(processedPackage.longTerm || []),
      preventiveValid: validateCountermeasures(processedPackage.preventive || []),
    }
  });
  
  // さらに詳細なデバッグ: 各配列の中身
  console.log('③ Safe arrays detail:', {
    safeShortTerm,
    safeMediumTerm,
    safeLongTerm,
    safePreventive
  });

  // 優先度に基づく色を取得
  const getPriorityColor = (priority: 'high' | 'medium' | 'low') => {
    const colors = {
      high: 'bg-red-100 text-red-800 border-red-200',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      low: 'bg-green-100 text-green-800 border-green-200',
    };
    return colors[priority];
  };

  // 優先度ラベルを取得
  const getPriorityLabel = (priority: 'high' | 'medium' | 'low') => {
    const labels = {
      high: t('priority.high'),
      medium: t('priority.medium'),
      low: t('priority.low'),
    };
    return labels[priority];
  };

  // 対策の総数を計算（安全なアクセス）
  const totalMeasures = 
    (safeShortTerm?.length || 0) +
    (safeMediumTerm?.length || 0) +
    (safeLongTerm?.length || 0) +
    (safePreventive?.length || 0);

  // 対策カードコンポーネント（children propsを禁止して誤用を防止）
  const MeasureCard = ({ measure, type }: { 
    measure: Partial<Countermeasure> & { id?: string }; 
    type: string; 
    children?: never; 
  }) => {
    // デバッグログは本番環境では無効化
    if (process.env.NODE_ENV === 'development') {
      console.log('④ MeasureCard received:', { 
        measure, 
        type, 
        measureType: typeof measure,
        measureKeys: measure ? Object.keys(measure) : null,
        isValidMeasure: measure && typeof measure === 'object' && 'description' in measure
      });
    }
    
    // descriptionまたはtextフィールドを取得（オブジェクト形式も対応）
    let description = 'No description';
    if (typeof measure.description === 'object' && measure.description !== null) {
      const descObj = measure.description as Record<string, any>;
      description = descObj.description || 
                   descObj.text || 
                   descObj.content || 
                   descObj.title ||
                   descObj.value ||
                   JSON.stringify(measure.description);
    } else if (typeof measure.description === 'string') {
      description = measure.description;
    } else if ((measure as any).text) {
      description = (measure as any).text;
    }
    const priority = measure.priority || 'medium';
    const estimatedDays = measure.estimatedDays || 0;
    
    return (
    <Card className="mb-3 hover:shadow-md transition-shadow">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between mb-2">
          <h4 className="font-medium text-gray-900 flex-1">{description}</h4>
          <Badge className={getPriorityColor(priority as 'high' | 'medium' | 'low')}>
            {getPriorityLabel(priority as 'high' | 'medium' | 'low')}
          </Badge>
        </div>
        
        {/* 理由・根拠の表示 */}
        {measure.rationale && (
          <div className="mb-3 p-2 bg-blue-50 border-l-4 border-blue-200 rounded-r">
            <p className="text-sm text-blue-800">
              <span className="font-medium">{tCounter('reason_for_selection')}</span> {measure.rationale}
            </p>
          </div>
        )}
        
        {/* 日数やリソース情報は意味のある値がある場合のみ表示 */}
        {(estimatedDays > 0 || (Array.isArray(measure.requiredResources) && measure.requiredResources.length > 0)) && (
          <div className="grid grid-cols-2 gap-3 mt-3 text-sm">
            {estimatedDays > 0 && (
              <div className="flex items-center text-gray-600">
                <Calendar className="h-4 w-4 mr-1" />
                <span>{estimatedDays} {t('days')}</span>
              </div>
            )}
            
            {Array.isArray(measure.requiredResources) && measure.requiredResources.length > 0 && (
              <div className="flex items-center text-gray-600">
                <Users className="h-4 w-4 mr-1" />
                <span>{measure.requiredResources.length} {t('resources')}</span>
              </div>
            )}
          </div>
        )}
        
        <div className="mt-3 space-y-2">
          {/* デフォルト値の「効果を測定中」は表示しない */}
          {measure.expectedEffect && measure.expectedEffect !== '効果を測定中' && (
            <div className="flex items-start">
              <TrendingUp className="h-4 w-4 mr-1 text-green-600 mt-0.5" />
              <p className="text-sm text-gray-700">
                <span className="font-medium">{tCounter('expected_effect')}</span> {measure.expectedEffect}
              </p>
            </div>
          )}
          
          {measure.kpi && (
            <div className="flex items-start">
              <Target className="h-4 w-4 mr-1 text-blue-600 mt-0.5" />
              <p className="text-sm text-gray-700">
                <span className="font-medium">{tCounter('effectiveness_indicator')}</span> {measure.kpi}
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
    );
  };

  return (
    <div className="space-y-4">
      {/* ヘッダー */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          {tCounter('package_title')}
        </h2>
        <p className="text-gray-600">
          {tCounter('for_cause')}: <span className="font-medium">{nodeName}</span>
        </p>
        <p className="text-sm text-gray-500">
          {t('analysis.depth')}: {depth}/8
        </p>
      </div>

      {/* タブナビゲーション */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab}>
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="overview">{tCounter('overview')}</TabsTrigger>
          <TabsTrigger value="shortTerm">{tCounter('short_term')}</TabsTrigger>
          <TabsTrigger value="mediumTerm">{tCounter('medium_term')}</TabsTrigger>
          <TabsTrigger value="longTerm">{tCounter('long_term')}</TabsTrigger>
          <TabsTrigger value="monitoring">{tCounter('monitoring')}</TabsTrigger>
        </TabsList>

        {/* 概要タブ */}
        <TabsContent value="overview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{tCounter('summary')}</CardTitle>
              <CardDescription>
                {tCounter('total_measures', { count: totalMeasures })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <Clock className="h-8 w-8 mx-auto mb-2 text-blue-600" />
                  <p className="text-2xl font-bold">{safeShortTerm?.length || 0}</p>
                  <p className="text-sm text-gray-600">{tCounter('short_term')}</p>
                </div>
                
                <div className="text-center">
                  <Calendar className="h-8 w-8 mx-auto mb-2 text-green-600" />
                  <p className="text-2xl font-bold">{safeMediumTerm?.length || 0}</p>
                  <p className="text-sm text-gray-600">{tCounter('medium_term')}</p>
                </div>
                
                <div className="text-center">
                  <Target className="h-8 w-8 mx-auto mb-2 text-purple-600" />
                  <p className="text-2xl font-bold">{safeLongTerm?.length || 0}</p>
                  <p className="text-sm text-gray-600">{tCounter('long_term')}</p>
                </div>
                
                <div className="text-center">
                  <Shield className="h-8 w-8 mx-auto mb-2 text-orange-600" />
                  <p className="text-2xl font-bold">{safePreventive?.length || 0}</p>
                  <p className="text-sm text-gray-600">{tCounter('preventive')}</p>
                </div>
              </div>
              
              <Separator className="my-4" />
              
              {/* 優先度分布 */}
              <div className="space-y-2">
                <h4 className="font-medium text-gray-900">{tCounter('priority_distribution')}</h4>
                {['high', 'medium', 'low'].map((priority) => {
                  const count = [
                    ...(safeShortTerm || []),
                    ...(safeMediumTerm || []),
                    ...(safeLongTerm || []),
                    ...(safePreventive || []),
                  ].filter(m => m && typeof m === 'object' && m.priority === priority).length;
                  
                  const percentage = totalMeasures > 0 ? (count / totalMeasures) * 100 : 0;
                  
                  return (
                    <div key={priority} className="flex items-center gap-2">
                      <span className="w-20 text-sm">{getPriorityLabel(priority as any)}</span>
                      <Progress value={percentage} className="flex-1" />
                      <span className="text-sm text-gray-600 w-10">{count}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 予防策 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Shield className="h-5 w-5 mr-2 text-orange-600" />
                {tCounter('preventive_measures')}
              </CardTitle>
              <CardDescription>
                {tCounter('prevent_recurrence')}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {Array.isArray(safePreventive) && safePreventive.length > 0 ? (
                safePreventive.map((measure, index) => (
                  <MeasureCard key={measure.id || `preventive-${index}`} measure={measure} type="preventive" />
                ))
              ) : (
                <p className="text-gray-500">{tCounter('no_preventive_data')}</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 短期対策タブ */}
        <TabsContent value="shortTerm" className="space-y-4">
          <Alert>
            <Clock className="h-4 w-4" />
            <AlertTitle>{tCounter('immediate_action')}</AlertTitle>
            <AlertDescription>
              {tCounter('implement_within_week')}
            </AlertDescription>
          </Alert>
          
          {Array.isArray(safeShortTerm) && safeShortTerm.length > 0 ? (
            safeShortTerm.map((measure, index) => (
              <MeasureCard key={measure.id || `shortTerm-${index}`} measure={measure} type="shortTerm" />
            ))
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <p className="text-gray-500">{tCounter('no_short_term_data')}</p>
            </div>
          )}
        </TabsContent>

        {/* 中期対策タブ */}
        <TabsContent value="mediumTerm" className="space-y-4">
          <Alert>
            <Calendar className="h-4 w-4" />
            <AlertTitle>{tCounter('systematic_improvement')}</AlertTitle>
            <AlertDescription>
              {tCounter('implement_1_3_months')}
            </AlertDescription>
          </Alert>
          
          {Array.isArray(safeMediumTerm) && safeMediumTerm.length > 0 ? (
            safeMediumTerm.map((measure, index) => (
              <MeasureCard key={measure.id || `mediumTerm-${index}`} measure={measure} type="mediumTerm" />
            ))
          ) : (
            <p className="text-gray-500">{tCounter('no_medium_term_data')}</p>
          )}
        </TabsContent>

        {/* 長期対策タブ */}
        <TabsContent value="longTerm" className="space-y-4">
          <Alert>
            <Target className="h-4 w-4" />
            <AlertTitle>{tCounter('fundamental_solution')}</AlertTitle>
            <AlertDescription>
              {tCounter('implement_over_3_months')}
            </AlertDescription>
          </Alert>
          
          {Array.isArray(safeLongTerm) && safeLongTerm.length > 0 ? (
            safeLongTerm.map((measure, index) => (
              <MeasureCard key={measure.id || `longTerm-${index}`} measure={measure} type="longTerm" />
            ))
          ) : (
            <p className="text-gray-500">{tCounter('no_long_term_data')}</p>
          )}
        </TabsContent>

        {/* モニタリングタブ */}
        <TabsContent value="monitoring" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Eye className="h-5 w-5 mr-2 text-blue-600" />
                {t('monitoring_plan')}
              </CardTitle>
              <CardDescription>
                {t('continuous_monitoring')}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">{t('frequency')}</p>
                  <Badge variant="outline">
                    {t(`frequency.${countermeasurePackage.monitoring?.frequency || 'monthly'}`)}
                  </Badge>
                </div>
                
                <div>
                  <p className="text-sm text-gray-600 mb-1">{t('review_cycle')}</p>
                  <Badge variant="outline">
                    {countermeasurePackage.monitoring?.reviewCycle || 30} {t('days')}
                  </Badge>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="font-medium mb-2">{t('monitoring_metrics')}</h4>
                <div className="space-y-2">
                  {Array.isArray(countermeasurePackage.monitoring?.metrics) && countermeasurePackage.monitoring.metrics.length > 0 ? (
                    countermeasurePackage.monitoring.metrics.map((metric, index) => (
                      <div key={index} className="flex items-center">
                        <BarChart3 className="h-4 w-4 mr-2 text-gray-400" />
                        <span className="text-sm">{metric}</span>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500">{t('no_monitoring_metrics')}</p>
                  )}
                </div>
              </div>
              
              {(countermeasurePackage.monitoring?.thresholds?.length || 0) > 0 && (
                <>
                  <Separator />
                  
                  <div>
                    <h4 className="font-medium mb-2">{t('alert_thresholds')}</h4>
                    <div className="space-y-2">
                      {countermeasurePackage.monitoring?.thresholds?.map((threshold, index) => (
                        <div key={index} className="grid grid-cols-3 gap-2 text-sm">
                          <span className="font-medium">{threshold?.metric || '未設定'}</span>
                          <span className="text-yellow-600">
                            <AlertTriangle className="h-3 w-3 inline mr-1" />
                            {threshold?.warning || 'N/A'}
                          </span>
                          <span className="text-red-600">
                            <AlertTriangle className="h-3 w-3 inline mr-1" />
                            {threshold?.critical || 'N/A'}
                          </span>
                        </div>
                      )) || <p className="text-gray-500">{t('no_threshold_data')}</p>}
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}