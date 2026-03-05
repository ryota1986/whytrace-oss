/**
 * 入力バリデーション機能
 * XSS対策、文字数制限、形式チェックなど
 */

import DOMPurify from 'isomorphic-dompurify';

export interface ValidationResult {
  isValid: boolean;
  cleanedValue: string;
  errors: string[];
  warnings: string[];
}

export interface ValidationOptions {
  minLength?: number;
  maxLength?: number;
  allowHTML?: boolean;
  required?: boolean;
  customRules?: ((value: string) => string | null)[];
}

/**
 * 問題文の入力バリデーション
 */
export const validateProblemInput = (input: string): ValidationResult => {
  const result: ValidationResult = {
    isValid: true,
    cleanedValue: '',
    errors: [],
    warnings: []
  };

  // 基本チェック
  if (!input || input.trim().length === 0) {
    result.isValid = false;
    result.errors.push('問題を入力してください');
    return result;
  }

  const trimmedInput = input.trim();

  // 文字数チェック
  if (trimmedInput.length < 10) {
    result.isValid = false;
    result.errors.push('問題は10文字以上で入力してください');
  }

  if (trimmedInput.length > 500) {
    result.isValid = false;
    result.errors.push('問題は500文字以内で入力してください');
  }

  // XSS対策（HTMLタグの除去）
  const sanitized = DOMPurify.sanitize(trimmedInput, { 
    ALLOWED_TAGS: [], 
    ALLOWED_ATTR: [] 
  });

  if (sanitized !== trimmedInput) {
    result.warnings.push('HTMLタグが除去されました');
  }

  // 危険な文字列パターンのチェック
  const dangerousPatterns = [
    /<script[\s\S]*?>[\s\S]*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /data:text\/html/gi
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(trimmedInput)) {
      result.isValid = false;
      result.errors.push('セキュリティ上の理由で使用できない文字が含まれています');
      break;
    }
  }

  // 不適切な文字列のチェック
  const inappropriatePatterns = [
    /^\s*test\s*$/i,
    /^\s*テスト\s*$/i,
    /^\s*aaa+\s*$/i,
    /^(.)\1{9,}$/  // 同じ文字が10回以上
  ];

  for (const pattern of inappropriatePatterns) {
    if (pattern.test(trimmedInput)) {
      result.warnings.push('より具体的な問題を入力することをお勧めします');
      break;
    }
  }

  result.cleanedValue = sanitized;
  return result;
};

/**
 * ノードラベルの入力バリデーション
 */
export const validateNodeLabel = (input: string): ValidationResult => {
  const result: ValidationResult = {
    isValid: true,
    cleanedValue: '',
    errors: [],
    warnings: []
  };

  // 基本チェック
  if (!input || input.trim().length === 0) {
    result.isValid = false;
    result.errors.push('内容を入力してください');
    return result;
  }

  const trimmedInput = input.trim();

  // 文字数チェック
  if (trimmedInput.length < 2) {
    result.isValid = false;
    result.errors.push('2文字以上で入力してください');
  }

  if (trimmedInput.length > 200) {
    result.isValid = false;
    result.errors.push('200文字以内で入力してください');
  }

  // XSS対策
  const sanitized = DOMPurify.sanitize(trimmedInput, { 
    ALLOWED_TAGS: [], 
    ALLOWED_ATTR: [] 
  });

  if (sanitized !== trimmedInput) {
    result.warnings.push('HTMLタグが除去されました');
  }

  // 改行が多すぎる場合の警告
  const lineCount = sanitized.split('\n').length;
  if (lineCount > 3) {
    result.warnings.push('改行が多すぎます。簡潔に記述することをお勧めします');
  }

  result.cleanedValue = sanitized;
  return result;
};

/**
 * ユーザー候補追加の入力バリデーション
 */
export const validateUserCandidateInput = (input: string): ValidationResult => {
  const result: ValidationResult = {
    isValid: true,
    cleanedValue: '',
    errors: [],
    warnings: []
  };

  // 基本チェック
  if (!input || input.trim().length === 0) {
    result.isValid = false;
    result.errors.push('原因を入力してください');
    return result;
  }

  const trimmedInput = input.trim();

  // 文字数チェック
  if (trimmedInput.length < 3) {
    result.isValid = false;
    result.errors.push('3文字以上で入力してください');
  }

  if (trimmedInput.length > 150) {
    result.isValid = false;
    result.errors.push('150文字以内で入力してください');
  }

  // XSS対策
  const sanitized = DOMPurify.sanitize(trimmedInput, { 
    ALLOWED_TAGS: [], 
    ALLOWED_ATTR: [] 
  });

  // 原因として適切でない表現のチェック
  const inappropriatePatterns = [
    /^なぜ/i,
    /\?$/,
    /？$/,
    /どうして/i,
    /理由は/i
  ];

  for (const pattern of inappropriatePatterns) {
    if (pattern.test(sanitized)) {
      result.warnings.push('「なぜ」への答えとして、原因や状況を記述してください');
      break;
    }
  }

  result.cleanedValue = sanitized;
  return result;
};

/**
 * 汎用バリデーション関数
 */
export const validateInput = (
  input: string, 
  options: ValidationOptions = {}
): ValidationResult => {
  const {
    minLength = 1,
    maxLength = 1000,
    allowHTML = false,
    required = true,
    customRules = []
  } = options;

  const result: ValidationResult = {
    isValid: true,
    cleanedValue: '',
    errors: [],
    warnings: []
  };

  // 必須チェック
  if (required && (!input || input.trim().length === 0)) {
    result.isValid = false;
    result.errors.push('入力が必要です');
    return result;
  }

  if (!input) {
    result.cleanedValue = '';
    return result;
  }

  const trimmedInput = input.trim();

  // 文字数チェック
  if (trimmedInput.length < minLength) {
    result.isValid = false;
    result.errors.push(`${minLength}文字以上で入力してください`);
  }

  if (trimmedInput.length > maxLength) {
    result.isValid = false;
    result.errors.push(`${maxLength}文字以内で入力してください`);
  }

  // HTMLチェック
  let cleanedValue = trimmedInput;
  if (!allowHTML) {
    cleanedValue = DOMPurify.sanitize(trimmedInput, { 
      ALLOWED_TAGS: [], 
      ALLOWED_ATTR: [] 
    });
    
    if (cleanedValue !== trimmedInput) {
      result.warnings.push('HTMLタグが除去されました');
    }
  }

  // カスタムルールの適用
  for (const rule of customRules) {
    const error = rule(cleanedValue);
    if (error) {
      result.isValid = false;
      result.errors.push(error);
    }
  }

  result.cleanedValue = cleanedValue;
  return result;
};

/**
 * バリデーション結果の表示用メッセージ作成
 */
export const formatValidationMessage = (result: ValidationResult): {
  hasMessages: boolean;
  errorMessage?: string;
  warningMessage?: string;
} => {
  const hasMessages = result.errors.length > 0 || result.warnings.length > 0;
  
  return {
    hasMessages,
    errorMessage: result.errors.length > 0 ? result.errors.join('、') : undefined,
    warningMessage: result.warnings.length > 0 ? result.warnings.join('、') : undefined
  };
};