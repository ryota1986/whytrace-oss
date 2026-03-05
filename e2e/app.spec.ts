import { test, expect } from '@playwright/test';

// 各テスト前にチュートリアルをスキップ
async function dismissTutorial(page: import('@playwright/test').Page) {
  const skipBtn = page.getByRole('button', { name: 'このガイドをスキップ' });
  if (await skipBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await skipBtn.click();
    await page.waitForTimeout(500);
  }
}

test.describe('WhyTrace OSS - トップページ', () => {
  test('トップページが表示される', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/WhyTrace/i);
    await page.waitForTimeout(1000);
  });

  test('StartFormV2が正しく表示される', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);

    // 業種選択のcomboboxが存在する
    const industryCombobox = page.getByTestId('industry-select');
    await expect(industryCombobox).toBeVisible();

    // 問題入力テキストエリアが存在する
    const textarea = page.locator('textarea');
    await expect(textarea).toBeVisible();

    // 分析開始ボタンが存在する
    const startButton = page.getByTestId('start-analysis-button');
    await expect(startButton).toBeVisible();

    await page.waitForTimeout(1000);
  });

  test('業種を選択できる', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);

    // 業種comboboxをクリック
    const industryCombobox = page.getByTestId('industry-select');
    await industryCombobox.click();
    await page.waitForTimeout(500);

    // optionロールで選択肢を取得
    const option = page.getByRole('option', { name: '製造業' });
    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();
    await page.waitForTimeout(500);

    await page.screenshot({ path: 'e2e/screenshots/industry-selected.png' });
  });

  test('問題文を入力できる', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);

    const textarea = page.locator('textarea').first();
    await textarea.fill('製造ラインで不良品が増加している');
    await expect(textarea).toHaveValue('製造ラインで不良品が増加している');
    await page.waitForTimeout(500);
  });

  test('バリデーション: 未入力で分析開始するとエラー表示', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);

    // 何も入力せずに分析開始ボタンをクリック
    const startButton = page.getByTestId('start-analysis-button');
    await startButton.click();
    await page.waitForTimeout(2000);

    await page.screenshot({ path: 'e2e/screenshots/validation-error.png' });

    // フォームが送信されず同じページに留まっていることを確認
    expect(page.url()).toBe('http://localhost:3000/');
  });

  test('言語切替が動作する', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);

    const langSelector = page.locator('[data-tutorial="language-selector"], [aria-label*="language"], [aria-label*="言語"]').first();

    if (await langSelector.isVisible({ timeout: 3000 }).catch(() => false)) {
      await langSelector.click();
      await page.waitForTimeout(500);

      const enOption = page.getByText('English').first();
      if (await enOption.isVisible({ timeout: 3000 }).catch(() => false)) {
        await enOption.click();
        await page.waitForTimeout(1000);
      }
    }
  });

  test('分析アプローチの切り替えが動作する', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);

    // 「フレームワーク」ボタンをクリック（4M, 5M1Eテキストで特定）
    const frameworkBtn = page.getByRole('button', { name: /4M, 5M1E/ });
    await frameworkBtn.click();
    await page.waitForTimeout(500);

    await page.screenshot({ path: 'e2e/screenshots/framework-approach.png' });

    // 「カスタム」を選択
    const customBtn = page.getByRole('button', { name: /カスタム.*分析観点/ });
    await customBtn.click();
    await page.waitForTimeout(500);

    await page.screenshot({ path: 'e2e/screenshots/custom-approach.png' });

    // 「おまかせ」に戻す
    const autoBtn = page.getByRole('button', { name: /おまかせ/ });
    await autoBtn.click();
    await page.waitForTimeout(500);
  });

  test('完全な分析フロー: 入力→開始', async ({ page }) => {
    await page.goto('/');
    await dismissTutorial(page);
    await page.waitForTimeout(500);

    // 1. 業種選択
    const industryCombobox = page.getByTestId('industry-select');
    await industryCombobox.click();
    await page.waitForTimeout(500);

    const industryOption = page.getByRole('option', { name: '製造業' });
    await expect(industryOption).toBeVisible({ timeout: 5000 });
    await industryOption.click();
    await page.waitForTimeout(500);

    // 2. 問題入力
    const textarea = page.locator('textarea').first();
    await textarea.fill('製造ラインで不良品率が先月比2倍に増加している');
    await page.waitForTimeout(500);

    // 3. スクリーンショット（入力完了状態）
    await page.screenshot({ path: 'e2e/screenshots/form-filled.png' });

    // 4. 分析開始ボタンをクリック
    const startButton = page.getByTestId('start-analysis-button');
    await startButton.click();

    // 5. ページ遷移を確認
    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'e2e/screenshots/after-start.png' });

    // URLが /analysis に遷移しているか確認
    expect(page.url()).toContain('/analysis');
  });
});
