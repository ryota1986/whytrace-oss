/**
 * Privacy protection utilities
 * 個人情報や機密情報の検出とマスキング
 */

// 個人情報パターン定義
export const PRIVACY_PATTERNS = {
  // 人名パターン（日本人名、欧米名）
  PERSON_NAME: [
    // 日本人の姓名パターン（より包括的）
    /[山川田中村木林佐藤鈴高橋渡辺小松本伊藤井上加藤吉田山本中島石川斎藤清水山口森田池田橋本山下石井長谷川前田岡田後藤近藤山田]{2,4}[\s　]?[太郎次郎三郎四郎五郎一二三四五六七八九十子美香織恵理奈々]{1,3}/g,
    
    // 姓のみ（さん・様付き）
    /(?:高橋|田中|山田|佐藤|鈴木|渡辺|小林|中村|加藤|吉田|山本|中島|石川|斎藤|清水|山口|森田|池田|橋本|山下|石井|長谷川|前田|岡田|後藤|近藤|伊藤|井上|小松|松本|村木|林|川|大野|原|藤田|武田|野村|菊地|松田|高田|平野|河野|上田|中野|藤井|小野|田村|太田|辻|中川|岡本|松井|馬場|小川|久保|福田|内田|三浦|西村|大塚|藤原|内山|桜井|福井|大橋|松尾|大西|菅原|杉山|浜田|古川|市川|増田|服部|小島|岩崎|谷口|工藤|平田|久保田|野口|横山|宮崎|宮本|酒井|安藤|島田|谷|北村|大久保|安田|今井|和田|神田|池内|栗原)[\s　]*(?:さん|様|氏|君|ちゃん)/g,
    
    // フルネームパターン（漢字）
    /(?:高橋|田中|山田|佐藤|鈴木|渡辺|小林|中村|加藤|吉田|山本|中島|石川|斎藤|清水|山口|森田|池田|橋本|山下|石井|長谷川|前田|岡田|後藤|近藤|伊藤|井上|小松|松本)[\s　]?(?:和樹|健一|拓也|大輔|翔太|優|健太|雄太|直樹|達也|大介|勇人|亮|翔|健|博|誠|隆|剛|淳|仁|和也|真|学|昭|浩|太郎|次郎|三郎|一郎|花子|美香|優子|恵子|陽子|智子|愛|恵|由美|真由美|裕子|幸子|和子|京子|洋子|順子|美穂|彩|舞|愛美|美咲|葵|さくら|美月|結衣|凛|楓|瞳|未来|希|光|桜|美優|里奈|菜々子|香織|真理子|恵美|理恵|由紀|美紀|智美|直美|真美)/g,
    
    // 英語名
    /(?:[A-Z][a-z]+\s+){1,3}[A-Z][a-z]+/g, // John Smith, Jane Doe
    
    // カタカナ名（より包括的）
    /(?:タカハシ|タナカ|ヤマダ|サトウ|スズキ|ワタナベ|コバヤシ|ナカムラ|カトウ|ヨシダ|ヤマモト|ナカジマ|イシカワ|サイトウ|シミズ|ヤマグチ|モリタ|イケダ|ハシモト|ヤマシタ|イシイ|ハセガワ|マエダ|オカダ|ゴトウ|コンドウ|イトウ|イノウエ|コマツ|マツモト)[\s　]*(?:サン|サマ|シ|クン|チャン)?/g,
    
    // カタカナフルネーム
    /(?:タカハシ|タナカ|ヤマダ|サトウ|スズキ|ワタナベ|コバヤシ|ナカムラ|カトウ|ヨシダ|ヤマモト|ナカジマ|イシカワ|サイトウ|シミズ|ヤマグチ|モリタ|イケダ|ハシモト|ヤマシタ|イシイ|ハセガワ|マエダ|オカダ|ゴトウ|コンドウ|イトウ|イノウエ|コマツ|マツモト)[\s　]?(?:カズキ|ケンイチ|タクヤ|ダイスケ|ショウタ|ユウ|ケンタ|ユウタ|ナオキ|タツヤ|リョウ|ショウ|ケン|ヒロシ|マコト|タカシ|ツヨシ|ジュン|ヒトシ|カズヤ|マナブ|アキラ|タロウ|ジロウ|ハナコ|ミカ|ユウコ|ケイコ|ヨウコ|トモコ|アイ|メグミ|ユミ|マユミ|サチコ|カズコ|キョウコ|ミホ|アヤ|マイ|アイミ|ミサキ|アオイ|サクラ|ユイ|リン|カエデ|ヒトミ|ミライ|ノゾミ|ヒカリ|ミユ|リナ|ナナコ|カオリ|マリコ|エミ|リエ|ユキ|ミキ|トモミ|ナオミ|マミ)/g,
  ],
  
  // メールアドレス
  EMAIL: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  
  // 電話番号（日本）
  PHONE: [
    /0\d{1,4}-\d{1,4}-\d{4}/g, // ハイフン区切り
    /0\d{9,10}/g, // 連続数字
    /\+81-?\d{1,4}-?\d{1,4}-?\d{4}/g, // 国際番号
  ],
  
  // 住所（日本）
  ADDRESS: [
    /(?:東京都|北海道|(?:京都|大阪)府|.{2,3}県).{1,20}[市区町村].{1,20}/g,
    /〒\d{3}-?\d{4}/g, // 郵便番号
  ],
  
  // 会社名・組織名（より積極的に検出）
  COMPANY: [
    // 日本の企業名パターン（法人格＋企業名）
    /(?:株式会社|有限会社|合同会社|合資会社|合名会社)[\s　]?[ァ-ヴー一-龥A-Za-z0-9]{2,}/g,
    /[ァ-ヴー一-龥A-Za-z0-9]{2,}[\s　]?(?:株式会社|有限会社|合同会社|合資会社|合名会社|財団法人|社団法人|独立行政法人|特定非営利活動法人|NPO法人)/g,
    
    // 英語企業名パターン
    /[A-Z][a-zA-Z\s&]{2,}(?:Inc\.|Corp\.|Ltd\.|LLC|Company|Co\.|Corporation|Limited|Group)/g,
    
    // 日本語企業名単体（〇〇会社、〇〇工業など）- 専門用語は明示的に除外
    // 実在の有名企業名のみマッチさせる安全なアプローチ
    /(?:トヨタ|ホンダ|日産|マツダ|スバル|三菱|スズキ|ダイハツ|いすゞ|日野|ソニー|パナソニック|東芝|日立|富士通|NEC|シャープ|三菱電機|オムロン|キヤノン|ニコン|オリンパス|ペンタックス|リコー|エプソン|ブラザー|京セラ|村田製作所|ローム|太陽誘電|TDK|アルプス電気|日本電産|ファナック|安川電機|オークマ|森精機|ヤマザキマザック|ダイキン|三菱重工|川崎重工|石川島播磨|住友重機械|クボタ|コマツ|日立建機|タダノ|加藤製作所|竹中工務店|大成建設|鹿島建設|清水建設|大林組|東急建設|長谷工|積水ハウス|大和ハウス|セキスイハイム|ミサワホーム|住友林業|タマホーム|一条工務店|住友化学|三井化学|東レ|帝人|旭化成|カネカ|昭和電工|信越化学|日立化成|JSR|東京化成|関西ペイント|日本ペイント|DNP|凸版印刷|レンゴー|王子製紙|日本製紙|味の素|キッコーマン|森永|明治|雪印|サントリー|アサヒビール|キリン|伊藤園|ヤクルト|カルビー|日清食品|東洋水産|エースコック|マルハニチロ|日本水産|ニチレイ|冷凍食品|イオン|セブンイレブン|ローソン|ファミリーマート|ユニクロ|ニトリ|無印良品|ヨドバシカメラ|ビックカメラ|ヤマダ電機|エディオン|ケーズデンキ|コジマ|ソフトバンク|KDDI|NTTドコモ|楽天|ヤフー|サイバーエージェント|DeNA|グリー|ミクシィ|カカクコム|クックパッド|メルカリ|リクルート|電通|博報堂|野村證券|大和証券|みずほ|三菱UFJ|三井住友|りそな|ゆうちょ|JA|JR東日本|JR西日本|JR東海|JR九州|東急|西武|小田急|京急|阪急|阪神|近鉄|南海|京阪|名鉄|東京メトロ|都営|ANA|JAL|日本航空|全日空|郵船|商船三井|川崎汽船|ヤマト運輸|佐川急便|日本通運|西濃運輸|福山通運|JRA|日本中央競馬会|電力|ガス|水道|NHK|TBS|フジテレビ|日本テレビ|テレビ朝日|テレビ東京|講談社|小学館|集英社|角川|新潮社|文芸春秋|岩波書店|筑摩書房|大学|高校|中学|小学|専門学校|予備校|塾|病院|クリニック|薬局|ドラッグストア|コンビニ|スーパー|デパート|百貨店|ホテル|旅館|温泉|遊園地|動物園|水族館|博物館|美術館|図書館|映画館|劇場|コンサートホール|スタジアム|体育館|プール|ゴルフ場|スキー場|海水浴場|キャンプ場|公園|神社|お寺|教会)(?:自動車|工業|製作所|建設|システム|サービス|グループ|技研|機械|電機|化学|重工|鉄鋼|造船|部品|製造|産業|商事|物産|興業|開発|設計|コンサルティング|株式会社|有限会社|合同会社|合資会社|合名会社|財団法人|社団法人|独立行政法人|特定非営利活動法人|NPO法人)/g,
    
    // システム・サービス接尾辞は実際の企業名でのみマッチ（より厳格な条件）
    /(?:株式会社|有限会社|合同会社|合資会社|合名会社)[ァ-ヴー一-龥A-Za-z0-9]{2,}(?:システム|サービス)/g,
    /[ァ-ヴー一-龥A-Za-z0-9]{3,}(?:システム|サービス)(?:株式会社|有限会社|合同会社|合資会社|合名会社)/g,
    
    // 部署名・事業所名
    /[ァ-ヴー一-龥A-Za-z0-9]{2,}(?:工場|営業所|支店|本社|本店|支社|事業所|研究所|開発センター|技術センター|製造部|開発部|営業部|総務部|人事部)/g,
  ],
  
  // ID・番号系
  ID: [
    /[A-Z]{2,}-?\d{4,}/g, // 社員番号など
    /\d{4}-\d{4}-\d{4}-\d{4}/g, // クレジットカード番号形式
    /\b\d{10,}\b/g, // 長い連続数字
  ],
  
  // IPアドレス
  IP_ADDRESS: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  
  // 金額（機密性が高い可能性）
  MONEY: [
    /[¥￥]\s*[\d,]+/g,
    /\d{1,3}(?:,\d{3})*円/g,
    /\$\s*[\d,]+(?:\.\d{2})?/g,
  ],
};

// プライバシーリスクレベル
export type PrivacyRiskLevel = 'low' | 'medium' | 'high' | 'critical';

// 検出された個人情報
export interface DetectedPrivacyInfo {
  type: string;
  match: string;
  startIndex: number;
  endIndex: number;
  riskLevel: PrivacyRiskLevel;
}

// プライバシーチェック結果
export interface PrivacyCheckResult {
  hasPrivacyRisk: boolean;
  riskLevel: PrivacyRiskLevel;
  detectedItems: DetectedPrivacyInfo[];
  maskedText: string;
  summary: string;
}

/**
 * テキストから個人情報を検出
 */
export function detectPrivacyInfo(text: string): DetectedPrivacyInfo[] {
  const detectedItems: DetectedPrivacyInfo[] = [];
  
  // 各パターンをチェック
  Object.entries(PRIVACY_PATTERNS).forEach(([type, patterns]) => {
    const patternArray = Array.isArray(patterns) ? patterns : [patterns];
    
    patternArray.forEach(pattern => {
      const regex = new RegExp(pattern.source, pattern.flags);
      let match;
      
      while ((match = regex.exec(text)) !== null) {
        detectedItems.push({
          type,
          match: match[0],
          startIndex: match.index,
          endIndex: match.index + match[0].length,
          riskLevel: getRiskLevel(type),
        });
      }
    });
  });
  
  // 重複を除去（同じ位置の検出を統合）
  return detectedItems.filter((item, index, self) => 
    index === self.findIndex(other => 
      other.startIndex === item.startIndex && other.endIndex === item.endIndex
    )
  );
}

/**
 * 検出タイプに基づくリスクレベルを取得
 */
function getRiskLevel(type: string): PrivacyRiskLevel {
  const riskMap: Record<string, PrivacyRiskLevel> = {
    PERSON_NAME: 'high',
    EMAIL: 'high',
    PHONE: 'high',
    ADDRESS: 'critical',
    COMPANY: 'medium',
    ID: 'critical',
    IP_ADDRESS: 'medium',
    MONEY: 'medium',
  };
  
  return riskMap[type] || 'low';
}

/**
 * テキストをマスキング
 */
export function maskPrivacyInfo(text: string, detectedItems: DetectedPrivacyInfo[]): string {
  // 検出項目を位置でソート（逆順）
  const sortedItems = [...detectedItems].sort((a, b) => b.startIndex - a.startIndex);
  
  let maskedText = text;
  sortedItems.forEach(item => {
    const maskChar = getMaskChar(item.type);
    const maskLength = Math.min(item.match.length, 10);
    const mask = maskChar.repeat(maskLength);
    
    maskedText = 
      maskedText.slice(0, item.startIndex) + 
      mask + 
      maskedText.slice(item.endIndex);
  });
  
  return maskedText;
}

/**
 * マスク文字を取得
 */
function getMaskChar(type: string): string {
  const maskMap: Record<string, string> = {
    PERSON_NAME: '●',
    EMAIL: '●',
    PHONE: '●',
    ADDRESS: '■',
    COMPANY: '◆',
    ID: '▲',
    IP_ADDRESS: '◆',
    MONEY: '¥',
  };
  
  return maskMap[type] || '*';
}

/**
 * プライバシーチェックを実行
 */
export function checkPrivacy(text: string): PrivacyCheckResult {
  const detectedItems = detectPrivacyInfo(text);
  const hasPrivacyRisk = detectedItems.length > 0;
  
  // 最も高いリスクレベルを取得
  const riskLevel = detectedItems.reduce((highest, item) => {
    const levels: PrivacyRiskLevel[] = ['low', 'medium', 'high', 'critical'];
    const currentIndex = levels.indexOf(item.riskLevel);
    const highestIndex = levels.indexOf(highest);
    return currentIndex > highestIndex ? item.riskLevel : highest;
  }, 'low' as PrivacyRiskLevel);
  
  const maskedText = maskPrivacyInfo(text, detectedItems);
  
  // サマリーを生成
  const summary = generatePrivacySummary(detectedItems);
  
  return {
    hasPrivacyRisk,
    riskLevel,
    detectedItems,
    maskedText,
    summary,
  };
}

/**
 * プライバシーサマリーを生成
 */
function generatePrivacySummary(detectedItems: DetectedPrivacyInfo[]): string {
  if (detectedItems.length === 0) {
    return '個人情報は検出されませんでした。';
  }
  
  const typeCount = detectedItems.reduce((acc, item) => {
    acc[item.type] = (acc[item.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const typeLabels: Record<string, string> = {
    PERSON_NAME: '人名',
    EMAIL: 'メールアドレス',
    PHONE: '電話番号',
    ADDRESS: '住所',
    COMPANY: '会社名',
    ID: 'ID・番号',
    IP_ADDRESS: 'IPアドレス',
    MONEY: '金額',
  };
  
  const summaryParts = Object.entries(typeCount).map(([type, count]) => 
    `${typeLabels[type] || type}: ${count}件`
  );
  
  return `個人情報が検出されました（${summaryParts.join('、')}）`;
}

/**
 * プライバシー保護のための推奨事項を取得
 */
export function getPrivacyRecommendations(riskLevel: PrivacyRiskLevel): string[] {
  const recommendations: Record<PrivacyRiskLevel, string[]> = {
    low: [
      '一般的な情報のみが含まれています。',
      '必要に応じて具体的な情報を一般化することをお勧めします。',
    ],
    medium: [
      '中程度のプライバシーリスクが検出されました。',
      '組織名や識別可能な情報を一般化することを検討してください。',
      '必要に応じて関係者の同意を得てください。',
    ],
    high: [
      '高いプライバシーリスクが検出されました。',
      '個人を特定できる情報は必ずマスキングしてください。',
      '分析には一般化された情報を使用することを強く推奨します。',
      'データの取り扱いについて組織のプライバシーポリシーを確認してください。',
    ],
    critical: [
      '重大なプライバシーリスクが検出されました。',
      '住所やID番号などの機密情報が含まれています。',
      'これらの情報は即座にマスキングまたは削除してください。',
      '組織のセキュリティ担当者に相談することを推奨します。',
      'データ保護法規制への準拠を確認してください。',
    ],
  };
  
  return recommendations[riskLevel] || recommendations.low;
}

/**
 * 安全な分析用テキストを生成
 */
export function generateSafeAnalysisText(
  originalText: string,
  allowedTypes: string[] = []
): string {
  const checkResult = checkPrivacy(originalText);
  
  if (!checkResult.hasPrivacyRisk) {
    return originalText;
  }
  
  // 許可されたタイプ以外をフィルタリング
  const itemsToMask = checkResult.detectedItems.filter(
    item => !allowedTypes.includes(item.type)
  );
  
  return maskPrivacyInfo(originalText, itemsToMask);
}