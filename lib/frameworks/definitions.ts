/**
 * フレームワーク定義
 * 6つの分析フレームワークのカテゴリと設定
 */

import { Framework, CategoryDefinition } from './types';

/**
 * 4M分析 - 製造業標準
 * Man（人）・Machine（機械）・Material（材料）・Method（方法）
 */
export const FRAMEWORK_4M: Framework = {
  id: '4m',
  name: {
    ja: '4M分析',
    en: '4M Analysis',
    zh: '4M分析',
  },
  description: {
    ja: '製造業で広く使用される標準的な要因分類。人・機械・材料・方法の4つの観点から原因を分析します。',
    en: 'Standard classification widely used in manufacturing. Analyzes causes from four perspectives: Man, Machine, Material, and Method.',
    zh: '制造业广泛使用的标准分类法。从人员、机器、材料、方法四个角度分析原因。',
  },
  categories: [
    {
      key: 'man',
      label: { ja: '人（Man）', en: 'Man', zh: '人员' },
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      icon: 'User',
      description: {
        ja: '作業者のスキル、教育、意識、体調など人的要因',
        en: 'Human factors including skills, training, awareness, and condition',
        zh: '操作人员的技能、培训、意识、身体状况等人为因素',
      },
      examples: {
        ja: 'スキル不足、教育訓練不足、注意力低下、疲労',
        en: 'Skill shortage, lack of training, reduced attention, fatigue',
        zh: '技能不足、培训不够、注意力下降、疲劳',
      },
    },
    {
      key: 'machine',
      label: { ja: '機械（Machine）', en: 'Machine', zh: '机器' },
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      icon: 'Cog',
      description: {
        ja: '設備、機械、工具の状態や性能に関する要因',
        en: 'Factors related to equipment, machinery, and tool condition or performance',
        zh: '设备、机器、工具的状态和性能相关因素',
      },
      examples: {
        ja: '設備故障、メンテナンス不足、精度低下、劣化',
        en: 'Equipment failure, lack of maintenance, reduced accuracy, deterioration',
        zh: '设备故障、维护不足、精度下降、老化',
      },
    },
    {
      key: 'material',
      label: { ja: '材料（Material）', en: 'Material', zh: '材料' },
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      icon: 'Package',
      description: {
        ja: '原材料、部品、消耗品の品質や特性に関する要因',
        en: 'Factors related to quality or characteristics of raw materials, parts, and consumables',
        zh: '原材料、零件、消耗品的质量和特性相关因素',
      },
      examples: {
        ja: '材料不良、規格外品、ロット差異、保管状態',
        en: 'Defective materials, out-of-spec items, lot variations, storage conditions',
        zh: '材料不良、规格外品、批次差异、存储状态',
      },
    },
    {
      key: 'method',
      label: { ja: '方法（Method）', en: 'Method', zh: '方法' },
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      icon: 'FileText',
      description: {
        ja: '作業手順、標準、プロセスに関する要因',
        en: 'Factors related to work procedures, standards, and processes',
        zh: '作业程序、标准、流程相关因素',
      },
      examples: {
        ja: '手順書不備、標準化不足、工程設計ミス',
        en: 'Inadequate procedures, lack of standardization, process design errors',
        zh: '程序书不完善、标准化不足、工艺设计错误',
      },
    },
  ],
  applicableIndustries: ['manufacturing', 'automotive', 'electronics', 'chemicals', 'food_beverage'],
  maxBranches: 4,
  source: '製造業標準',
};

/**
 * 5M1E分析 - 品質管理拡張版
 * 4M + Measurement（計測）+ Environment（環境）
 */
export const FRAMEWORK_5M1E: Framework = {
  id: '5m1e',
  name: {
    ja: '5M1E分析',
    en: '5M1E Analysis',
    zh: '5M1E分析',
  },
  description: {
    ja: '4M分析を拡張し、計測と環境の観点を追加。ISO品質管理に準拠した詳細な分析が可能です。',
    en: 'Extended 4M analysis with Measurement and Environment perspectives. Enables detailed analysis aligned with ISO quality management.',
    zh: '扩展4M分析，增加测量和环境的视角。符合ISO质量管理的详细分析。',
  },
  categories: [
    ...FRAMEWORK_4M.categories,
    {
      key: 'measurement',
      label: { ja: '計測（Measurement）', en: 'Measurement', zh: '测量' },
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-100',
      icon: 'Ruler',
      description: {
        ja: '測定方法、検査基準、計測器の精度に関する要因',
        en: 'Factors related to measurement methods, inspection criteria, and instrument accuracy',
        zh: '测量方法、检验标准、测量仪器精度相关因素',
      },
      examples: {
        ja: '測定誤差、校正不足、検査基準の曖昧さ',
        en: 'Measurement errors, lack of calibration, ambiguous inspection criteria',
        zh: '测量误差、校准不足、检验标准模糊',
      },
    },
    {
      key: 'environment',
      label: { ja: '環境（Environment）', en: 'Environment', zh: '环境' },
      color: 'text-teal-600',
      bgColor: 'bg-teal-100',
      icon: 'Cloud',
      description: {
        ja: '作業環境、温度、湿度、照明などの環境要因',
        en: 'Environmental factors including work environment, temperature, humidity, and lighting',
        zh: '作业环境、温度、湿度、照明等环境因素',
      },
      examples: {
        ja: '温度変化、湿度管理不足、照明不良、騒音',
        en: 'Temperature changes, inadequate humidity control, poor lighting, noise',
        zh: '温度变化、湿度管理不足、照明不良、噪音',
      },
    },
  ],
  applicableIndustries: ['manufacturing', 'pharmaceuticals', 'healthcare', 'aerospace'],
  maxBranches: 6,
  source: 'ISO品質管理',
};

/**
 * SHELL分析 - 航空・医療安全
 * Software・Hardware・Environment・Liveware(Self)・Liveware(Others)
 */
export const FRAMEWORK_SHELL: Framework = {
  id: 'shell',
  name: {
    ja: 'SHELL分析',
    en: 'SHELL Analysis',
    zh: 'SHELL分析',
  },
  description: {
    ja: '航空業界発祥のヒューマンファクター分析手法。医療安全でも広く採用されています。',
    en: 'Human factors analysis method originated in aviation. Widely adopted in healthcare safety.',
    zh: '航空业起源的人为因素分析方法。在医疗安全领域也被广泛采用。',
  },
  categories: [
    {
      key: 'software',
      label: { ja: 'ソフトウェア（Software）', en: 'Software', zh: '软件' },
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-100',
      icon: 'FileCode',
      description: {
        ja: 'マニュアル、手順書、規則、システムなど非物理的な要因',
        en: 'Non-physical factors including manuals, procedures, rules, and systems',
        zh: '手册、程序、规则、系统等非物质因素',
      },
      examples: {
        ja: '手順書の不備、ルールの曖昧さ、システム設計ミス',
        en: 'Inadequate procedures, ambiguous rules, system design errors',
        zh: '程序书不完善、规则模糊、系统设计错误',
      },
    },
    {
      key: 'hardware',
      label: { ja: 'ハードウェア（Hardware）', en: 'Hardware', zh: '硬件' },
      color: 'text-gray-600',
      bgColor: 'bg-gray-100',
      icon: 'HardDrive',
      description: {
        ja: '機器、設備、道具などの物理的な要因',
        en: 'Physical factors including equipment, facilities, and tools',
        zh: '设备、设施、工具等物理因素',
      },
      examples: {
        ja: '機器の故障、操作性の問題、表示の見にくさ',
        en: 'Equipment failure, operability issues, poor display visibility',
        zh: '设备故障、操作性问题、显示不清晰',
      },
    },
    {
      key: 'environment',
      label: { ja: '環境（Environment）', en: 'Environment', zh: '环境' },
      color: 'text-teal-600',
      bgColor: 'bg-teal-100',
      icon: 'Cloud',
      description: {
        ja: '物理的環境、組織文化、社会的環境などの要因',
        en: 'Physical environment, organizational culture, and social environment factors',
        zh: '物理环境、组织文化、社会环境等因素',
      },
      examples: {
        ja: '騒音、照明不足、組織風土、時間的プレッシャー',
        en: 'Noise, insufficient lighting, organizational culture, time pressure',
        zh: '噪音、照明不足、组织风气、时间压力',
      },
    },
    {
      key: 'liveware_self',
      label: { ja: '本人（Liveware-Self）', en: 'Liveware (Self)', zh: '当事人' },
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      icon: 'UserCircle',
      description: {
        ja: '当事者自身の状態、能力、知識、経験などの要因',
        en: 'Factors related to the individual\'s condition, capabilities, knowledge, and experience',
        zh: '当事人自身的状态、能力、知识、经验等因素',
      },
      examples: {
        ja: '疲労、ストレス、知識不足、思い込み',
        en: 'Fatigue, stress, lack of knowledge, assumptions',
        zh: '疲劳、压力、知识不足、思维定式',
      },
    },
    {
      key: 'liveware_others',
      label: { ja: '他者（Liveware-Others）', en: 'Liveware (Others)', zh: '他人' },
      color: 'text-pink-600',
      bgColor: 'bg-pink-100',
      icon: 'Users',
      description: {
        ja: '同僚、上司、チームとの連携やコミュニケーションに関する要因',
        en: 'Factors related to collaboration and communication with colleagues, supervisors, and team',
        zh: '与同事、上级、团队的协作和沟通相关因素',
      },
      examples: {
        ja: 'コミュニケーション不足、引継ぎミス、チームワーク不足',
        en: 'Lack of communication, handover errors, poor teamwork',
        zh: '沟通不足、交接错误、团队协作不足',
      },
    },
  ],
  applicableIndustries: ['healthcare', 'aerospace', 'transportation', 'energy'],
  maxBranches: 5,
  source: '航空・医療安全標準',
};

/**
 * 4P分析 - マーケティング
 * Product・Price・Place・Promotion
 */
export const FRAMEWORK_4P: Framework = {
  id: '4p',
  name: {
    ja: '4P分析',
    en: '4P Analysis',
    zh: '4P分析',
  },
  description: {
    ja: 'マーケティングミックスの基本フレームワーク。売上や顧客獲得の問題分析に最適です。',
    en: 'Basic marketing mix framework. Ideal for analyzing sales and customer acquisition issues.',
    zh: '营销组合的基本框架。最适合分析销售和客户获取问题。',
  },
  categories: [
    {
      key: 'product',
      label: { ja: '製品（Product）', en: 'Product', zh: '产品' },
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
      icon: 'Box',
      description: {
        ja: '商品・サービスの品質、機能、デザイン、ブランドに関する要因',
        en: 'Factors related to product/service quality, features, design, and brand',
        zh: '产品/服务的质量、功能、设计、品牌相关因素',
      },
      examples: {
        ja: '品質問題、機能不足、デザインの古さ、ブランド力低下',
        en: 'Quality issues, lack of features, outdated design, brand decline',
        zh: '质量问题、功能不足、设计陈旧、品牌力下降',
      },
    },
    {
      key: 'price',
      label: { ja: '価格（Price）', en: 'Price', zh: '价格' },
      color: 'text-amber-600',
      bgColor: 'bg-amber-100',
      icon: 'DollarSign',
      description: {
        ja: '価格設定、割引、支払条件に関する要因',
        en: 'Factors related to pricing, discounts, and payment terms',
        zh: '定价、折扣、付款条件相关因素',
      },
      examples: {
        ja: '価格競争力不足、割引戦略の失敗、コスト高',
        en: 'Lack of price competitiveness, failed discount strategy, high costs',
        zh: '价格竞争力不足、折扣策略失败、成本过高',
      },
    },
    {
      key: 'place',
      label: { ja: '流通（Place）', en: 'Place', zh: '渠道' },
      color: 'text-sky-600',
      bgColor: 'bg-sky-100',
      icon: 'MapPin',
      description: {
        ja: '販売チャネル、物流、在庫、立地に関する要因',
        en: 'Factors related to sales channels, logistics, inventory, and location',
        zh: '销售渠道、物流、库存、位置相关因素',
      },
      examples: {
        ja: 'チャネル不足、配送遅延、在庫切れ、立地の悪さ',
        en: 'Insufficient channels, delivery delays, stockouts, poor location',
        zh: '渠道不足、配送延迟、缺货、位置不佳',
      },
    },
    {
      key: 'promotion',
      label: { ja: '販促（Promotion）', en: 'Promotion', zh: '促销' },
      color: 'text-rose-600',
      bgColor: 'bg-rose-100',
      icon: 'Megaphone',
      description: {
        ja: '広告、PR、販売促進、営業活動に関する要因',
        en: 'Factors related to advertising, PR, sales promotion, and sales activities',
        zh: '广告、公关、促销活动、销售活动相关因素',
      },
      examples: {
        ja: '認知度不足、広告効果低下、営業力不足',
        en: 'Lack of awareness, declining ad effectiveness, weak sales force',
        zh: '知名度不足、广告效果下降、销售力不足',
      },
    },
  ],
  applicableIndustries: ['retail', 'service', 'media', 'consulting'],
  maxBranches: 4,
  source: 'マーケティング理論',
};

/**
 * SRE分析 - IT・システム
 * Code・Configuration・Infrastructure・Dependencies・Capacity・Human
 */
export const FRAMEWORK_SRE: Framework = {
  id: 'sre',
  name: {
    ja: 'SRE分析',
    en: 'SRE Analysis',
    zh: 'SRE分析',
  },
  description: {
    ja: 'Google SREに基づくインシデント分析フレームワーク。システム障害の根本原因特定に最適です。',
    en: 'Incident analysis framework based on Google SRE. Ideal for identifying root causes of system failures.',
    zh: '基于Google SRE的事件分析框架。最适合识别系统故障的根本原因。',
  },
  categories: [
    {
      key: 'code',
      label: { ja: 'コード（Code）', en: 'Code', zh: '代码' },
      color: 'text-violet-600',
      bgColor: 'bg-violet-100',
      icon: 'Code',
      description: {
        ja: 'ソースコード、ロジック、バグ、設計ミスに関する要因',
        en: 'Factors related to source code, logic, bugs, and design errors',
        zh: '源代码、逻辑、缺陷、设计错误相关因素',
      },
      examples: {
        ja: 'バグ、リグレッション、ロジックエラー、設計不備',
        en: 'Bugs, regressions, logic errors, design flaws',
        zh: '缺陷、回归、逻辑错误、设计不足',
      },
    },
    {
      key: 'configuration',
      label: { ja: '設定（Configuration）', en: 'Configuration', zh: '配置' },
      color: 'text-slate-600',
      bgColor: 'bg-slate-100',
      icon: 'Settings',
      description: {
        ja: '設定ファイル、環境変数、デプロイ設定に関する要因',
        en: 'Factors related to configuration files, environment variables, and deployment settings',
        zh: '配置文件、环境变量、部署设置相关因素',
      },
      examples: {
        ja: '設定ミス、環境差異、デプロイ設定エラー',
        en: 'Misconfiguration, environment differences, deployment setting errors',
        zh: '配置错误、环境差异、部署设置错误',
      },
    },
    {
      key: 'infrastructure',
      label: { ja: 'インフラ（Infrastructure）', en: 'Infrastructure', zh: '基础设施' },
      color: 'text-stone-600',
      bgColor: 'bg-stone-100',
      icon: 'Server',
      description: {
        ja: 'サーバー、ネットワーク、クラウドサービスに関する要因',
        en: 'Factors related to servers, networks, and cloud services',
        zh: '服务器、网络、云服务相关因素',
      },
      examples: {
        ja: 'サーバー障害、ネットワーク遅延、クラウド障害',
        en: 'Server failures, network latency, cloud outages',
        zh: '服务器故障、网络延迟、云服务中断',
      },
    },
    {
      key: 'dependencies',
      label: { ja: '依存関係（Dependencies）', en: 'Dependencies', zh: '依赖关系' },
      color: 'text-fuchsia-600',
      bgColor: 'bg-fuchsia-100',
      icon: 'GitBranch',
      description: {
        ja: '外部API、サードパーティサービス、ライブラリに関する要因',
        en: 'Factors related to external APIs, third-party services, and libraries',
        zh: '外部API、第三方服务、库相关因素',
      },
      examples: {
        ja: 'API障害、ライブラリの脆弱性、サービス停止',
        en: 'API failures, library vulnerabilities, service outages',
        zh: 'API故障、库漏洞、服务中断',
      },
    },
    {
      key: 'capacity',
      label: { ja: 'キャパシティ（Capacity）', en: 'Capacity', zh: '容量' },
      color: 'text-red-600',
      bgColor: 'bg-red-100',
      icon: 'Gauge',
      description: {
        ja: 'リソース不足、スケーリング、負荷に関する要因',
        en: 'Factors related to resource shortage, scaling, and load',
        zh: '资源不足、扩展、负载相关因素',
      },
      examples: {
        ja: 'メモリ不足、CPU過負荷、ディスク容量不足',
        en: 'Memory shortage, CPU overload, disk space shortage',
        zh: '内存不足、CPU过载、磁盘空间不足',
      },
    },
    {
      key: 'human',
      label: { ja: '人的要因（Human）', en: 'Human', zh: '人为因素' },
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      icon: 'User',
      description: {
        ja: 'オペレーションミス、コミュニケーション不足、スキル不足に関する要因',
        en: 'Factors related to operational errors, communication gaps, and skill shortages',
        zh: '操作错误、沟通不足、技能不足相关因素',
      },
      examples: {
        ja: 'オペミス、確認不足、引継ぎミス、知識不足',
        en: 'Operational errors, insufficient verification, handover errors, lack of knowledge',
        zh: '操作错误、确认不足、交接错误、知识不足',
      },
    },
  ],
  applicableIndustries: ['technology', 'finance', 'consulting'],
  maxBranches: 6,
  source: 'Google SRE',
};

/**
 * 汎用分析 - 全業種対応（現行システム）
 * Human・Technical・Process・Environment・Culture
 */
export const FRAMEWORK_GENERAL: Framework = {
  id: 'general',
  name: {
    ja: '汎用分析',
    en: 'General Analysis',
    zh: '通用分析',
  },
  description: {
    ja: 'あらゆる業種・問題に対応できる汎用的なフレームワーク。迷ったらこちらを選択してください。',
    en: 'A versatile framework applicable to any industry or problem. Choose this if unsure.',
    zh: '适用于任何行业或问题的通用框架。如果不确定，请选择此项。',
  },
  categories: [
    {
      key: 'human',
      label: { ja: '人的要因', en: 'Human Factors', zh: '人为因素' },
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      icon: 'User',
      description: {
        ja: '人のスキル、知識、意識、行動に関する要因',
        en: 'Factors related to human skills, knowledge, awareness, and behavior',
        zh: '与人员技能、知识、意识、行为相关的因素',
      },
      examples: {
        ja: 'スキル不足、教育訓練不足、ヒューマンエラー',
        en: 'Skill shortage, lack of training, human error',
        zh: '技能不足、培训不够、人为错误',
      },
    },
    {
      key: 'technical',
      label: { ja: '技術的要因', en: 'Technical Factors', zh: '技术因素' },
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      icon: 'Wrench',
      description: {
        ja: '設備、システム、技術的な制約に関する要因',
        en: 'Factors related to equipment, systems, and technical constraints',
        zh: '与设备、系统、技术限制相关的因素',
      },
      examples: {
        ja: '設備故障、システム不具合、技術的限界',
        en: 'Equipment failure, system malfunction, technical limitations',
        zh: '设备故障、系统问题、技术限制',
      },
    },
    {
      key: 'process',
      label: { ja: 'プロセス要因', en: 'Process Factors', zh: '流程因素' },
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      icon: 'GitMerge',
      description: {
        ja: '手順、ルール、ワークフローに関する要因',
        en: 'Factors related to procedures, rules, and workflows',
        zh: '与程序、规则、工作流程相关的因素',
      },
      examples: {
        ja: '手順書不備、ルール欠如、工程設計ミス',
        en: 'Inadequate procedures, lack of rules, process design errors',
        zh: '程序不完善、规则缺失、工艺设计错误',
      },
    },
    {
      key: 'environment',
      label: { ja: '環境要因', en: 'Environmental Factors', zh: '环境因素' },
      color: 'text-teal-600',
      bgColor: 'bg-teal-100',
      icon: 'Cloud',
      description: {
        ja: '作業環境、組織環境、外部環境に関する要因',
        en: 'Factors related to work environment, organizational environment, and external environment',
        zh: '与工作环境、组织环境、外部环境相关的因素',
      },
      examples: {
        ja: '作業環境の問題、リソース不足、外部環境変化',
        en: 'Work environment issues, resource shortage, external environment changes',
        zh: '工作环境问题、资源不足、外部环境变化',
      },
    },
    {
      key: 'culture',
      label: { ja: '組織文化要因', en: 'Cultural Factors', zh: '组织文化因素' },
      color: 'text-pink-600',
      bgColor: 'bg-pink-100',
      icon: 'Building',
      description: {
        ja: '組織文化、風土、価値観に関する要因',
        en: 'Factors related to organizational culture, climate, and values',
        zh: '与组织文化、风气、价值观相关的因素',
      },
      examples: {
        ja: '安全意識の欠如、責任回避文化、コミュニケーション不足',
        en: 'Lack of safety awareness, blame culture, poor communication',
        zh: '安全意识缺乏、推卸责任文化、沟通不足',
      },
    },
  ],
  applicableIndustries: ['all'],
  maxBranches: 5,
  source: '汎用',
};

/**
 * 全フレームワーク定義
 */
export const FRAMEWORKS: Record<string, Framework> = {
  '4m': FRAMEWORK_4M,
  '5m1e': FRAMEWORK_5M1E,
  'shell': FRAMEWORK_SHELL,
  '4p': FRAMEWORK_4P,
  'sre': FRAMEWORK_SRE,
  'general': FRAMEWORK_GENERAL,
};

/**
 * デフォルトフレームワーク
 */
export const DEFAULT_FRAMEWORK_ID = 'general';
