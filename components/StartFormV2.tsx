/**
 * 分析開始フォーム V2
 * 新しい操作フローに対応（OSS版）
 */

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAnalysisStoreV2 } from '@/store/analysisStoreV2';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { INDUSTRY_KEYS, type IndustryKey, type FrameworkId } from '@/types';
import { getFrameworkOptions, getFrameworksForIndustry, getAutoFramework, type AnalysisMode, type AnalysisApproach } from '@/lib/frameworks';
import { Grid, Zap, Edit3, CheckCircle, AlertCircle, GitBranch, Network, Shield, Star } from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { TutorialGuide, HelpButton } from './TutorialGuide';
import { useTutorial } from '@/hooks/useTutorial';
import { useTranslation } from 'react-i18next';
import { checkPrivacy } from '@/lib/privacy';
import { validateProblemInput, formatValidationMessage } from '@/lib/validation';
import { SavedAnalysesList } from '@/components/SavedAnalysesList';

interface StartFormV2Props {
  locale?: 'ja' | 'en' | 'zh';
}

export function StartFormV2({ locale = 'ja' }: StartFormV2Props) {
  const router = useRouter();
  const { startNewAnalysis } = useAnalysisStoreV2();
  const { t, i18n } = useTranslation(['common', 'analysis']);
  const {
    isTutorialOpen,
    openTutorial,
    closeTutorial,
    completeTutorial,
    skipTutorial,
  } = useTutorial();

  // 言語設定の初期化
  useEffect(() => {
    if (locale && i18n.language !== locale) {
      i18n.changeLanguage(locale);
    }
  }, [locale, i18n]);

  // 分析画面への動的パス生成（OSS版はロケール別ルーティングなし）
  const getAnalysisPath = () => '/analysis';

  const [industry, setIndustry] = useState<IndustryKey | ''>('');
  const [analysisApproach, setAnalysisApproach] = useState<AnalysisApproach>('auto');
  const [frameworkId, setFrameworkId] = useState<FrameworkId>('general');
  const [customAnalysisFocus, setCustomAnalysisFocus] = useState('');
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('why5');
  const [problem, setProblem] = useState('');
  const [errors, setErrors] = useState<{ industry?: string; problem?: string; customFocus?: string }>({});

  // フレームワーク選択肢（言語対応・業種推奨付き）
  const frameworkOptions = getFrameworkOptions(locale, industry || undefined);

  // 業種変更時にフレームワーク推奨を自動選択（アプローチに応じて）
  useEffect(() => {
    if (industry) {
      if (analysisApproach === 'auto') {
        // おまかせモード：getAutoFrameworkで最適なフレームワークを自動選択
        const autoSelected = getAutoFramework(industry);
        setFrameworkId(autoSelected);
      } else if (analysisApproach === 'framework') {
        // フレームワーク指定モード：推奨リストの先頭を選択
        const recommended = getFrameworksForIndustry(industry);
        if (recommended.length > 0) {
          setFrameworkId(recommended[0]);
        }
      }
      // customモードではフレームワークは使用しない（generalをデフォルトで維持）
    }
  }, [industry, analysisApproach]);

  const [privacyProtectionEnabled, setPrivacyProtectionEnabled] = useState(true);
  const [privacyWarning, setPrivacyWarning] = useState<string | null>(null);

  /**
   * フォームのバリデーション
   */
  const validate = (): boolean => {
    const newErrors: typeof errors = {};

    if (!industry) {
      newErrors.industry = t('analysis:form.errors.industry_required');
    }

    // カスタムモードの場合、分析観点の入力を必須とする
    if (analysisApproach === 'custom' && !customAnalysisFocus.trim()) {
      newErrors.customFocus = '分析の観点を入力してください';
    }

    // 問題文の詳細バリデーション
    const problemValidation = validateProblemInput(problem);
    if (!problemValidation.isValid) {
      const { errorMessage } = formatValidationMessage(problemValidation);
      newErrors.problem = errorMessage || t('analysis:form.errors.problem_required');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  /**
   * 手動分析開始処理
   */
  const handleStart = () => {
    if (!validate()) return;

    const problemValidation = validateProblemInput(problem);
    const cleanedProblem = problemValidation.cleanedValue || problem.trim();

    startNewAnalysis(industry as IndustryKey, cleanedProblem, frameworkId);
    router.push(getAnalysisPath());
  };

  /**
   * AI自動分析を実行
   */
  const handleAutoAnalysis = () => {
    if (!validate()) return;

    const problemValidation = validateProblemInput(problem);
    const cleanedProblem = problemValidation.cleanedValue || problem.trim();

    startNewAnalysis(industry as IndustryKey, cleanedProblem, frameworkId);

    const queryParams = new URLSearchParams({
      industry: industry as string,
      problem: cleanedProblem,
      frameworkId,
      analysisMode,
      generating: 'true'
    });

    sessionStorage.setItem('autoAnalysisRequest', JSON.stringify({
      industry,
      problem: cleanedProblem,
      frameworkId,
      analysisMode,
      ...(analysisApproach === 'custom' && customAnalysisFocus ? { customAnalysisFocus } : {}),
    }));

    router.push(`/auto-analysis?${queryParams.toString()}`);
  };

  // 業種別サンプル問題データ（多言語対応）
  const sampleProblems = {
    ja: {
    manufacturing: [
      '製造ライン3番の半導体チップ検査工程で不良品検出率が従来の1.2%から3.8%に急増し、最終検査での再検査コストが月間800万円増加している問題',
      '生産ラインA系統の稼働率が目標85%から68%に低下し、月間生産計画に対する遅延が累計120時間に達している製造効率悪化の課題',
      '主要製造設備の予期しない停止が週2回から週8回に増加し、修理対応時間が平均45分から180分に延長している設備保全上の問題'
    ],
    construction: [
      '建設現場での安全管理体制において軽微事故発生件数が月2件から月8件に増加し、作業中断時間が累計40時間から160時間に拡大している労働安全上の課題',
      '鉄筋コンクリート工事の品質検査で基準値を下回る箇所が従来の5%から18%に急増し、手直し工事による工期遅延が45日間発生している品質管理の問題',
      '資材調達の遅延により現場作業の待機時間が1日平均30分から150分に増加し、全体工程への影響が月間20日の遅れとなっている調達管理上の課題'
    ],
    food_beverage: [
      '食品製造ラインでの温度管理不備により製品廃棄量が月間500kgから1800kgに急増し、食品安全基準違反のリスクが高まっている品質管理の問題',
      'レストランでの食材ロス率が売上に対して12%から28%に悪化し、月間廃棄コストが180万円から420万円に増加している食材管理効率の課題',
      '製品パッケージング工程での異物混入検出率が0.01%から0.08%に上昇し、回収対応コストが月間50万円から280万円に膨らんでいる品質保証の問題'
    ],
    service: [
      'カスタマーサポートセンターでの電話応答時間が従来の平均28秒から67秒に悪化し、顧客満足度調査で応答品質評価が4.2から3.1に低下している状況',
      'サービススタッフの月間離職率が8%から22%に急増し、新人研修コストが月間120万円から380万円に増加している人材管理上の課題',
      '店舗でのサービス提供時間が1件あたり平均15分から35分に延長し、ピーク時間の待ち行列が平均8人から25人に増加している運営効率の問題'
    ],
    healthcare: [
      '入院患者の与薬ミス発生率が月間0.3件から1.2件に増加し、インシデント報告書の作成時間が看護師1人当たり週15分から45分に増大している問題',
      '外来患者の平均待ち時間が45分から120分に延長し、患者満足度調査での待ち時間評価が3.8から2.1に大幅に低下している医療サービスの課題',
      'MRI装置の故障発生頻度が月1回から月4回に増加し、検査予約のキャンセルによる収益損失が月間150万円から580万円に拡大している設備管理の問題'
    ],
    finance: [
      '銀行の融資審査システムの処理時間が平均2時間から6時間に延長し、顧客からの審査遅延に関する苦情が月20件から85件に急増している業務効率の課題',
      'オンライン取引システムでの接続エラー発生率が0.5%から2.8%に上昇し、顧客取引機会の損失による月間収益減少が380万円に達している技術的問題',
      '新規口座開設手続きの完了時間が平均20分から55分に延長し、待機顧客数がピーク時に平均15人から42人に増加している窓口業務効率の問題'
    ],
    education: [
      '小学校での児童の授業集中時間が45分から25分に低下し、学習到達度テストの平均点が78点から65点に下降している教育効果の課題',
      '教員の授業準備時間が1日平均90分から180分に増加し、超過勤務時間が月間20時間から55時間に拡大している労働環境上の問題',
      '学校給食での食べ残し量が1日平均15kgから38kgに増加し、食材費に対する廃棄率が18%から35%に悪化している給食運営効率の課題'
    ],
    retail: [
      '店舗レジでの会計処理時間が1件平均90秒から180秒に延長し、ピーク時間帯の待ち行列が12人から28人まで増加して売上機会損失が発生している状況',
      '商品在庫回転率が月6回から月3.2回に低下し、デッドストック金額が月間180万円から480万円に増加している在庫管理効率の問題',
      '店舗スタッフの接客応対時間が1人当たり平均8分から18分に延長し、同時対応可能な顧客数が減少して売上効率が低下している運営上の課題'
    ],
    technology: [
      'Webサービスの応答時間が平均1.2秒から4.8秒に悪化し、システムダウンタイムが月間0.5時間から3.2時間に増加してユーザー離脱率が15%上昇している技術的問題',
      'ソフトウェア開発プロジェクトでのバグ検出率がコードレビュー後に0.8件/100行から2.3件/100行に増加し、リリース遅延が累計35日発生している品質管理の課題',
      'セキュリティインシデントの検知時間が平均15分から65分に延長し、月間セキュリティアラート数が180件から520件に急増している情報セキュリティ管理の問題'
    ],
    transportation: [
      '配送トラックの燃料消費量が1km当たり8.5リットルから12.3リットルに悪化し、月間配送コストが320万円から510万円に増加している運行効率低下の問題',
      '宅配便の配送遅延率が2%から8%に悪化し、顧客からの配送遅延に関する苦情が月間15件から68件に急増している配送サービス品質の課題',
      '運送車両の予防保全整備間隔の遵守率が95%から78%に低下し、故障による緊急修理費用が月間80万円から280万円に増加している車両管理の問題'
    ]
    },
    en: {
      manufacturing: [
        'Defect detection rate in semiconductor chip inspection process on production line 3 increased from 1.2% to 3.8%, causing monthly re-inspection costs to rise by 8 million yen',
        'Production line A system efficiency dropped from target 85% to 68%, with cumulative delays of 120 hours against monthly production plans',
        'Unexpected equipment shutdowns increased from 2 to 8 times per week, with repair response time extending from 45 to 180 minutes'
      ],
      construction: [
        'Safety incidents at construction sites increased from 2 to 8 per month, with work interruption time expanding from 40 to 160 cumulative hours',
        'Quality inspection failures in reinforced concrete work increased from 5% to 18%, causing 45-day delays due to rework',
        'Material procurement delays increased daily standby time from 30 to 150 minutes, causing 20-day project delays monthly'
      ],
      food_beverage: [
        'Product waste due to temperature control issues increased from 500kg to 1800kg monthly, raising food safety violation risks',
        'Restaurant food waste rate worsened from 12% to 28% of sales, with monthly waste costs rising from 1.8M to 4.2M yen',
        'Foreign object detection in packaging increased from 0.01% to 0.08%, with recall costs rising from 500K to 2.8M yen monthly'
      ],
      service: [
        'Customer support phone response time worsened from 28 to 67 seconds, with satisfaction ratings dropping from 4.2 to 3.1',
        'Monthly staff turnover increased from 8% to 22%, with training costs rising from 1.2M to 3.8M yen monthly',
        'Service delivery time per case extended from 15 to 35 minutes, with peak-hour queues increasing from 8 to 25 people'
      ],
      healthcare: [
        'Medication error rate increased from 0.3 to 1.2 cases monthly, with incident reporting time per nurse rising from 15 to 45 minutes weekly',
        'Outpatient average waiting time extended from 45 to 120 minutes, with satisfaction ratings dropping from 3.8 to 2.1',
        'MRI equipment failures increased from monthly to 4 times monthly, with revenue loss from cancellations rising from 1.5M to 5.8M yen'
      ],
      finance: [
        'Bank loan processing time extended from 2 to 6 hours, with customer complaints about delays rising from 20 to 85 monthly',
        'Online trading system connection errors increased from 0.5% to 2.8%, causing 3.8M yen monthly revenue loss',
        'New account opening completion time extended from 20 to 55 minutes, with peak customer queues rising from 15 to 42 people'
      ],
      education: [
        'Student attention span decreased from 45 to 25 minutes, with average test scores dropping from 78 to 65 points',
        'Teacher lesson preparation time increased from 90 to 180 minutes daily, with overtime rising from 20 to 55 hours monthly',
        'School lunch waste increased from 15kg to 38kg daily, with waste rate rising from 18% to 35% of food costs'
      ],
      retail: [
        'Checkout processing time per customer extended from 90 to 180 seconds, with peak-hour queues rising from 12 to 28 people',
        'Inventory turnover rate decreased from 6 to 3.2 times monthly, with dead stock rising from 1.8M to 4.8M yen',
        'Staff customer service time per person extended from 8 to 18 minutes, reducing simultaneous customer capacity'
      ],
      technology: [
        'Web service response time worsened from 1.2 to 4.8 seconds, with system downtime increasing from 0.5 to 3.2 hours monthly',
        'Software development bug detection rate increased from 0.8 to 2.3 per 100 lines post-review, causing 35-day release delays',
        'Security incident detection time extended from 15 to 65 minutes, with monthly alerts rising from 180 to 520'
      ],
      transportation: [
        'Delivery truck fuel consumption worsened from 8.5 to 12.3 liters per km, with monthly costs rising from 3.2M to 5.1M yen',
        'Package delivery delay rate worsened from 2% to 8%, with customer complaints rising from 15 to 68 monthly',
        'Vehicle preventive maintenance compliance dropped from 95% to 78%, with emergency repair costs rising from 800K to 2.8M yen monthly'
      ]
    },
    zh: {
      manufacturing: [
        '3号生产线半导体芯片检查工序的不良品检出率从1.2%急增至3.8%，最终检查的重检成本每月增加800万日元',
        '生产线A系统的运转率从目标85%下降至68%，相对月度生产计划的延迟累计达120小时',
        '主要制造设备的意外停机从每周2次增加到8次，维修响应时间从平均45分钟延长至180分钟'
      ],
      construction: [
        '建设现场安全管理体制中轻微事故发生件数从每月2件增加到8件，作业中断时间从累计40小时扩大到160小时',
        '钢筋混凝土工程的质量检查中低于基准值的部位从5%急增至18%，因返工造成45天工期延误',
        '材料采购延误导致现场作业等待时间从每天平均30分钟增加到150分钟，对整体工程影响为每月20天延误'
      ],
      food_beverage: [
        '食品制造生产线温度管理不当导致产品废弃量从每月500公斤急增至1800公斤，食品安全标准违反风险提高',
        '餐厅食材损耗率相对销售额从12%恶化至28%，每月废弃成本从180万日元增加到420万日元',
        '产品包装工序异物混入检出率从0.01%上升至0.08%，召回应对成本从每月50万日元膨胀至280万日元'
      ],
      service: [
        '客户支持中心电话响应时间从平均28秒恶化至67秒，客户满意度调查中响应质量评价从4.2降至3.1',
        '服务员工每月离职率从8%急增至22%，新人培训成本从每月120万日元增加到380万日元',
        '店铺服务提供时间从每件平均15分钟延长至35分钟，高峰时间等待队列从平均8人增加到25人'
      ],
      healthcare: [
        '住院患者给药错误发生率从每月0.3件增加到1.2件，事故报告书制作时间每名护士每周从15分钟增加到45分钟',
        '门诊患者平均等待时间从45分钟延长至120分钟，患者满意度调查中等待时间评价从3.8大幅降至2.1',
        'MRI设备故障发生频率从每月1次增加到4次，因检查预约取消造成的收益损失从每月150万日元扩大到580万日元'
      ],
      finance: [
        '银行融资审查系统处理时间从平均2小时延长至6小时，客户关于审查延误的投诉从每月20件急增至85件',
        '在线交易系统连接错误发生率从0.5%上升至2.8%，客户交易机会损失导致每月收益减少380万日元',
        '新开户手续完成时间从平均20分钟延长至55分钟，高峰期等候客户数从平均15人增加到42人'
      ],
      education: [
        '小学生课堂集中时间从45分钟下降至25分钟，学习达标度测试平均分从78分下降至65分',
        '教员授课准备时间从每天平均90分钟增加到180分钟，超时工作时间从每月20小时扩大到55小时',
        '学校午餐剩余量从每天平均15公斤增加到38公斤，相对食材费的废弃率从18%恶化至35%'
      ],
      retail: [
        '店铺收银台结算处理时间从每件平均90秒延长至180秒，高峰时段等待队列从12人增加到28人',
        '商品库存周转率从每月6次下降至3.2次，呆滞库存金额从每月180万日元增加到480万日元',
        '店铺员工接客应对时间从每人平均8分钟延长至18分钟，同时应对客户数减少导致销售效率下降'
      ],
      technology: [
        'Web服务响应时间从平均1.2秒恶化至4.8秒，系统停机时间从每月0.5小时增加到3.2小时',
        '软件开发项目代码审查后bug检出率从0.8件/100行增加到2.3件/100行，发布延误累计35天',
        '安全事件检知时间从平均15分钟延长至65分钟，每月安全警报数从180件急增至520件'
      ],
      transportation: [
        '配送卡车燃料消耗量从每公里8.5升恶化至12.3升，每月配送成本从320万日元增加到510万日元',
        '宅配便配送延误率从2%恶化至8%，客户关于配送延误的投诉从每月15件急增至68件',
        '运输车辆预防保全整备间隔遵守率从95%下降至78%，因故障产生的紧急维修费用从每月80万日元增加到280万日元'
      ]
    }
  };

  /**
   * サンプル問題を設定（業種別ランダム抽出・多言語対応）
   */
  const setSampleProblem = () => {
    // 現在の言語に対応するサンプル問題を取得
    const currentLanguageProblems = sampleProblems[locale] || sampleProblems.ja;

    // ランダムな業種を選択
    const industries = Object.keys(currentLanguageProblems) as (keyof typeof currentLanguageProblems)[];
    const randomIndustry = industries[Math.floor(Math.random() * industries.length)];

    // 選択された業種のサンプル問題からランダム選択
    const problems = currentLanguageProblems[randomIndustry];
    const randomProblem = problems[Math.floor(Math.random() * problems.length)];

    setIndustry(randomIndustry as IndustryKey);
    setProblem(randomProblem);
  };

  /**
   * チュートリアルでサンプル問題を使用して開始
   */
  const handleStartWithSample = (sampleIndustry: string, sampleProblem: string) => {
    setIndustry(sampleIndustry as IndustryKey);
    setProblem(sampleProblem);

    // チュートリアル完了をマーク
    completeTutorial();

    // サンプル業種に基づくフレームワーク推奨を取得
    const sampleFramework = getFrameworksForIndustry(sampleIndustry)[0] || 'general';

    startNewAnalysis(sampleIndustry as IndustryKey, sampleProblem, sampleFramework);
    router.push(getAnalysisPath());
  };

  /**
   * チュートリアルを閉じる時の処理
   */
  const handleTutorialClose = (open: boolean) => {
    if (!open) {
      skipTutorial();
    }
    closeTutorial();
  };

  /**
   * 再分析（保存済みの分析と同じ条件で新規プロジェクトを作成）
   */
  const handleReanalyze = (savedIndustry: string, savedProblem: string, savedFramework: string) => {
    // フォームに値をセット（UI表示用）
    setIndustry(savedIndustry as IndustryKey);
    setProblem(savedProblem);
    setFrameworkId(savedFramework as FrameworkId);
    setErrors({}); // エラーをクリア

    const problemValidation = validateProblemInput(savedProblem);
    const cleanedProblem = problemValidation.cleanedValue || savedProblem.trim();

    startNewAnalysis(savedIndustry as IndustryKey, cleanedProblem, savedFramework as FrameworkId);
    router.push(getAnalysisPath());
  };

  return (
    <>
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-2xl animate-fade-in">

        {/* トップナビゲーション */}
        <div className="flex justify-end items-center mb-6">
          <div className="flex items-center gap-3">
            {/* ヘルプボタン */}
            <HelpButton onOpenTutorial={openTutorial} />
          </div>
        </div>

        {/* ヘッダー */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="p-3 bg-blue-100 rounded-full animate-pulse-ring">
              <Grid className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t('common:app_title')}
          </h1>
          <p className="text-gray-600">
            {t('common:app_subtitle')}
          </p>
        </div>

        {/* 保存済み分析リスト（目立つ位置に配置） */}
        <SavedAnalysesList
          locale={locale}
          onReanalyze={handleReanalyze}
        />

        {/* メインカード */}
        <Card className="shadow-lg hover:shadow-xl transition-shadow duration-300">
          <CardHeader>
            <CardTitle>{t('analysis:form.title')}</CardTitle>
            <CardDescription>
              {t('analysis:form.description')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* 業種選択 */}
            <div className="space-y-2">
              <Label htmlFor="industry">
                {t('analysis:form.industry_label')} <span className="text-red-500">*</span>
              </Label>
              <Select
                value={industry || ''}
                onValueChange={(value) => {
                  setIndustry(value as IndustryKey);
                  setErrors(prev => ({ ...prev, industry: undefined }));
                }}
              >
                <SelectTrigger
                  id="industry"
                  className={errors.industry ? 'border-red-500' : ''}
                  aria-invalid={!!errors.industry}
                  aria-describedby={errors.industry ? 'industry-error' : undefined}
                  data-testid="industry-select"
                >
                  <SelectValue placeholder={t('analysis:form.industry_placeholder')} />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRY_KEYS.map((key) => (
                    <SelectItem key={key} value={key}>
                      {t(`common:industries.${key}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.industry && (
                <p id="industry-error" role="alert" className="text-sm text-red-500 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" aria-hidden="true" />
                  {errors.industry}
                </p>
              )}
            </div>

            {/* 分析アプローチ選択 */}
            <div className="space-y-2">
              <Label>
                {t('analysis:form.approach_label', '分析アプローチ')}
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {/* おまかせモード */}
                <button
                  type="button"
                  onClick={() => setAnalysisApproach('auto')}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    analysisApproach === 'auto'
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Zap className={`h-4 w-4 ${analysisApproach === 'auto' ? 'text-green-600' : 'text-gray-500'}`} />
                    <span className={`text-sm font-medium ${analysisApproach === 'auto' ? 'text-green-800' : 'text-gray-700'}`}>
                      おまかせ
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    業種に最適なフレームワークを自動選択
                  </p>
                </button>

                {/* フレームワーク指定モード */}
                <button
                  type="button"
                  onClick={() => setAnalysisApproach('framework')}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    analysisApproach === 'framework'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Grid className={`h-4 w-4 ${analysisApproach === 'framework' ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span className={`text-sm font-medium ${analysisApproach === 'framework' ? 'text-blue-800' : 'text-gray-700'}`}>
                      フレームワーク
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    4M, 5M1E, SHELLなどから選択
                  </p>
                </button>

                {/* カスタムモード */}
                <button
                  type="button"
                  onClick={() => setAnalysisApproach('custom')}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    analysisApproach === 'custom'
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <Edit3 className={`h-4 w-4 ${analysisApproach === 'custom' ? 'text-purple-600' : 'text-gray-500'}`} />
                    <span className={`text-sm font-medium ${analysisApproach === 'custom' ? 'text-purple-800' : 'text-gray-700'}`}>
                      カスタム
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    分析観点を自由に記述
                  </p>
                </button>
              </div>
            </div>

            {/* フレームワーク選択（frameworkモードの場合のみ表示） */}
            {analysisApproach === 'framework' && (
              <div className="space-y-2">
                <Label htmlFor="framework">
                  {t('analysis:form.framework_label', '分析フレームワーク')}
                </Label>
                <Select
                  value={frameworkId}
                  onValueChange={(value) => setFrameworkId(value as FrameworkId)}
                >
                  <SelectTrigger id="framework" data-testid="framework-select">
                    <SelectValue placeholder={t('analysis:form.framework_placeholder', 'フレームワークを選択')} />
                  </SelectTrigger>
                  <SelectContent>
                    {frameworkOptions.map((option) => (
                      <SelectItem key={option.id} value={option.id}>
                        <div className="flex items-center gap-2">
                          <span>{option.name}</span>
                          {option.recommended && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                              {t('common:recommended', '推奨')}
                            </span>
                          )}
                          <span className="text-xs text-gray-500">
                            ({option.categoryCount}{t('common:categories', 'カテゴリ')})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  {frameworkOptions.find(f => f.id === frameworkId)?.description}
                </p>
              </div>
            )}

            {/* おまかせモードの場合：自動選択されたフレームワークを表示 */}
            {analysisApproach === 'auto' && industry && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-800">
                    自動選択: <strong>{frameworkOptions.find(f => f.id === frameworkId)?.name || frameworkId}</strong>
                  </span>
                </div>
                <p className="text-xs text-green-600 mt-1">
                  {frameworkOptions.find(f => f.id === frameworkId)?.description}
                </p>
              </div>
            )}

            {/* カスタムモードの場合：自由記述入力 */}
            {analysisApproach === 'custom' && (
              <div className="space-y-2">
                <Label htmlFor="customFocus">
                  分析の観点・フォーカス <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="customFocus"
                  placeholder="例: 機械故障要因に関するFTA分析、品質不良の人的要因に焦点、コスト増加の根本原因..."
                  value={customAnalysisFocus}
                  onChange={(e) => {
                    setCustomAnalysisFocus(e.target.value);
                    setErrors(prev => ({ ...prev, customFocus: undefined }));
                  }}
                  className={`min-h-[80px] ${errors.customFocus ? 'border-red-500' : ''}`}
                />
                {errors.customFocus && (
                  <p className="text-sm text-red-500 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />
                    {errors.customFocus}
                  </p>
                )}
                <p className="text-xs text-gray-500">
                  AIはこの記述に基づいて分析のカテゴリや観点を動的に生成します
                </p>
              </div>
            )}

            {/* 分析モード選択（なぜなぜ分析 vs FTA） */}
            <div className="space-y-2">
              <Label>
                {t('analysis:form.analysis_mode_label', '分析モード')}
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {/* なぜなぜ分析（5Why）モード */}
                <button
                  type="button"
                  onClick={() => setAnalysisMode('why5')}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    analysisMode === 'why5'
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <GitBranch className={`h-5 w-5 ${analysisMode === 'why5' ? 'text-blue-600' : 'text-gray-500'}`} />
                    <span className={`font-medium ${analysisMode === 'why5' ? 'text-blue-800' : 'text-gray-700'}`}>
                      なぜなぜ分析
                    </span>
                    <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                      標準
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    カテゴリ別に5段階で原因を深掘り
                  </p>
                </button>

                {/* FTA（Fault Tree Analysis）モード */}
                <button
                  type="button"
                  onClick={() => setAnalysisMode('fta')}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    analysisMode === 'fta'
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <Network className={`h-5 w-5 ${analysisMode === 'fta' ? 'text-purple-600' : 'text-gray-500'}`} />
                    <span className={`font-medium ${analysisMode === 'fta' ? 'text-purple-800' : 'text-gray-700'}`}>
                      FTA
                    </span>
                    <span className="text-xs bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded">
                      高度
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    AND/ORゲートで論理的に原因分解
                  </p>
                </button>
              </div>
              <p className="text-xs text-gray-500">
                {analysisMode === 'why5'
                  ? 'なぜなぜ分析：各カテゴリごとに一本道で5回「なぜ」を繰り返し、根本原因を特定します。'
                  : 'FTA（故障の木解析）：頂上事象からAND/ORゲートを使って論理的に原因を分解し、複雑な因果関係を可視化します。'}
              </p>
            </div>

            {/* 問題入力 */}
            <div className="space-y-2">
              <Label htmlFor="problem">
                {t('analysis:form.problem_label')} <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="problem"
                placeholder={t('analysis:form.problem_placeholder')}
                value={problem}
                onChange={(e) => {
                  const value = e.target.value;
                  setProblem(value);
                  setErrors(prev => ({ ...prev, problem: undefined }));

                  // プライバシーチェック
                  if (privacyProtectionEnabled && value) {
                    const privacyResult = checkPrivacy(value);
                    if (privacyResult.hasPrivacyRisk) {
                      setPrivacyWarning(privacyResult.summary);
                      // 自動的にマスクされたテキストを適用
                      if (privacyResult.maskedText !== value) {
                        setProblem(privacyResult.maskedText);
                      }
                    } else {
                      setPrivacyWarning(null);
                    }
                  } else {
                    setPrivacyWarning(null);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                  }
                }}
                aria-invalid={!!errors.problem}
                aria-describedby={errors.problem ? 'problem-error' : undefined}
                className={`min-h-[100px] ${errors.problem ? 'border-red-500' : ''}`}
                data-testid="problem-description"
              />
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  {errors.problem && (
                    <p id="problem-error" role="alert" className="text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" aria-hidden="true" />
                      {errors.problem}
                    </p>
                  )}

                  {/* プライバシー保護トグル */}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPrivacyProtectionEnabled(!privacyProtectionEnabled);
                        if (!privacyProtectionEnabled) {
                          setPrivacyWarning(null);
                        }
                      }}
                      className={`p-1 rounded ${privacyProtectionEnabled ? 'text-green-600' : 'text-gray-400'}`}
                      title={privacyProtectionEnabled ? t('common:privacy.protection_enabled') : t('common:privacy.protection_disabled')}
                    >
                      <Shield className="h-4 w-4" />
                    </button>
                    <span className="text-xs text-gray-600">
                      {privacyProtectionEnabled ? t('common:privacy.protection_enabled') : t('common:privacy.protection_disabled')}
                    </span>
                  </div>
                </div>
                <span className="text-xs text-gray-500">
                  {problem.length} / 200
                </span>
              </div>

              {/* プライバシー警告 */}
              {privacyWarning && (
                <Alert variant="warning" className="mt-2">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {privacyWarning}
                    <br />
                    <span className="text-lg font-medium">{t('common:privacy.auto_mask_notice')}</span>
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* サンプルボタン */}
            <Alert variant="info">
              <Star className="h-4 w-4" />
              <AlertDescription className="flex flex-col items-start">
                <span>{t('analysis:form.sample_hint')}</span>
                <Button
                  variant="link"
                  size="sm"
                  className="h-auto p-0 mt-1"
                  onClick={setSampleProblem}
                >
                  {t('analysis:form.sample_button')}
                </Button>
              </AlertDescription>
            </Alert>

            {/* AI自動分析ボタン（おすすめ） */}
            <div className="p-4 border-2 border-blue-400 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 rounded-xl">
              <div className="flex items-center justify-center space-x-2 mb-2">
                <Zap className="h-5 w-5 text-blue-600" />
                <h3 className="font-bold text-blue-800">{t('analysis:form.auto_analysis_title', 'AI完全自動分析')}</h3>
                <span className="text-xs bg-blue-600 text-white px-2 py-0.5 rounded-full font-medium">
                  {t('analysis:form.recommended', 'おすすめ')}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-3 text-center">
                {t('analysis:form.auto_analysis_description', 'AIが問題を分析し、なぜなぜツリーと対策を自動生成します')}
              </p>
              <Button
                onClick={handleAutoAnalysis}
                size="lg"
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
                data-testid="auto-analysis-button"
              >
                <Zap className="w-4 h-4 mr-2" />
                {t('analysis:form.auto_analysis_button', 'AIで自動分析を開始')}
              </Button>
            </div>

            {/* 手動分析開始ボタン */}
            <Button
              onClick={handleStart}
              size="lg"
              variant="outline"
              className="w-full"
              data-testid="start-analysis-button"
            >
              <Edit3 className="w-4 h-4 mr-2" />
              {t('analysis:form.start_button', '分析を開始')}
            </Button>
          </CardContent>
        </Card>

        {/* フッター情報 */}
        <div className="mt-8 text-center text-sm text-gray-500">
          <p>{t('analysis:form.iso_compliance')}</p>
        </div>
      </div>
    </div>

    {/* チュートリアルガイド */}
    <TutorialGuide
      open={isTutorialOpen}
      onOpenChange={handleTutorialClose}
      onStartWithSample={handleStartWithSample}
    />

    </>
  );
}
