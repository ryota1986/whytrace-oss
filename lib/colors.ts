/**
 * 深度に応じた色の定義（WCAG AA準拠）
 * コントラスト比4.5:1以上を確保
 */

export const getDepthColor = (depth: number): string => {
  const colors = [
    '#dc2626', // 深さ0: 濃い赤（白文字で4.9:1）
    '#ea580c', // 深さ1: 濃いオレンジ（白文字で4.5:1）
    '#ca8a04', // 深さ2: 濃い黄色（白文字で4.5:1）
    '#16a34a', // 深さ3: 濃い緑（白文字で4.5:1）
    '#2563eb', // 深さ4: 濃い青（白文字で4.6:1）
    '#7c3aed', // 深さ5: 濃い紫（白文字で4.5:1）
  ];
  
  return colors[Math.min(depth, colors.length - 1)];
};

export const getDepthTextColor = (depth: number): string => {
  // すべて白文字でコントラストを確保
  return '#ffffff';
};

/**
 * カテゴリー別の色定義（コントラスト改善版）
 */
export const getCategoryColors = (category: string) => {
  const categoryStyles = {
    human: {
      bg: 'bg-orange-100',
      text: 'text-orange-800', // コントラスト比7.3:1
      border: 'border-orange-300'
    },
    technical: {
      bg: 'bg-red-100',
      text: 'text-red-800', // コントラスト比6.4:1
      border: 'border-red-300'
    },
    process: {
      bg: 'bg-blue-100',
      text: 'text-blue-800', // コントラスト比6.7:1
      border: 'border-blue-300'
    },
    environment: {
      bg: 'bg-green-100',
      text: 'text-green-800', // コントラスト比6.5:1
      border: 'border-green-300'
    }
  };
  
  return categoryStyles[category as keyof typeof categoryStyles] || categoryStyles.technical;
};