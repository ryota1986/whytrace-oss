/**
 * 本番用ロガーシステム
 * 開発環境ではconsole、本番環境では適切なレベルのみ出力
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogData {
  level: LogLevel;
  message: string;
  context?: string;
  data?: any;
  timestamp: string;
  environment: string;
}

class Logger {
  private isDevelopment = process.env.NODE_ENV === 'development';
  private isProduction = process.env.NODE_ENV === 'production';

  private formatMessage(level: LogLevel, message: string, context?: string, data?: any): LogData {
    return {
      level,
      message,
      context,
      data,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'unknown'
    };
  }

  private shouldLog(level: LogLevel): boolean {
    if (this.isDevelopment) {
      return true; // 開発環境では全てのログを出力
    }
    
    if (this.isProduction) {
      // 本番環境ではwarn以上のみ出力
      return ['warn', 'error'].includes(level);
    }
    
    return true;
  }

  private output(logData: LogData) {
    if (!this.shouldLog(logData.level)) {
      return;
    }

    if (this.isDevelopment) {
      // 開発環境：console出力
      const { level, message, context, data } = logData;
      const contextStr = context ? `[${context}]` : '';
      
      switch (level) {
        case 'debug':
          console.debug(`🔍 ${contextStr} ${message}`, data || '');
          break;
        case 'info':
          console.log(`ℹ️ ${contextStr} ${message}`, data || '');
          break;
        case 'warn':
          console.warn(`⚠️ ${contextStr} ${message}`, data || '');
          break;
        case 'error':
          console.error(`❌ ${contextStr} ${message}`, data || '');
          break;
      }
    } else if (this.isProduction) {
      // 本番環境：JSONフォーマットで出力（Vercelログとして記録）
      console.log(JSON.stringify(logData));
    }
  }

  debug(message: string, context?: string, data?: any) {
    this.output(this.formatMessage('debug', message, context, data));
  }

  info(message: string, context?: string, data?: any) {
    this.output(this.formatMessage('info', message, context, data));
  }

  warn(message: string, context?: string, data?: any) {
    this.output(this.formatMessage('warn', message, context, data));
  }

  error(message: string, context?: string, data?: any) {
    this.output(this.formatMessage('error', message, context, data));
  }

  // API関連のログ
  apiRequest(method: string, path: string, data?: any) {
    this.info(`API ${method} ${path}`, 'API', data);
  }

  apiError(method: string, path: string, error: any) {
    this.error(`API ${method} ${path} failed`, 'API', {
      error: error.message || error,
      stack: error.stack
    });
  }

  // 自動分析関連のログ
  autoAnalysis(message: string, data?: any) {
    this.info(message, 'AutoAnalysis', data);
  }

  autoAnalysisError(message: string, error: any) {
    this.error(message, 'AutoAnalysis', {
      error: error.message || error,
      stack: error.stack
    });
  }

  // 認証関連のログ
  auth(message: string, data?: any) {
    this.info(message, 'Auth', data);
  }

  authError(message: string, error: any) {
    this.error(message, 'Auth', {
      error: error.message || error
    });
  }
}

// シングルトンインスタンス
export const logger = new Logger();

// デバッグ用の便利関数（開発環境でのみ動作）
export const debugLog = (message: string, data?: any) => {
  logger.debug(message, 'Debug', data);
};

export default logger;