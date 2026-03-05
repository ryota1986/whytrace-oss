/**
 * Mermaid図を使用したPDF樹形図エクスポートシステム V2
 * CSP対応版 - インラインSVG生成
 */

import { WhyNode, AnalysisSession } from '@/types';
import i18n from '@/lib/i18n';

export interface MermaidPDFOptions {
  format: 'A4' | 'A3' | 'Letter';
  orientation: 'portrait' | 'landscape';
  includeTitle: boolean;
  includeMetadata: boolean;
  nodeColors: {
    root: string;
    terminal: string;
    normal: string;
  };
  printDialog: boolean;
}

const DEFAULT_OPTIONS: MermaidPDFOptions = {
  format: 'A4',
  orientation: 'landscape',
  includeTitle: true,
  includeMetadata: true,
  nodeColors: {
    root: '#ffebee',
    terminal: '#fff3e0',
    normal: '#ffffff'
  },
  printDialog: true,
};

/**
 * 業種のローカライズされたラベルを取得
 */
function getIndustryLabel(industry: string): string {
  // i18nからローカライズされた業種名を取得
  const industryKey = `industries.${industry}`;
  const localizedLabel = i18n.t(industryKey);
  
  // 翻訳が見つからない場合は元の値を返す
  return localizedLabel !== industryKey ? localizedLabel : industry;
}

/**
 * WhyNodeデータをSVG形式の樹形図に変換
 */
function generateTreeSVG(session: AnalysisSession, options: MermaidPDFOptions): string {
  const { nodes, edges } = session;
  
  // ノードを深さごとにグループ化
  const nodesByDepth: Record<number, WhyNode[]> = {};
  let maxDepth = 0;
  
  nodes.forEach(node => {
    const depth = node.data.depth;
    if (!nodesByDepth[depth]) {
      nodesByDepth[depth] = [];
    }
    nodesByDepth[depth].push(node);
    maxDepth = Math.max(maxDepth, depth);
  });

  // SVGのサイズ計算（長い日本語テキストに完全対応）
  const nodeWidth = 450; // 幅を更に拡大して16文字/行に対応
  const nodeHeight = 180; // 高さも増やして最大10行に対応
  const horizontalGap = 80; // 水平間隔を十分に確保
  const verticalGap = 200; // 垂直間隔も増やして対応
  
  // 各深さでの最大ノード数を計算
  let maxNodesInDepth = 0;
  Object.values(nodesByDepth).forEach(depthNodes => {
    maxNodesInDepth = Math.max(maxNodesInDepth, depthNodes.length);
  });
  
  const svgWidth = Math.max(800, maxNodesInDepth * (nodeWidth + horizontalGap) + 100);
  const svgHeight = (maxDepth + 1) * (nodeHeight + verticalGap) + 100;
  
  // ノードの位置を計算
  const nodePositions: Record<string, { x: number; y: number }> = {};
  
  Object.entries(nodesByDepth).forEach(([depth, depthNodes]) => {
    const depthNum = parseInt(depth);
    const totalWidth = depthNodes.length * (nodeWidth + horizontalGap) - horizontalGap;
    const startX = (svgWidth - totalWidth) / 2;
    
    depthNodes.forEach((node, index) => {
      nodePositions[node.id] = {
        x: startX + index * (nodeWidth + horizontalGap),
        y: 50 + depthNum * (nodeHeight + verticalGap)
      };
    });
  });
  
  // SVG生成
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}">`;
  
  // スタイル定義
  svg += `
    <defs>
      <style>
        .node-rect { stroke-width: 2; }
        .node-text { font-family: 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', 'Hiragino Sans', 'Meiryo', sans-serif; font-size: 24px; font-weight: 400; }
        .edge-line { stroke: #666; stroke-width: 2; fill: none; }
        .arrow { fill: #666; }
      </style>
      <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
        <polygon points="0 0, 10 3, 0 6" class="arrow"/>
      </marker>
    </defs>
  `;
  
  // エッジを描画
  edges.forEach(edge => {
    const source = nodePositions[edge.source];
    const target = nodePositions[edge.target];
    if (source && target) {
      const x1 = source.x + nodeWidth / 2;
      const y1 = source.y + nodeHeight;
      const x2 = target.x + nodeWidth / 2;
      const y2 = target.y;
      
      svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="edge-line" marker-end="url(#arrowhead)"/>`;
    }
  });
  
  // ノードを描画
  nodes.forEach(node => {
    const pos = nodePositions[node.id];
    if (pos) {
      let fillColor = options.nodeColors.normal;
      let strokeColor = '#333';
      
      if (node.data.depth === 0) {
        fillColor = options.nodeColors.root;
        strokeColor = '#d32f2f';
      } else if (node.data.isTerminal) {
        fillColor = options.nodeColors.terminal;
        strokeColor = '#f57c00';
      }
      
      // 矩形を描画
      svg += `<rect x="${pos.x}" y="${pos.y}" width="${nodeWidth}" height="${nodeHeight}" 
                    fill="${fillColor}" stroke="${strokeColor}" class="node-rect" rx="5"/>`;
      
      // テキストを描画（長い日本語テキスト完全対応）
      const label = node.data.label;
      const maxCharsPerLine = 16; // 1行あたりの文字数を16文字に設定
      const maxLines = 10; // 最大行数を10行まで増加して全文表示
      const lines: string[] = [];
      
      // 日本語文字の場合の文字幅を考慮（調整版）
      const getCharWidth = (char: string) => {
        // 日本語文字（ひらがな、カタカナ、漢字）は1文字分とカウント
        if (/[\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/.test(char)) {
          return 1;
        }
        // 英数字は0.5文字分
        return 0.5;
      };
      
      if (label.length <= maxCharsPerLine) {
        lines.push(label);
      } else {
        let currentLine = '';
        let currentWidth = 0;
        const chars = Array.from(label); // Unicodeサロゲートペアに対応
        
        for (const char of chars) {
          const charWidth = getCharWidth(char);
          
          if (currentWidth + charWidth <= maxCharsPerLine) {
            currentLine += char;
            currentWidth += charWidth;
          } else {
            // 現在の行が空でない場合は追加
            if (currentLine) {
              lines.push(currentLine);
              // 最大行数に達した場合は残りのテキストを最終行に追加
              if (lines.length >= maxLines - 1) {
                const remaining = chars.slice(chars.indexOf(char)).join('');
                if (remaining.length > 3) {
                  // 残りが3文字以上なら省略記号を追加
                  lines.push('...');
                } else if (remaining.length > 0) {
                  // 残りが3文字以下なら最終行に追加
                  lines.push(remaining);
                }
                break;
              }
            }
            currentLine = char;
            currentWidth = charWidth;
          }
        }
        
        if (currentLine && lines.length < maxLines) {
          lines.push(currentLine);
        }
      }
      
      const lineHeight = 28; // フォントサイズ24pxに対して十分な行間を確保
      const textY = pos.y + nodeHeight / 2 - ((lines.length - 1) * lineHeight) / 2;
      
      lines.forEach((line, i) => {
        // XMLエスケープ処理を追加
        const escapedLine = line
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
          
        svg += `<text x="${pos.x + nodeWidth / 2}" y="${textY + i * lineHeight}" 
                      text-anchor="middle" dominant-baseline="middle" class="node-text">
                  ${escapedLine}
                </text>`;
      });
    }
  });
  
  svg += '</svg>';
  return svg;
}

/**
 * 統合版HTML生成（樹形図+対策）
 */
function createIntegratedHTML(
  session: AnalysisSession,
  options: MermaidPDFOptions,
  countermeasures?: any[]
): string {
  const svgDiagram = generateTreeSVG(session, options);
  const industryLabel = getIndustryLabel(session.industry);
  
  // 現在の言語設定に基づいて日付フォーマットを決定
  const currentLanguage = i18n.language || 'ja';
  let locale = 'ja-JP';
  
  switch (currentLanguage) {
    case 'en':
      locale = 'en-US';
      break;
    case 'zh':
      locale = 'zh-CN';
      break;
    default:
      locale = 'ja-JP';
  }
  
  const createdDate = new Date(session.createdAt).toLocaleDateString(locale);
  const timestamp = new Date().toLocaleString(locale);

  // 根本原因リスト
  const rootCauses = session.nodes
    .filter(node => node.data.isTerminal && node.data.depth === session.completedDepth)
    .map(node => node.data.label);

  const styles = `
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap');
      
      body {
        font-family: 'Noto Sans JP', Arial, sans-serif;
        margin: 0;
        padding: 20px;
        background: white;
        color: #333;
        line-height: 1.6;
      }
      
      .print-container {
        max-width: 100%;
        margin: 0 auto;
      }
      
      .report-header {
        text-align: center;
        margin-bottom: 30px;
        padding-bottom: 20px;
        border-bottom: 2px solid #e0e0e0;
      }
      
      .report-title {
        font-size: 28px;
        font-weight: bold;
        color: #d32f2f;
        margin-bottom: 15px;
      }
      
      .metadata {
        font-size: 14px;
        color: #666;
        display: flex;
        justify-content: center;
        gap: 30px;
        flex-wrap: wrap;
      }
      
      .problem-section {
        margin: 20px 0;
        padding: 20px;
        background: #f5f5f5;
        border-radius: 8px;
      }
      
      .problem-title {
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 10px;
        color: #d32f2f;
      }
      
      .problem-text {
        font-size: 16px;
        line-height: 1.6;
      }
      
      .diagram-container {
        margin: 30px 0;
        text-align: center;
        padding: 20px;
        background: #fafafa;
        border-radius: 8px;
        border: 1px solid #e0e0e0;
        overflow-x: auto;
      }
      
      .diagram-container svg {
        max-width: 100%;
        height: auto;
      }
      
      .root-causes-section {
        margin: 20px 0;
        padding: 20px;
        background: #fff3e0;
        border-radius: 8px;
      }
      
      .root-causes-title {
        font-size: 18px;
        font-weight: bold;
        margin-bottom: 15px;
        color: #f57c00;
      }
      
      .root-causes-list {
        font-size: 16px;
        line-height: 1.8;
      }
      
      .countermeasures-section {
        margin: 30px 0;
        padding: 20px;
        background: #f8f9fa;
        border-radius: 8px;
        border: 1px solid #e9ecef;
      }
      
      .countermeasures-table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
      }
      
      .countermeasures-table th,
      .countermeasures-table td {
        border: 1px solid #dee2e6;
        padding: 10px;
        text-align: left;
        vertical-align: top;
      }
      
      .countermeasures-table th {
        background-color: #e3f2fd;
        font-weight: bold;
        color: #1976d2;
      }
      
      .countermeasures-table tr:nth-child(even) {
        background-color: #f9f9f9;
      }
      
      .measure-type-header {
        background-color: #e8f5e9;
        font-weight: bold;
      }
      
      .measure-detail {
        margin: 5px 0;
      }
      
      .measure-label {
        font-weight: bold;
        color: #495057;
        margin-right: 5px;
      }
      
      .countermeasures-title {
        font-size: 20px;
        font-weight: bold;
        margin-bottom: 20px;
        color: #2c3e50;
        text-align: center;
      }
      
      .countermeasure-item {
        margin: 20px 0;
        padding: 15px;
        background: white;
        border-radius: 6px;
        border: 1px solid #dee2e6;
        break-inside: avoid;
        page-break-inside: avoid;
      }
      
      .countermeasure-header {
        background: #e3f2fd;
        margin: -15px -15px 15px -15px;
        padding: 12px 15px;
        border-radius: 6px 6px 0 0;
        border-bottom: 1px solid #bbdefb;
      }
      
      .countermeasure-node-title {
        font-size: 16px;
        font-weight: bold;
        color: #1976d2;
        margin-bottom: 4px;
      }
      
      .countermeasure-depth {
        font-size: 12px;
        color: #666;
      }
      
      .measure-rationale, .measure-effect, .measure-kpi, .measure-priority, .measure-days {
        font-size: 12px;
        color: #555;
        margin-left: 15px;
        margin-top: 3px;
        line-height: 1.3;
      }
      
      .measure-effect {
        color: #2e7d32;
        font-weight: 500;
      }
      
      .measure-kpi {
        color: #1565c0;
        font-weight: 500;
      }
      
      .measure-section {
        margin: 12px 0;
      }
      
      .measure-section-title {
        font-size: 14px;
        font-weight: bold;
        color: #495057;
        margin-bottom: 8px;
        padding: 4px 0;
        border-bottom: 1px solid #e9ecef;
      }
      
      .measure-list {
        margin-left: 15px;
      }
      
      .measure-item {
        margin: 8px 0;
        line-height: 1.5;
        color: #343a40;
      }
      
      .measure-rationale {
        margin-left: 20px;
        margin-top: 4px;
        font-size: 13px;
        color: #6c757d;
        font-style: italic;
      }

      .footer {
        margin-top: 40px;
        padding-top: 20px;
        border-top: 1px solid #e0e0e0;
        font-size: 12px;
        color: #666;
        text-align: center;
      }
      
      @media print {
        body {
          print-color-adjust: exact;
          -webkit-print-color-adjust: exact;
        }
        
        .print-container {
          max-width: none;
        }
        
        .diagram-container {
          break-inside: avoid;
          page-break-inside: avoid;
        }
      }
    </style>
  `;

  const headerHTML = options.includeTitle ? `
    <div class="report-header">
      <div class="report-title">${i18n.t('pdf_report.title')}</div>
      <div class="metadata">
        <span>${i18n.t('pdf_report.industry')}: ${industryLabel}</span>
        <span>${i18n.t('pdf_report.created_date')}: ${createdDate}</span>
        <span>${i18n.t('pdf_report.completion_depth')}: ${session.completedDepth}</span>
      </div>
    </div>
  ` : '';

  const problemHTML = `
    <div class="problem-section">
      <div class="problem-title">${i18n.t('pdf_report.analysis_target_problem')}</div>
      <div class="problem-text">${session.problem}</div>
    </div>
  `;

  const diagramHTML = `
    <div class="diagram-container">
      ${svgDiagram}
    </div>
  `;

  const rootCausesHTML = rootCauses.length > 0 ? `
    <div class="root-causes-section">
      <div class="root-causes-title">${i18n.t('pdf_report.identified_root_causes')}</div>
      <div class="root-causes-list">
        ${rootCauses.map((cause, index) => `${index + 1}. ${cause}`).join('<br>')}
      </div>
    </div>
  ` : '';

  // 対策セクションの生成（表形式）
  const countermeasuresHTML = countermeasures && countermeasures.length > 0 ? `
    <div class="countermeasures-section">
      <div class="countermeasures-title">${i18n.t('pdf_report.countermeasures_list')}</div>
      ${countermeasures.map((cm, index) => `
        <div class="countermeasure-item">
          <div class="countermeasure-header">
            <div class="countermeasure-node-title">${index + 1}. ${i18n.t('pdf_report.terminal_cause')}: ${cm.nodeName}</div>
            <div class="countermeasure-depth">${i18n.t('pdf_report.depth_level')}: ${cm.depth}</div>
          </div>
          
          <table class="countermeasures-table">
            <thead>
              <tr>
                <th style="width: 15%;">${i18n.t('pdf_report.measure_type')}</th>
                <th style="width: 25%;">${i18n.t('pdf_report.item')}</th>
                <th style="width: 20%;">${i18n.t('pdf_report.selection_reason')}</th>
                <th style="width: 15%;">${i18n.t('pdf_report.expected_effect')}</th>
                <th style="width: 15%;">${i18n.t('pdf_report.effectiveness_indicator')}</th>
                <th style="width: 10%;">${i18n.t('pdf_report.priority_days')}</th>
              </tr>
            </thead>
            <tbody>
              ${cm.preventive && cm.preventive.length > 0 ? cm.preventive.map((measure: any, idx: number) => `
                <tr>
                  ${idx === 0 ? `<td rowspan="${cm.preventive.length}" class="measure-type-header">${i18n.t('pdf_report.preventive_measures')}</td>` : ''}
                  <td>${typeof measure === 'string' ? measure : measure.description || measure}</td>
                  <td>${measure.rationale || '-'}</td>
                  <td>${measure.expectedEffect || '-'}</td>
                  <td>${measure.kpi || '-'}</td>
                  <td>
                    ${measure.priority || '-'}<br/>
                    ${measure.estimatedDays ? `${measure.estimatedDays}${i18n.t('pdf_report.days_unit')}` : '-'}
                  </td>
                </tr>
              `).join('') : ''}
              
              ${cm.shortTerm && cm.shortTerm.length > 0 ? cm.shortTerm.map((measure: any, idx: number) => `
                <tr>
                  ${idx === 0 ? `<td rowspan="${cm.shortTerm.length}" class="measure-type-header">${i18n.t('pdf_report.short_term_measures')}</td>` : ''}
                  <td>${typeof measure === 'string' ? measure : measure.description || measure}</td>
                  <td>${measure.rationale || '-'}</td>
                  <td>${measure.expectedEffect || '-'}</td>
                  <td>${measure.kpi || '-'}</td>
                  <td>
                    ${measure.priority || '-'}<br/>
                    ${measure.estimatedDays ? `${measure.estimatedDays}${i18n.t('pdf_report.days_unit')}` : '-'}
                  </td>
                </tr>
              `).join('') : ''}
              
              ${cm.mediumTerm && cm.mediumTerm.length > 0 ? cm.mediumTerm.map((measure: any, idx: number) => `
                <tr>
                  ${idx === 0 ? `<td rowspan="${cm.mediumTerm.length}" class="measure-type-header">${i18n.t('pdf_report.medium_term_measures')}</td>` : ''}
                  <td>${typeof measure === 'string' ? measure : measure.description || measure}</td>
                  <td>${measure.rationale || '-'}</td>
                  <td>${measure.expectedEffect || '-'}</td>
                  <td>${measure.kpi || '-'}</td>
                  <td>
                    ${measure.priority || '-'}<br/>
                    ${measure.estimatedDays ? `${measure.estimatedDays}${i18n.t('pdf_report.days_unit')}` : '-'}
                  </td>
                </tr>
              `).join('') : ''}
              
              ${cm.longTerm && cm.longTerm.length > 0 ? cm.longTerm.map((measure: any, idx: number) => `
                <tr>
                  ${idx === 0 ? `<td rowspan="${cm.longTerm.length}" class="measure-type-header">${i18n.t('pdf_report.long_term_measures')}</td>` : ''}
                  <td>${typeof measure === 'string' ? measure : measure.description || measure}</td>
                  <td>${measure.rationale || '-'}</td>
                  <td>${measure.expectedEffect || '-'}</td>
                  <td>${measure.kpi || '-'}</td>
                  <td>
                    ${measure.priority || '-'}<br/>
                    ${measure.estimatedDays ? `${measure.estimatedDays}${i18n.t('pdf_report.days_unit')}` : '-'}
                  </td>
                </tr>
              `).join('') : ''}
            </tbody>
          </table>
        </div>
      `).join('')}
    </div>
  ` : '';

  const footerHTML = options.includeMetadata ? `
    <div class="footer">
      <div>${i18n.t('pdf_report.generated_at')}: ${timestamp}</div>
      <div>${i18n.t('pdf_report.iso_compliance')}</div>
    </div>
  ` : '';

  return `
    <!DOCTYPE html>
    <html lang="${i18n.language}">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${i18n.t('pdf_report.title')}</title>
      ${styles}
    </head>
    <body>
      <div class="print-container">
        ${headerHTML}
        ${problemHTML}
        ${diagramHTML}
        ${rootCausesHTML}
        ${countermeasuresHTML}
        ${footerHTML}
      </div>
    </body>
    </html>
  `;
}

/**
 * HTMLコンテンツを新しいウィンドウで表示して印刷ダイアログを開く
 */
function openPrintWindow(htmlContent: string, filename: string): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    throw new Error(i18n.t('error.print_window_blocked'));
  }

  printWindow.document.write(htmlContent);
  printWindow.document.close();
  printWindow.document.title = filename;

  // 印刷後にウィンドウを閉じる
  printWindow.addEventListener('afterprint', () => {
    printWindow.close();
  });
}

/**
 * 分析結果をPDFとしてエクスポート（統合版：樹形図+対策）
 */
export async function exportToMermaidPDF(
  session: AnalysisSession,
  countermeasures?: any[],
  options: Partial<MermaidPDFOptions> = {}
): Promise<void> {
  const finalOptions = { ...DEFAULT_OPTIONS, ...options };
  
  try {
    console.log('🎨 PDF生成を開始');
    
    // HTMLコンテンツを生成（対策も含める）
    const htmlContent = createIntegratedHTML(session, finalOptions, countermeasures);
    
    // ファイル名生成
    const industryLabel = getIndustryLabel(session.industry);
    const timestamp = new Date().toISOString().slice(0, 10);
    const reportTitle = i18n.t('pdf_report.title').replace(/\s+/g, ''); // スペースを除去
    const filename = `${reportTitle}_${industryLabel}_${timestamp}.pdf`;
    
    // 新しいウィンドウでPDFを表示
    openPrintWindow(htmlContent, filename);
    console.log('✅ PDFを新しいウィンドウで表示しました');
    
  } catch (error) {
    console.error('❌ PDF出力エラー:', error);
    throw new Error(i18n.t('error.analysis_error') + ': ' + (error as Error).message);
  }
}

/**
 * プレビューHTML生成（開発用）
 */
export function generatePreview(session: AnalysisSession): string {
  return createIntegratedHTML(session, DEFAULT_OPTIONS);
}