/**
 * チュートリアルガイドコンポーネント v2
 * 自動分析ベースの3ステップオンボーディング
 * モダンなフルスクリーンモーダルデザイン
 */

'use client';

import React, { useState } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HelpCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Sparkles,
  Zap,
  Target,
  FileCheck,
  Rocket,
  Brain,
  ChevronRight,
  X
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface TutorialGuideProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStartWithSample?: (industry: string, problem: string) => void;
}

export function TutorialGuide({ open, onOpenChange, onStartWithSample }: TutorialGuideProps) {
  const { t } = useTranslation();
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      id: 'welcome',
      icon: <Sparkles className="h-12 w-12" />,
      bgColor: 'from-blue-600 to-indigo-700',
      accentColor: 'blue',
    },
    {
      id: 'experience',
      icon: <Brain className="h-12 w-12" />,
      bgColor: 'from-purple-600 to-pink-600',
      accentColor: 'purple',
    },
    {
      id: 'ready',
      icon: <Rocket className="h-12 w-12" />,
      bgColor: 'from-green-600 to-emerald-600',
      accentColor: 'green',
    },
  ];

  const currentStepData = steps[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === steps.length - 1;

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFinish = () => {
    onOpenChange(false);
    setCurrentStep(0);
  };

  const handleStartWithSample = () => {
    const sampleProblem = t('tutorial.sample_problems.manufacturing');
    onStartWithSample?.('manufacturing', sampleProblem);
    onOpenChange(false);
    setCurrentStep(0);
  };

  const handleSkip = () => {
    onOpenChange(false);
    setCurrentStep(0);
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative w-full max-w-2xl mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Close button */}
            <button
              onClick={handleSkip}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Header with gradient */}
            <div className={`bg-gradient-to-br ${currentStepData.bgColor} px-8 pt-12 pb-16 text-white`}>
              {/* Progress dots */}
              <div className="flex items-center justify-center gap-2 mb-8">
                {steps.map((_, index) => (
                  <motion.div
                    key={index}
                    animate={{
                      scale: index === currentStep ? 1.2 : 1,
                      opacity: index <= currentStep ? 1 : 0.4,
                    }}
                    className={`h-2 w-8 rounded-full transition-colors ${
                      index <= currentStep ? 'bg-white' : 'bg-white/40'
                    }`}
                  />
                ))}
              </div>

              {/* Icon */}
              <motion.div
                key={currentStep}
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', duration: 0.6 }}
                className="flex justify-center mb-6"
              >
                <div className="p-4 bg-white/20 rounded-2xl backdrop-blur-sm">
                  {currentStepData.icon}
                </div>
              </motion.div>

              {/* Title */}
              <motion.h2
                key={`title-${currentStep}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-2xl md:text-3xl font-bold text-center mb-3"
              >
                {t(`tutorial.onboarding.step${currentStep + 1}.title`)}
              </motion.h2>

              {/* Badge */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="flex justify-center"
              >
                <Badge variant="secondary" className="bg-white/20 text-white border-0">
                  {t(`tutorial.onboarding.step${currentStep + 1}.badge`)}
                </Badge>
              </motion.div>
            </div>

            {/* Content */}
            <div className="px-8 py-8 -mt-8 bg-white rounded-t-3xl relative">
              <motion.div
                key={`content-${currentStep}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-6"
              >
                {/* Description */}
                <p className="text-gray-600 text-center text-lg leading-relaxed">
                  {t(`tutorial.onboarding.step${currentStep + 1}.description`)}
                </p>

                {/* Features list for step 1 */}
                {currentStep === 0 && (
                  <div className="space-y-3 mt-6">
                    {[1, 2, 3].map((i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl"
                      >
                        <div className="p-2 bg-blue-100 rounded-lg">
                          {i === 1 && <Zap className="h-5 w-5 text-blue-600" />}
                          {i === 2 && <Target className="h-5 w-5 text-blue-600" />}
                          {i === 3 && <FileCheck className="h-5 w-5 text-blue-600" />}
                        </div>
                        <span className="text-gray-700 font-medium">
                          {t(`tutorial.onboarding.step1.feature${i}`)}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}

                {/* Sample problem for step 2 */}
                {currentStep === 1 && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.3 }}
                    className="bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-5"
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <div className="p-2 bg-purple-100 rounded-lg flex-shrink-0">
                        <Brain className="h-5 w-5 text-purple-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-purple-800 mb-1">
                          {t('tutorial.onboarding.step2.sample_title')}
                        </h4>
                        <p className="text-sm text-purple-700">
                          {t('tutorial.sample_problems.manufacturing')}
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={handleStartWithSample}
                      className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                    >
                      <Sparkles className="h-4 w-4 mr-2" />
                      {t('tutorial.onboarding.step2.try_button')}
                    </Button>
                  </motion.div>
                )}

                {/* Success features for step 3 */}
                {currentStep === 2 && (
                  <div className="space-y-3 mt-6">
                    {[1, 2, 3].map((i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3 + i * 0.1 }}
                        className="flex items-center gap-3 p-3 bg-green-50 rounded-xl"
                      >
                        <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                        <span className="text-gray-700">
                          {t(`tutorial.onboarding.step3.feature${i}`)}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>

              {/* Navigation */}
              <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-100">
                <Button
                  variant="ghost"
                  onClick={handlePrevious}
                  disabled={isFirstStep}
                  className="text-gray-500"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  {t('tutorial.previous_step')}
                </Button>

                {isLastStep ? (
                  <Button
                    onClick={handleFinish}
                    className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white px-6"
                  >
                    {t('tutorial.onboarding.start_button')}
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleNext}
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6"
                  >
                    {t('tutorial.next_step')}
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                )}
              </div>

              {/* Skip link */}
              <div className="text-center mt-4">
                <button
                  onClick={handleSkip}
                  className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {t('tutorial.skip_tutorial')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * ヘルプボタンコンポーネント
 * いつでもチュートリアルを開き直せるボタン
 */
interface HelpButtonProps {
  onOpenTutorial: () => void;
  className?: string;
}

export function HelpButton({ onOpenTutorial, className }: HelpButtonProps) {
  const { t } = useTranslation();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={onOpenTutorial}
      className={`flex items-center gap-2 ${className}`}
      title={t('tutorial.help_button')}
    >
      <HelpCircle className="h-4 w-4" />
      {t('tutorial.help_button')}
    </Button>
  );
}
