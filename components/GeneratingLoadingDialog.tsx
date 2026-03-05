/**
 * AI生成中のローディングダイアログ
 * 経過時間表示 + 分析手法の豆知識ローテーション
 */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Lightbulb, Clock, Brain } from 'lucide-react';

// 分析手法の豆知識データ（より詳しく分かりやすい内容）
const ANALYSIS_TIPS = [
  // 5Why分析の基本
  {
    category: '5Why分析の基本',
    tip: '5Why分析は「なぜ？」を繰り返し問いかけることで、問題の表面的な原因から真の根本原因を探る手法です。例えば「機械が止まった」という問題に対し、「なぜ？」→「過負荷でヒューズが切れた」→「なぜ？」→「軸受の潤滑が不十分」→「なぜ？」と掘り下げていきます。',
    icon: '🔍'
  },
  {
    category: '5Why分析の基本',
    tip: '「5回」という回数は目安であり、絶対的なルールではありません。3回目で根本原因に到達することもあれば、7回以上必要な場合もあります。大切なのは「これ以上深掘りしても新しい発見がない」と感じるポイントまで掘り下げることです。',
    icon: '💡'
  },
  {
    category: '5Why分析の応用',
    tip: '1つの問題に対して複数の原因が考えられる場合、ツリー状に分岐させて各原因を並行して深掘りすることが効果的です。これにより「見落とし」を防ぎ、より網羅的な根本原因分析が可能になります。WhyTrace Connectはこの分岐をビジュアルに管理できます。',
    icon: '🌳'
  },
  {
    category: '5Why分析の歴史',
    tip: '5Why分析はトヨタ自動車の創業者・豊田佐吉氏が考案し、トヨタ生産方式（TPS）の中核手法として発展しました。今では製造業だけでなく、IT業界のインシデント対応、医療現場の安全管理、サービス業の品質改善など、あらゆる分野で活用されています。',
    icon: '🏭'
  },

  // FTA（故障の木解析）
  {
    category: 'FTA（故障の木解析）',
    tip: 'FTA（Fault Tree Analysis）は、望ましくない事象（トップイベント）から出発し、その原因となりうる事象を論理ゲート（AND/OR）で結んで樹形図を作成する手法です。航空宇宙・原子力分野で発展し、高い信頼性が求められるシステムの安全分析に広く用いられています。',
    icon: '🌲'
  },
  {
    category: 'FTA の論理ゲート',
    tip: 'FTAでは「ANDゲート」と「ORゲート」を使って原因の関係性を表現します。ANDゲートは「すべての下位事象が同時に発生したとき」に上位事象が起きることを示し、ORゲートは「いずれか1つでも発生すれば」上位事象が起きることを示します。',
    icon: '🔗'
  },
  {
    category: 'FTA の活用場面',
    tip: 'FTAは「重大な事故やシステム障害を未然に防ぎたい」ときに特に有効です。定量的な確率計算も可能で、各基本事象の発生確率から頂上事象の発生確率を算出できます。これにより、どの対策が最も効果的かを数値で比較検討できます。',
    icon: '✈️'
  },

  // FMEA関連
  {
    category: 'FMEA（故障モード影響解析）',
    tip: 'FMEA（Failure Mode and Effects Analysis）は、製品やプロセスの潜在的な故障モードを洗い出し、その影響度・発生頻度・検出難易度を評価する手法です。問題が起きる「前」に予防的にリスクを特定・対策できる点が大きな特徴です。',
    icon: '📋'
  },
  {
    category: 'FMEA の RPN',
    tip: 'FMEAでは RPN（Risk Priority Number：リスク優先度数）を計算します。RPN = 深刻度(S) × 発生頻度(O) × 検出難易度(D) で、各項目を1〜10で評価します。RPNが高い項目から優先的に対策することで、効率的なリスク低減が可能です。',
    icon: '📊'
  },
  {
    category: 'FMEA の種類',
    tip: 'FMEAには主に2種類あります。DFMEA（設計FMEA）は製品設計段階で実施し、設計上の問題を早期発見します。PFMEA（工程FMEA）は製造工程を対象に、工程上のリスクを分析します。開発の早い段階でFMEAを行うほど、変更コストを抑えられます。',
    icon: '⚙️'
  },

  // RCA（根本原因分析）
  {
    category: 'RCA（根本原因分析）',
    tip: 'RCA（Root Cause Analysis）は、問題の「真の原因」を特定し、再発を防止することを目的とした分析手法の総称です。5Why、FTA、特性要因図などの手法を組み合わせて使うことが多く、「誰が悪い」ではなく「なぜ起きたか」「どう防ぐか」に焦点を当てます。',
    icon: '🎯'
  },
  {
    category: 'RCA のポイント',
    tip: '根本原因の多くは「個人のミス」ではなく「システムやプロセスの問題」です。「○○さんが間違えた」で終わらせず、「なぜ間違いやすい仕組みになっているのか」「どうすれば誰でもミスなくできるか」を追求することで、本当に効果のある対策が見つかります。',
    icon: '🔧'
  },
  {
    category: 'RCA の進め方',
    tip: 'RCAを効果的に進めるには、まず正確な事実確認から始めます。いつ・どこで・何が・どのように起きたかを時系列で整理し、関係者からのヒアリングや現場確認を行います。推測や憶測ではなく、客観的な証拠に基づいて分析を進めることが重要です。',
    icon: '📝'
  },

  // SRE関連
  {
    category: 'SRE（Site Reliability Engineering）',
    tip: 'SREはGoogleが提唱したシステム運用の手法で、ソフトウェアエンジニアリングの原則を運用に適用します。インシデント発生後のポストモーテム（振り返り）では「ブレームレス（責任追及しない）」文化を重視し、システム改善に集中します。',
    icon: '🖥️'
  },
  {
    category: 'SRE のエラーバジェット',
    tip: 'SREでは「100%の可用性を目指さない」という考え方があります。SLO（サービスレベル目標）を設定し、許容できる障害の範囲（エラーバジェット）を決めます。エラーバジェットの範囲内であれば、新機能リリースなどのリスクを取ることを許容します。',
    icon: '📈'
  },
  {
    category: 'SRE のトイル削減',
    tip: 'トイル（Toil）とは、手作業で繰り返し行われる運用作業のことです。SREではトイルを自動化することで、エンジニアが本来注力すべき改善活動や新しい価値創造に時間を使えるようにします。目安として、トイルは全作業時間の50%以下に抑えることが推奨されます。',
    icon: '🤖'
  },

  // 特性要因図（フィッシュボーン）
  {
    category: '特性要因図（フィッシュボーン）',
    tip: '特性要因図は、問題（特性）とその原因（要因）の関係を魚の骨のような形で図示する手法です。日本の品質管理の父・石川馨博士が考案したことから「石川ダイアグラム」とも呼ばれます。ブレインストーミングと組み合わせることで、チームで網羅的に原因を洗い出せます。',
    icon: '🐟'
  },
  {
    category: '特性要因図の 4M・6M',
    tip: '特性要因図では原因を分類する枠組みとして「4M」や「6M」がよく使われます。4Mは Man（人）・Machine（機械）・Material（材料）・Method（方法）。6Mはこれに Measurement（測定）・Mother Nature（環境）を加えたものです。この枠組みで考えると原因の抜け漏れを防げます。',
    icon: '📐'
  },

  // パレート分析
  {
    category: 'パレート分析',
    tip: 'パレート分析は「80:20の法則」に基づき、問題の大部分が少数の原因から生じていることを可視化する手法です。不良の発生件数や影響度を棒グラフで大きい順に並べ、累積曲線を描きます。上位20%の原因を対策するだけで、問題の80%を解決できることが多いです。',
    icon: '📉'
  },
  {
    category: 'パレート図の活用',
    tip: 'パレート図は「どこから手をつけるべきか」を判断するのに非常に有効です。限られたリソースで最大の効果を得るために、累積比率が70〜80%になるまでの項目を優先的に対策します。対策後に再度パレート図を作成し、効果を確認することも重要です。',
    icon: '🎯'
  },

  // 8D関連
  {
    category: '8D（8つの規律）',
    tip: '8D（Eight Disciplines）は、フォード社が開発した問題解決手法です。D1（チーム編成）から D8（チームの表彰）まで8つのステップで構成され、特にサプライヤーとの品質問題対応でよく使われます。体系的なアプローチで、再発防止まで確実に行えます。',
    icon: '🚗'
  },
  {
    category: '8D の特徴',
    tip: '8Dの特徴は、暫定対策（D3）と恒久対策（D5）を明確に分けている点です。まず顧客への影響を最小限に抑える暫定対策を講じ、その後じっくりと根本原因を分析して恒久対策を実施します。この2段階アプローチにより、スピードと品質を両立できます。',
    icon: '🔄'
  },

  // 分析のコツ・注意点
  {
    category: '分析のコツ',
    tip: '「なぜ？」の問いかけで「人のせい」にして終わらないことが重要です。「担当者が確認を怠った」で止めず、「なぜ確認を怠りやすい状況だったのか」「確認漏れを防ぐ仕組みはなかったのか」と掘り下げることで、仕組みレベルの対策が見えてきます。',
    icon: '⚠️'
  },
  {
    category: '分析のコツ',
    tip: '効果的な対策は「注意する」「気をつける」ではありません。人間は必ずミスをするという前提に立ち、ミスをしても問題が起きない仕組み（フールプルーフ）や、ミスをすぐに検知できる仕組み（ポカヨケ）を考えましょう。具体的で実行可能なアクションが良い対策です。',
    icon: '✅'
  },
  {
    category: '分析のコツ',
    tip: '机上の分析だけでなく、現場の声を大切にしましょう。実際に作業している人にしか分からない「ちょっとした違和感」や「ヒヤリ・ハット」の情報は、根本原因の発見につながる貴重なヒントです。現場を見て、話を聞くことを忘れずに。',
    icon: '👥'
  },
  {
    category: '分析のコツ',
    tip: '原因分析では「Why（なぜ）」と「How（どのように）」を使い分けましょう。「なぜ？」は原因の深掘りに、「どのように起きたか？」は事象の詳細把握に有効です。両方を組み合わせることで、より正確な状況理解と原因特定ができます。',
    icon: '🤔'
  },

  // 品質管理の基本
  {
    category: '品質管理の基本',
    tip: 'PDCAサイクルは継続的改善の基本フレームワークです。Plan（計画）→ Do（実行）→ Check（評価）→ Act（改善）を繰り返すことで、品質は螺旋的に向上していきます。1回転で終わらせず、何度も回し続けることが重要です。',
    icon: '🔄'
  },
  {
    category: '品質管理の基本',
    tip: 'W・エドワーズ・デミング博士の言葉「測定できないものは改善できない」は品質管理の基本原則です。問題の大きさ、対策の効果、改善の度合いを数値で把握することで、客観的な判断と継続的な改善が可能になります。',
    icon: '📏'
  },
  {
    category: '品質管理の基本',
    tip: '「品質はコストがかかる」という考えは誤りです。実際は「低品質こそがコストを生む」のです。不良の手直し、クレーム対応、顧客離れ…これらの「失敗コスト」は、予防活動への投資よりもはるかに大きくなります。品質向上は長期的なコスト削減につながります。',
    icon: '💰'
  },

  // 心理的安全性
  {
    category: '心理的安全性',
    tip: '効果的な原因分析には「心理的安全性」が不可欠です。ミスを報告しても責められない、疑問を投げかけても馬鹿にされない—そんな環境があってこそ、本当の原因が表に出てきます。「誰が悪いか」より「何が悪かったか」にフォーカスする文化を作りましょう。',
    icon: '🤝'
  },
  {
    category: '心理的安全性',
    tip: 'ヒヤリ・ハット（ニアミス）の報告は宝の山です。重大事故の背後には、多くの軽微なトラブルや「危なかった」体験が隠れています。これらを積極的に収集・分析することで、事故を未然に防ぐことができます。報告しやすい仕組みと文化を整えましょう。',
    icon: '⚡'
  },

  // 対策立案のポイント
  {
    category: '対策立案のポイント',
    tip: '良い対策には「SMART」の要素が必要です。Specific（具体的）・Measurable（測定可能）・Achievable（達成可能）・Relevant（関連性がある）・Time-bound（期限がある）。「品質意識を高める」ではなく「来月までにダブルチェック体制を導入する」のように具体化しましょう。',
    icon: '🎯'
  },
  {
    category: '対策立案のポイント',
    tip: '対策を考える際は「発生防止」と「流出防止」の両面から検討しましょう。発生防止は問題が起きないようにする対策、流出防止は問題が起きても影響を最小化する対策です。両方を組み合わせることで、より堅牢な仕組みが構築できます。',
    icon: '🛡️'
  },
  {
    category: '対策立案のポイント',
    tip: '対策の「横展開」も忘れずに。ある部署で発見された問題と対策は、他の部署でも適用できることが多いです。同じような問題が別の場所で起きる前に、教訓を組織全体で共有しましょう。これにより、組織全体の品質レベルが底上げされます。',
    icon: '📣'
  },

  // 分析プロセスのヒント
  {
    category: '分析プロセスのヒント',
    tip: '問題分析は一人で行うより、チームで行う方が効果的です。異なる視点や経験を持つメンバーが集まることで、思い込みを排除し、より多角的な分析が可能になります。製造、品質、設計、営業など、関連する部門からメンバーを集めましょう。',
    icon: '👨‍👩‍👧‍👦'
  },
  {
    category: '分析プロセスのヒント',
    tip: '「現地・現物・現実」の三現主義は問題解決の基本です。報告書やデータだけでなく、実際の現場に行き（現地）、実物を見て触り（現物）、事実を確認する（現実）ことで、真の原因が見えてきます。机上の空論を避け、現場起点で考えましょう。',
    icon: '👀'
  },
];

interface GeneratingLoadingDialogProps {
  isGenerating: boolean;
  title: string;
  subtitle?: string;
  waitTimeText?: string;
}

export function GeneratingLoadingDialog({
  isGenerating,
  title,
  subtitle,
  waitTimeText = '通常1-3分程度'
}: GeneratingLoadingDialogProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  const [tipFading, setTipFading] = useState(false);

  // 経過時間カウンター
  useEffect(() => {
    if (!isGenerating) {
      setElapsedSeconds(0);
      return;
    }

    const timer = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isGenerating]);

  // 豆知識ローテーション（10秒ごと - 長い文章を読む時間を確保）
  useEffect(() => {
    if (!isGenerating) {
      setCurrentTipIndex(0);
      return;
    }

    const tipTimer = setInterval(() => {
      setTipFading(true);
      setTimeout(() => {
        setCurrentTipIndex(prev => (prev + 1) % ANALYSIS_TIPS.length);
        setTipFading(false);
      }, 300);
    }, 10000);

    // 初期表示はランダムに
    setCurrentTipIndex(Math.floor(Math.random() * ANALYSIS_TIPS.length));

    return () => clearInterval(tipTimer);
  }, [isGenerating]);

  // 経過時間のフォーマット
  const formatElapsedTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}分${secs.toString().padStart(2, '0')}秒`;
    }
    return `${secs}秒`;
  }, []);

  if (!isGenerating) return null;

  const currentTip = ANALYSIS_TIPS[currentTipIndex];

  return (
    <div className="flex flex-col items-center justify-center py-8 space-y-6">
      {/* メインスピナーとタイトル */}
      <div className="flex flex-col items-center space-y-3">
        <div className="relative">
          <div className="animate-spin rounded-full h-14 w-14 border-4 border-green-200 border-t-green-600"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <Brain className="h-6 w-6 text-green-600 animate-pulse" />
          </div>
        </div>
        <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
        {subtitle && (
          <p className="text-sm text-gray-600">{subtitle}</p>
        )}
      </div>

      {/* 経過時間 */}
      <div className="flex items-center gap-2 text-sm text-gray-500 bg-gray-50 px-4 py-2 rounded-full">
        <Clock className="h-4 w-4" />
        <span>経過時間: <span className="font-mono font-medium text-gray-700">{formatElapsedTime(elapsedSeconds)}</span></span>
        <span className="text-gray-400">/ {waitTimeText}</span>
      </div>

      {/* パルスドット */}
      <div className="flex items-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-green-500"
            style={{
              animation: `pulse 1.5s ease-in-out infinite`,
              animationDelay: `${i * 0.2}s`,
              opacity: 0.3,
            }}
          />
        ))}
      </div>

      {/* 豆知識セクション */}
      <div
        className={`mt-4 p-4 bg-blue-50 border border-blue-100 rounded-lg max-w-md transition-opacity duration-300 ${
          tipFading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-blue-100 rounded-full">
            <span className="text-lg">{currentTip.icon}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Lightbulb className="h-3.5 w-3.5 text-blue-600" />
              <span className="text-xs font-medium text-blue-700">{currentTip.category}</span>
            </div>
            <p className="text-sm text-blue-800 leading-relaxed">
              {currentTip.tip}
            </p>
          </div>
        </div>
      </div>

      {/* フッターテキスト */}
      <p className="text-xs text-gray-400 text-center max-w-xs">
        AIが最適な対策を分析しています。<br />
        しばらくお待ちください。
      </p>

      {/* パルスアニメーション用のスタイル */}
      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 0.3;
            transform: scale(1);
          }
          50% {
            opacity: 1;
            transform: scale(1.2);
          }
        }
      `}</style>
    </div>
  );
}
