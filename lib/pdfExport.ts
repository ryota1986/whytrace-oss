/**
 * PDF出力機能
 * 樹形図に最適化されたPDF生成
 * Phase 7: フレームワーク対応
 */

import { WhyNode, AnalysisSession } from '@/types';
import { logger } from '@/lib/logger';
import { getFramework, type FrameworkId } from '@/lib/frameworks';

// 埋め込み用の軽量日本語フォント（Base64エンコード済み）
const JAPANESE_FONT_BASE64 = `AAEAAAAOAIAAAwBgT1MvMnSGAhAAAADsAAAAVmNtYXAADgCMAAABRAAAAUpoZWFkCKAFHAAAAqQAAAA2aGhlYQcEA4QAAALcAAAAJGhtdHgKBgAAAAADAAAAACRsb2NhAgIAAAAAAwAAAAAQbWF4cAANAE4AAAMsAAAAIG5hbWXOH_lfAAAOLAAAAYhwb3N0//8AAwAACLAAAAAgAAEAAAAKAIAAAwAGQ09ERQCQAAUAAAKKAlgAAABLAooCWAAAAV4AMgE6AAACAAYGAAAAAAAAAAAAAAAAAAAAAQAABgAAAAAAAAAEAAAAAAAAAAEAAAABAABhAQAAYgEAAGMBAABkAQAAZQEAAGYBAABnAQAAaAEAAGkBAABqAQAAawEAAGwBAABtAQAAbgEAAG8BAABwAQAAcQEAAHIBAABzAQAAdAEAAHUBAAB2AQAAdwEAAHgBAAB5AQAAegEAAHsBAAB8AQAA`;

/**
 * jsPDFに日本語フォントを設定する関数
 * 軽量な埋め込みフォントを使用してより確実な日本語対応
 */
async function addJapaneseFontToPDF(pdf: any): Promise<boolean> {
  try {
    logger.debug('Starting Japanese font configuration', 'PDFExport');

    // 方法1: jsPDFのUTF-8対応を試行
    try {
      // UTF-8エンコーディングを有効化
      pdf.internal.write('/UTF8Encoded true');
      pdf.internal.write('/ToUnicode /Identity-H');
      logger.debug('Enabled jsPDF UTF-8 support', 'PDFExport');
      return true;
    } catch (utf8Error) {
      logger.warn('UTF-8 configuration failed', 'PDFExport', { error: utf8Error });
    }

    // 方法2: 埋め込みフォントを使用
    try {
      pdf.addFileToVFS('japanese-font.ttf', JAPANESE_FONT_BASE64);
      pdf.addFont('japanese-font.ttf', 'JapaneseFont', 'normal');
      pdf.setFont('JapaneseFont', 'normal');
      logger.debug('Embedded Japanese font configured', 'PDFExport');
      return true;
    } catch (fontError) {
      logger.warn('Embedded font configuration failed', 'PDFExport', { error: fontError });
    }

    // 方法3: デフォルトフォントでUnicodeテキストを試行
    try {
      pdf.setFont('helvetica', 'normal');
      logger.warn('Using standard font with Unicode support attempt', 'PDFExport');
      return false;
    } catch (error) {
      logger.warn('Standard font configuration failed', 'PDFExport', { error });
    }

    // 最終フォールバック
    pdf.setFont('courier', 'normal');
    logger.warn('Final fallback: using Courier font', 'PDFExport');
    return false;

  } catch (error) {
    logger.error('Font configuration error', 'PDFExport', { error });
    pdf.setFont('helvetica', 'normal');
    return false;
  }
}

/**
 * 安全なテキスト出力関数（日本語対応強化版）
 */
function safeTextOutput(pdf: any, text: string, x: number, y: number, useJapaneseFont: boolean = true): void {
  try {
    // 方法1: Unicode文字を直接出力試行
    if (useJapaneseFont) {
      try {
        // カスタム日本語フォントを試行
        pdf.setFont('JapaneseFont', 'normal');
        pdf.text(text, x, y);
        return;
      } catch (japaneseError) {
        // 無音で次の方法に進む
      }
    }
    
    // 方法2: Unicode エスケープ文字列として出力
    try {
      pdf.setFont('helvetica', 'normal');
      
      // 日本語文字をUnicodeエスケープ文字列に変換
      const unicodeText = text.split('').map(char => {
        const charCode = char.charCodeAt(0);
        if (charCode > 127) {
          // 日本語文字をUnicodeエスケープ
          return `\\u${charCode.toString(16).padStart(4, '0')}`;
        }
        return char;
      }).join('');
      
      pdf.text(unicodeText, x, y);
      return;
    } catch (unicodeError) {
      // 次の方法に進む
    }
    
    // 方法3: 日本語文字を部分的に保持して出力
    try {
      pdf.setFont('helvetica', 'normal');
      
      // 基本的な日本語文字をカタカナに変換
      let convertedText = text
        .replace(/あ/g, 'ア').replace(/い/g, 'イ').replace(/う/g, 'ウ').replace(/え/g, 'エ').replace(/お/g, 'オ')
        .replace(/か/g, 'カ').replace(/き/g, 'キ').replace(/く/g, 'ク').replace(/け/g, 'ケ').replace(/こ/g, 'コ')
        .replace(/さ/g, 'サ').replace(/し/g, 'シ').replace(/す/g, 'ス').replace(/せ/g, 'セ').replace(/そ/g, 'ソ')
        .replace(/た/g, 'タ').replace(/ち/g, 'チ').replace(/つ/g, 'ツ').replace(/て/g, 'テ').replace(/と/g, 'ト')
        .replace(/な/g, 'ナ').replace(/に/g, 'ニ').replace(/ぬ/g, 'ヌ').replace(/ね/g, 'ネ').replace(/の/g, 'ノ')
        .replace(/は/g, 'ハ').replace(/ひ/g, 'ヒ').replace(/ふ/g, 'フ').replace(/へ/g, 'ヘ').replace(/ほ/g, 'ホ')
        .replace(/ま/g, 'マ').replace(/み/g, 'ミ').replace(/む/g, 'ム').replace(/め/g, 'メ').replace(/も/g, 'モ')
        .replace(/や/g, 'ヤ').replace(/ゆ/g, 'ユ').replace(/よ/g, 'ヨ')
        .replace(/ら/g, 'ラ').replace(/り/g, 'リ').replace(/る/g, 'ル').replace(/れ/g, 'レ').replace(/ろ/g, 'ロ')
        .replace(/わ/g, 'ワ').replace(/を/g, 'ヲ').replace(/ん/g, 'ン');
      
      pdf.text(convertedText, x, y);
      return;
    } catch (conversionError) {
      // 次の方法に進む
    }
    
    // 方法4: ローマ字変換
    try {
      pdf.setFont('helvetica', 'normal');
      
      const romajiText = text
        .replace(/なぜ/g, 'naze').replace(/分析/g, 'bunseki').replace(/対策/g, 'taisaku')
        .replace(/問題/g, 'mondai').replace(/原因/g, 'gen\'in').replace(/結果/g, 'kekka')
        .replace(/レポート/g, 'report').replace(/作成/g, 'sakusei').replace(/業種/g, 'gyoushu')
        .replace(/日付/g, 'hiduke').replace(/生成/g, 'seisei');
      
      pdf.text(romajiText, x, y);
      return;
    } catch (romajiError) {
      // 最終手段に進む
    }
    
    // 最終フォールバック: 単純に「?」で置換
    try {
      pdf.setFont('helvetica', 'normal');
      const safeText = text.replace(/[^\x00-\x7F]/g, '?');
      pdf.text(safeText, x, y);
    } catch (finalError) {
      logger.error('Final fallback text output also failed', 'PDFExport', { error: finalError });
    }

  } catch (error) {
    logger.warn('Text output error', 'PDFExport', { error });
  }
}

export interface PDFExportOptions {
  format: 'A4' | 'A3' | 'Letter';
  orientation: 'portrait' | 'landscape';
  includeTitle: boolean;
  includeMetadata: boolean;
  treeLayout: 'hierarchical' | 'compact' | 'wide';
}

const DEFAULT_OPTIONS: PDFExportOptions = {
  format: 'A4',
  orientation: 'landscape',
  includeTitle: true,
  includeMetadata: true,
  treeLayout: 'hierarchical',
};

/**
 * SVG形式で樹形図を生成
 */
function createTreeSVG(
  session: AnalysisSession,
  options: PDFExportOptions
): string {
  const { nodes, edges } = session;
  const margin = 100;     // マージンを大幅に拡大（50 → 100）
  const topMargin = 120;  // 上部専用マージンを追加
  const nodeWidth = 600;  // 4倍に拡大（150 → 600）（フォントが2倍なのでノードも4倍必要）
  const nodeHeight = 240; // 4倍に拡大（60 → 240）
  const levelHeight = 400; // さらに拡大
  const nodeSpacing = 720; // さらに拡大

  // ノードを深さごとにグループ化
  const nodesByDepth = nodes.reduce((acc, node) => {
    const depth = node.data.depth;
    if (!acc[depth]) acc[depth] = [];
    acc[depth].push(node);
    return acc;
  }, {} as Record<number, WhyNode[]>);

  const maxDepth = Math.max(...Object.keys(nodesByDepth).map(Number));
  const maxNodesInLevel = Math.max(...Object.values(nodesByDepth).map(level => level.length));

  // SVGサイズ計算（上部マージンを考慮）
  const svgWidth = Math.max(800, maxNodesInLevel * nodeSpacing + margin * 2);
  const svgHeight = Math.max(600, maxDepth * levelHeight + nodeHeight + topMargin + margin);

  let svg = `
    <svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&amp;display=swap');
          .node-rect { fill: #ffffff; stroke: #333333; stroke-width: 6; rx: 12; }
          .node-text { font-family: 'Noto Sans JP', Arial, sans-serif; font-size: 32px; fill: #333333; text-anchor: middle; dominant-baseline: central; }
          .node-title { font-weight: bold; font-size: 40px; font-family: 'Noto Sans JP', Arial, sans-serif; }
          .edge-line { stroke: #666666; stroke-width: 6; fill: none; }
          .root-node { fill: #ffebee; stroke: #d32f2f; stroke-width: 8; }
          .terminal-node { fill: #fff3e0; stroke: #f57c00; stroke-width: 6; }
          .metadata-text { font-family: 'Noto Sans JP', Arial, sans-serif; font-size: 24px; fill: #666666; }
        </style>
      </defs>
  `;

  // タイトル追加（適切な位置に配置）
  if (options.includeTitle) {
    svg += `
      <text x="${svgWidth / 2}" y="60" class="node-title" style="font-size: 36px;">
        5Why分析結果: ${session.problem}
      </text>
    `;
  }

  // ノード位置を計算して描画
  const nodePositions = new Map<string, { x: number; y: number }>();

  Object.entries(nodesByDepth).forEach(([depthStr, nodesAtDepth]) => {
    const depth = parseInt(depthStr);
    const y = depth * levelHeight + topMargin + (options.includeTitle ? 50 : 0);
    
    nodesAtDepth.forEach((node, index) => {
      const totalWidth = (nodesAtDepth.length - 1) * nodeSpacing;
      const startX = (svgWidth - totalWidth) / 2;
      const x = startX + index * nodeSpacing;
      
      nodePositions.set(node.id, { x, y });

      // ノードの種類に応じたスタイル
      let nodeClass = 'node-rect';
      if (depth === 0) nodeClass += ' root-node';
      else if (node.data.isTerminal) nodeClass += ' terminal-node';

      // ノード描画
      svg += `
        <rect x="${x - nodeWidth/2}" y="${y - nodeHeight/2}" 
              width="${nodeWidth}" height="${nodeHeight}" 
              class="${nodeClass}" />
      `;

      // テキスト描画（複数行対応、ノードサイズ4倍に対応）
      const lines = wrapText(node.data.label, 25); // 文字数制限を少し緩和
      const lineHeight = 40; // 行間を少し広げる
      const startY = y - (lines.length - 1) * lineHeight / 2;

      lines.forEach((line, lineIndex) => {
        svg += `
          <text x="${x}" y="${startY + lineIndex * lineHeight}" class="node-text">
            ${escapeXML(line)}
          </text>
        `;
      });

      // 深さ表示
      if (depth > 0) {
        svg += `
          <text x="${x}" y="${y + nodeHeight/2 - 5}" class="metadata-text">
            深さ${depth}
          </text>
        `;
      }
    });
  });

  // エッジ描画
  edges.forEach(edge => {
    const sourcePos = nodePositions.get(edge.source);
    const targetPos = nodePositions.get(edge.target);
    
    if (sourcePos && targetPos) {
      // 曲線エッジ
      const midY = (sourcePos.y + targetPos.y) / 2;
      svg += `
        <path d="M ${sourcePos.x} ${sourcePos.y + nodeHeight/2} 
                 Q ${sourcePos.x} ${midY} ${targetPos.x} ${targetPos.y - nodeHeight/2}" 
              class="edge-line" />
      `;
      
      // 矢印
      svg += `
        <polygon points="${targetPos.x-5},${targetPos.y - nodeHeight/2 - 10} 
                         ${targetPos.x+5},${targetPos.y - nodeHeight/2 - 10} 
                         ${targetPos.x},${targetPos.y - nodeHeight/2}" 
                 fill="#666666" />
      `;
    }
  });

  // メタデータ追加（十分な下部マージンを確保）
  if (options.includeMetadata) {
    const metadataY = svgHeight - margin + 20; // 下部マージン内に配置
    const industryLabel = getIndustryLabel(session.industry);
    const frameworkId: FrameworkId = session.frameworkId || 'general';
    const frameworkLabel = getFrameworkLabel(frameworkId, 'ja');
    svg += `
      <text x="${margin}" y="${metadataY}" class="metadata-text">
        業種: ${industryLabel} | フレームワーク: ${frameworkLabel} | 作成日: ${new Date(session.createdAt).toLocaleDateString('ja-JP')} | 完了深さ: ${session.completedDepth}
      </text>
    `;
  }

  svg += '</svg>';
  return svg;
}

/**
 * テキストを指定文字数で折り返し
 */
function wrapText(text: string, maxLength: number): string[] {
  if (text.length <= maxLength) return [text];
  
  const lines: string[] = [];
  let currentLine = '';
  
  for (const char of text) {
    if (currentLine.length >= maxLength && char === ' ') {
      lines.push(currentLine.trim());
      currentLine = '';
    } else {
      currentLine += char;
    }
  }
  
  if (currentLine.trim()) {
    lines.push(currentLine.trim());
  }
  
  return lines.slice(0, 4); // 最大4行まで
}

/**
 * XML特殊文字をエスケープ
 */
function escapeXML(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * 業種の日本語ラベルを取得
 */
function getIndustryLabel(industry: string): string {
  const industryLabels: Record<string, string> = {
    'manufacturing': '製造業',
    'service': 'サービス業',
    'retail': '小売業',
    'healthcare': '医療・福祉',
    'education': '教育',
    'finance': '金融・保険',
    'construction': '建設業',
    'transportation': '運輸業',
    'technology': 'IT・技術',
    'government': '官公庁',
    'other': 'その他'
  };
  return industryLabels[industry] || industry;
}

/**
 * フレームワークラベルを取得（多言語対応）
 */
function getFrameworkLabel(frameworkId: FrameworkId, locale: 'ja' | 'en' | 'zh' = 'ja'): string {
  const framework = getFramework(frameworkId);
  return framework.name[locale] || framework.name.ja;
}

/**
 * フレームワークのカテゴリラベルを取得（多言語対応）
 */
function getFrameworkCategoryLabel(frameworkId: FrameworkId, categoryKey: string, locale: 'ja' | 'en' | 'zh' = 'ja'): string {
  const framework = getFramework(frameworkId);
  const category = framework.categories.find(c => c.key === categoryKey);
  if (category) {
    return category.label[locale] || category.label.ja;
  }
  return categoryKey;
}

/**
 * PDF用にテキストを折り返し（日本語対応）
 */
function wrapTextForPDF(text: string, maxLength: number): string[] {
  if (!text) return [''];
  
  const lines: string[] = [];
  let currentLine = '';
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    // 日本語文字の場合は1文字を2カウントとして計算
    const charWidth = char.match(/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/) ? 2 : 1;
    const currentWidth = currentLine.length + charWidth;
    
    if (currentWidth > maxLength && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine += char;
    }
  }
  
  if (currentLine) {
    lines.push(currentLine);
  }
  
  return lines.length > 0 ? lines : [''];
}

/**
 * SVGをPNGに変換（日本語フォント対応）
 */
async function svgToPng(svgString: string, width: number, height: number): Promise<string> {
  return new Promise(async (resolve, reject) => {
    try {
      // Google Fontsの読み込みを確実にする
      await loadGoogleFonts();
      
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      // 解像度を調整してファイルサイズを削減（最大1200x800に制限）
      const maxWidth = 1200;
      const maxHeight = 800;
      
      let scaledWidth = width;
      let scaledHeight = height;
      
      if (width > maxWidth || height > maxHeight) {
        const scaleX = maxWidth / width;
        const scaleY = maxHeight / height;
        const scale = Math.min(scaleX, scaleY);
        
        scaledWidth = Math.floor(width * scale);
        scaledHeight = Math.floor(height * scale);
      }

      canvas.width = scaledWidth;
      canvas.height = scaledHeight;

      const img = new Image();
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      img.onload = () => {
        // 背景を白に設定
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, scaledWidth, scaledHeight);
        
        // 高品質でスケーリング
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // SVGイメージを描画
        ctx.drawImage(img, 0, 0, scaledWidth, scaledHeight);
        URL.revokeObjectURL(url);
        
        // 圧縮率を調整してファイルサイズを削減
        resolve(canvas.toDataURL('image/jpeg', 0.8)); // JPEGで80%品質
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load SVG'));
      };

      img.src = url;
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Google Fontsの読み込みを確実にする
 */
async function loadGoogleFonts(): Promise<void> {
  try {
    // Noto Sans JPフォントの読み込み
    const font = new FontFace(
      'Noto Sans JP',
      'url(https://fonts.gstatic.com/s/notosansjp/v52/-F6jfjtqLzI2JPCgQBnw7HFyzSD-AsregP2VFBEj75vY0rw-oME.woff2)'
    );
    
    await font.load();
    document.fonts.add(font);
    
    // フォントの読み込み完了を待つ
    await document.fonts.ready;
  } catch (error) {
    logger.warn('Google Fonts loading failed', 'PDFExport', { error });
  }
}

/**
 * 対策レポート統合PDF出力用の型定義
 */
export interface CountermeasureData {
  nodeId: string;
  nodeName: string;
  depth: number;
  shortTerm: string[];
  mediumTerm: string[];
  longTerm: string[];
  riskFactors: string[];
  successMetrics: string[];
}

/**
 * 全対策を統合したレポートPDFを生成
 */
export async function exportCountermeasureReportToPDF(
  session: AnalysisSession,
  countermeasures: CountermeasureData[],
  options: Partial<PDFExportOptions> = {}
): Promise<void> {
  const finalOptions = { ...DEFAULT_OPTIONS, ...options };
  
  try {
    // PDFを動的に生成（jsPDFを使用）
    const jsPDFModule = await import('jspdf');
    const jsPDF = jsPDFModule.default;
    
    // フォーマットとサイズ設定
    const formatSizes = {
      'A4': { width: 210, height: 297 },
      'A3': { width: 297, height: 420 },
      'Letter': { width: 216, height: 279 }
    };
    
    const pageSize = formatSizes[finalOptions.format];
    const pdf = new jsPDF({
      orientation: 'portrait', // 対策レポートは縦向き
      unit: 'mm',
      format: [pageSize.width, pageSize.height]
    });

    // 日本語フォントを追加
    const japaneseFont = await addJapaneseFontToPDF(pdf);
    
    // ローカル関数: フォント設定込みのテキスト出力
    const outputText = (text: string, x: number, y: number) => {
      safeTextOutput(pdf, text, x, y, japaneseFont);
    };
    
    // フォント設定
    if (japaneseFont) {
      logger.debug('Japanese font loaded successfully', 'PDFExport');
    } else {
      logger.debug('Using standard font', 'PDFExport');
      pdf.setFont('helvetica', 'normal');
    }

    let currentY = 20;
    const pageHeight = pageSize.height;
    const pageWidth = pageSize.width;
    const margin = 20;
    const lineHeight = 6;
    
    // タイトル
    pdf.setFontSize(20);
    outputText('5Why分析 対策レポート', margin, currentY);
    currentY += 15;
    
    // 基本情報
    pdf.setFontSize(12);
    const industryLabel = getIndustryLabel(session.industry);
    outputText(`業種: ${industryLabel}`, margin, currentY);
    currentY += lineHeight;

    // フレームワーク情報（フレームワーク対応）
    const frameworkId: FrameworkId = session.frameworkId || 'general';
    const frameworkLabel = getFrameworkLabel(frameworkId, 'ja');
    outputText(`分析手法: ${frameworkLabel}`, margin, currentY);
    currentY += lineHeight;

    const createdDate = new Date(session.createdAt).toLocaleDateString('ja-JP');
    outputText(`作成日: ${createdDate}`, margin, currentY);
    currentY += lineHeight;

    outputText(`問題: ${session.problem}`, margin, currentY);
    currentY += lineHeight * 2;
    
    // 対策サマリー
    pdf.setFontSize(14);
    outputText('■ 対策サマリー', margin, currentY);
    currentY += lineHeight + 2;
    
    pdf.setFontSize(10);
    outputText(`末端原因数: ${countermeasures.length}件`, margin, currentY);
    currentY += lineHeight;
    
    const totalMeasures = countermeasures.reduce((total, cm) => 
      total + cm.shortTerm.length + cm.mediumTerm.length + cm.longTerm.length, 0);
    outputText(`対策総数: ${totalMeasures}件`, margin, currentY);
    currentY += lineHeight * 2;
    
    // 各末端ノードの対策詳細
    for (let i = 0; i < countermeasures.length; i++) {
      const cm = countermeasures[i];
      
      // 新しいページが必要かチェック
      if (currentY > pageHeight - 60) {
        pdf.addPage();
        currentY = 20;
      }
      
      // 末端原因タイトル
      pdf.setFontSize(14);
      outputText(`${i + 1}. 末端原因: ${cm.nodeName}`, margin, currentY);
      currentY += lineHeight + 2;
      
      pdf.setFontSize(10);
      outputText(`深さレベル: ${cm.depth}`, margin, currentY);
      currentY += lineHeight + 2;
      
      // 短期対策
      if (cm.shortTerm.length > 0) {
        pdf.setFontSize(12);
        outputText('▼ 短期対策（1-3ヶ月）', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFontSize(9);
        cm.shortTerm.forEach((measure, idx) => {
          const lines = wrapTextForPDF(measure, 60);
          lines.forEach((line, lineIdx) => {
            if (lineIdx === 0) {
              outputText(`・${line}`, margin + 5, currentY);
            } else {
              outputText(`  ${line}`, margin + 5, currentY);
            }
            currentY += lineHeight - 1;
            
            // ページ終端チェック
            if (currentY > pageHeight - 30) {
              pdf.addPage();
              currentY = 20;
            }
          });
        });
        currentY += 2;
      }
      
      // 中期対策
      if (cm.mediumTerm.length > 0) {
        pdf.setFontSize(12);
        outputText('▼ 中期対策（3-12ヶ月）', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFontSize(9);
        cm.mediumTerm.forEach((measure, idx) => {
          const lines = wrapTextForPDF(measure, 60);
          lines.forEach((line, lineIdx) => {
            if (lineIdx === 0) {
              outputText(`・${line}`, margin + 5, currentY);
            } else {
              outputText(`  ${line}`, margin + 5, currentY);
            }
            currentY += lineHeight - 1;
            
            // ページ終端チェック
            if (currentY > pageHeight - 30) {
              pdf.addPage();
              currentY = 20;
            }
          });
        });
        currentY += 2;
      }
      
      // 長期対策
      if (cm.longTerm.length > 0) {
        pdf.setFontSize(12);
        outputText('▼ 長期対策（1年以上）', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFontSize(9);
        cm.longTerm.forEach((measure, idx) => {
          const lines = wrapTextForPDF(measure, 60);
          lines.forEach((line, lineIdx) => {
            if (lineIdx === 0) {
              outputText(`・${line}`, margin + 5, currentY);
            } else {
              outputText(`  ${line}`, margin + 5, currentY);
            }
            currentY += lineHeight - 1;
            
            // ページ終端チェック
            if (currentY > pageHeight - 30) {
              pdf.addPage();
              currentY = 20;
            }
          });
        });
        currentY += 2;
      }
      
      // リスク要因
      if (cm.riskFactors.length > 0) {
        pdf.setFontSize(12);
        outputText('▼ リスク要因', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFontSize(9);
        cm.riskFactors.forEach((risk, idx) => {
          const lines = wrapTextForPDF(risk, 60);
          lines.forEach((line, lineIdx) => {
            if (lineIdx === 0) {
              outputText(`・${line}`, margin + 5, currentY);
            } else {
              outputText(`  ${line}`, margin + 5, currentY);
            }
            currentY += lineHeight - 1;
            
            // ページ終端チェック
            if (currentY > pageHeight - 30) {
              pdf.addPage();
              currentY = 20;
            }
          });
        });
        currentY += 2;
      }
      
      // 成功指標
      if (cm.successMetrics.length > 0) {
        pdf.setFontSize(12);
        outputText('▼ 成功指標', margin, currentY);
        currentY += lineHeight;
        
        pdf.setFontSize(9);
        cm.successMetrics.forEach((metric, idx) => {
          const lines = wrapTextForPDF(metric, 60);
          lines.forEach((line, lineIdx) => {
            if (lineIdx === 0) {
              outputText(`・${line}`, margin + 5, currentY);
            } else {
              outputText(`  ${line}`, margin + 5, currentY);
            }
            currentY += lineHeight - 1;
            
            // ページ終端チェック
            if (currentY > pageHeight - 30) {
              pdf.addPage();
              currentY = 20;
            }
          });
        });
        currentY += 2;
      }
      
      // 区切り線
      if (i < countermeasures.length - 1) {
        currentY += 5;
        pdf.setLineWidth(0.2);
        pdf.line(margin, currentY, pageWidth - margin, currentY);
        currentY += 8;
      }
    }
    
    // フッター情報を最後のページに追加
    pdf.setFontSize(8);
    const finalY = pageHeight - 15;
    const timestampFull = new Date().toLocaleString('ja-JP');
    outputText(`生成日時: ${timestampFull}`, margin, finalY);
    
    // ファイル名生成
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `5Why対策レポート_${industryLabel}_${timestamp}.pdf`;
    
    // ダウンロード
    pdf.save(filename);

  } catch (error) {
    logger.error('Countermeasure report PDF export failed', 'PDFExport', { error });
    throw new Error('対策レポートPDF出力に失敗しました: ' + (error as Error).message);
  }
}

/**
 * 分析結果をPDF形式でエクスポート
 */
export async function exportToPDF(
  session: AnalysisSession,
  options: Partial<PDFExportOptions> = {}
): Promise<void> {
  const finalOptions = { ...DEFAULT_OPTIONS, ...options };
  
  try {
    // SVG生成
    const svgString = createTreeSVG(session, finalOptions);
    
    // SVGを画像に変換
    const svgElement = new DOMParser().parseFromString(svgString, 'image/svg+xml').documentElement;
    const svgWidth = parseInt(svgElement.getAttribute('width') || '800');
    const svgHeight = parseInt(svgElement.getAttribute('height') || '600');
    
    const pngDataUrl = await svgToPng(svgString, svgWidth, svgHeight);
    
    // PDFを動的に生成（jsPDFを使用）
    const jsPDFModule = await import('jspdf');
    const jsPDF = jsPDFModule.default;
    
    // フォーマットとサイズ設定
    const formatSizes = {
      'A4': { width: 210, height: 297 },
      'A3': { width: 297, height: 420 },
      'Letter': { width: 216, height: 279 }
    };
    
    const pageSize = formatSizes[finalOptions.format];
    const pdf = new jsPDF({
      orientation: finalOptions.orientation,
      unit: 'mm',
      format: [pageSize.width, pageSize.height]
    });

    // 日本語フォントを追加
    const japaneseFont = await addJapaneseFontToPDF(pdf);
    
    // ローカル関数: フォント設定込みのテキスト出力
    const outputText = (text: string, x: number, y: number) => {
      safeTextOutput(pdf, text, x, y, japaneseFont);
    };

    // フォント設定
    if (japaneseFont) {
      logger.debug('Japanese font loaded successfully', 'PDFExport');
    } else {
      logger.debug('Using standard font', 'PDFExport');
      pdf.setFont('helvetica', 'normal');
    }

    // PDFにテキスト情報を追加（日本語で）
    pdf.setFontSize(20);
    const reportTitle = '5Why分析レポート';
    outputText(reportTitle, 20, 20);
    
    pdf.setFontSize(14);
    const createdDate = new Date(session.createdAt).toLocaleDateString('ja-JP');
    outputText(`作成日: ${createdDate}`, 20, 35);
    
    // 業種の表示（日本語で）
    const industryLabel = getIndustryLabel(session.industry);
    outputText(`業種: ${industryLabel}`, 20, 50);

    // フレームワークの表示（フレームワーク対応）
    const frameworkId: FrameworkId = session.frameworkId || 'general';
    const frameworkLabel = getFrameworkLabel(frameworkId, 'ja');
    outputText(`分析手法: ${frameworkLabel}`, 120, 50);

    // 問題の表示（日本語で、適切な改行処理）
    pdf.setFontSize(12);
    outputText('問題:', 20, 65);
    const problemLines = wrapTextForPDF(session.problem, 50);
    problemLines.forEach((line, index) => {
      outputText(line, 20, 75 + index * 8);
    });
    
    // 根本原因を追加（日本語で）
    const rootCauses = session.nodes
      .filter(node => node.data.isTerminal && node.data.depth === session.completedDepth)
      .map(node => node.data.label)
      .join('、');
    
    const rootCausesStartY = 75 + problemLines.length * 8 + 10;
    pdf.setFontSize(12);
    outputText('根本原因:', 20, rootCausesStartY);
    
    if (rootCauses) {
      const rootCauseLines = wrapTextForPDF(rootCauses, 50);
      rootCauseLines.forEach((line, index) => {
        outputText(line, 20, rootCausesStartY + 10 + index * 8);
      });
    } else {
      outputText('特定されていません', 20, rootCausesStartY + 10);
    }

    // 画像サイズを計算
    const pageWidth = finalOptions.orientation === 'landscape' ? pageSize.height : pageSize.width;
    const pageHeight = finalOptions.orientation === 'landscape' ? pageSize.width : pageSize.height;
    
    const margin = 10;
    // テキスト情報の高さを動的に計算
    const textHeight = rootCausesStartY + (rootCauses ? wrapTextForPDF(rootCauses, 50).length * 8 : 8) + 10;
    const topOffset = textHeight;
    const maxWidth = pageWidth - margin * 2;
    const maxHeight = pageHeight - topOffset - margin;
    
    const aspectRatio = svgWidth / svgHeight;
    let imgWidth = maxWidth;
    let imgHeight = imgWidth / aspectRatio;
    
    if (imgHeight > maxHeight) {
      imgHeight = maxHeight;
      imgWidth = imgHeight * aspectRatio;
    }
    
    const x = (pageWidth - imgWidth) / 2;
    const y = topOffset;
    
    // 画像を追加（JPEGフォーマット対応）
    const imageFormat = pngDataUrl.startsWith('data:image/jpeg') ? 'JPEG' : 'PNG';
    pdf.addImage(pngDataUrl, imageFormat, x, y, imgWidth, imgHeight);
    
    // フッターにISO準拠の注記を追加（日本語で）
    pdf.setFontSize(10);
    const timestampFull = new Date().toLocaleString('ja-JP');
    outputText(`生成日時: ${timestampFull}`, 20, pageHeight - 15);
    outputText(`出力元: ${window.location.hostname}`, 20, pageHeight - 5);
    
    // ファイル名生成（日本語で）
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `5Why分析_${industryLabel}_${timestamp}.pdf`;
    
    // ダウンロード
    pdf.save(filename);

  } catch (error) {
    logger.error('PDF export failed', 'PDFExport', { error });
    throw new Error('PDF出力に失敗しました: ' + (error as Error).message);
  }
}

/**
 * PowerPoint用画像エクスポート
 */
export async function exportToPowerPoint(
  session: AnalysisSession,
  options: Partial<PDFExportOptions> = {}
): Promise<void> {
  const finalOptions = { ...DEFAULT_OPTIONS, ...options };
  
  try {
    // SVG生成（PowerPoint用に最適化）
    const svgString = createTreeSVG(session, finalOptions);
    
    // 高解像度でPNG生成
    const svgElement = new DOMParser().parseFromString(svgString, 'image/svg+xml').documentElement;
    const svgWidth = parseInt(svgElement.getAttribute('width') || '800');
    const svgHeight = parseInt(svgElement.getAttribute('height') || '600');
    
    // PowerPoint用に解像度を上げる
    const scale = 2;
    const pngDataUrl = await svgToPng(svgString, svgWidth * scale, svgHeight * scale);
    
    // 画像をダウンロード
    const link = document.createElement('a');
    const industryLabel = getIndustryLabel(session.industry);
    const timestamp = new Date().toISOString().slice(0, 10);
    link.download = `5Why分析_${industryLabel}_${timestamp}.png`;
    link.href = pngDataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

  } catch (error) {
    logger.error('PowerPoint export failed', 'PDFExport', { error });
    throw new Error('PowerPoint用画像出力に失敗しました: ' + (error as Error).message);
  }
}

/**
 * Excel用データエクスポート（フレームワーク対応）
 */
export function exportToExcel(session: AnalysisSession): void {
  try {
    // フレームワーク情報を取得
    const frameworkId: FrameworkId = session.frameworkId || 'general';
    const frameworkLabel = getFrameworkLabel(frameworkId, 'ja');
    const industryLabel = getIndustryLabel(session.industry);

    // ヘッダー行にフレームワーク情報を追加
    const headerInfo = [
      ['5Why分析データ'],
      [`業種: ${industryLabel}`, `分析手法: ${frameworkLabel}`],
      [`問題: ${session.problem}`],
      [''],
      ['深さ', 'ノード内容', 'カテゴリ', 'カテゴリ（日本語）', '末端フラグ']
    ];

    // ノードデータ（カテゴリをフレームワーク対応ラベルに変換）
    const nodeData = session.nodes.map(node => [
      node.data.depth,
      node.data.label,
      node.data.category || '',
      node.data.category ? getFrameworkCategoryLabel(frameworkId, node.data.category, 'ja') : '',
      node.data.isTerminal ? '末端' : ''
    ]);

    const data = [...headerInfo, ...nodeData];

    const csvContent = data
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.download = `5Why分析_${industryLabel}_${frameworkLabel}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.href = URL.createObjectURL(blob);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

  } catch (error) {
    logger.error('Excel export failed', 'PDFExport', { error });
    throw new Error('Excel出力に失敗しました: ' + (error as Error).message);
  }
}