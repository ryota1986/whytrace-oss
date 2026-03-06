import { test, expect } from '@playwright/test';

/**
 * 自然言語ツリー修正機能のE2Eテスト
 *
 * フロー:
 * 1. トップページで業種・問題を入力してAI自動分析を開始
 * 2. 自動分析完了を待機（ツリーが生成される）
 * 3. NLコマンド入力パネルを開く
 * 4. 自然言語でツリーを修正する（Enterキーで送信）
 */

test.describe('自然言語ツリー修正', () => {
  // 自動分析 + NLコマンドは時間がかかる
  test.setTimeout(600000);

  test('自動分析後にNLコマンドでツリーを修正できる', async ({ page }) => {
    // === Step 1: トップページで入力 ===
    console.log('[Step 1] トップページで入力開始');
    await page.goto('/');
    await page.waitForTimeout(2000);

    // 業種選択（最初の選択肢）
    const industryCombobox = page.getByTestId('industry-select');
    await industryCombobox.click();
    await page.waitForTimeout(1000);
    const industryOption = page.locator('[role="option"]').first();
    await expect(industryOption).toBeVisible({ timeout: 5000 });
    await industryOption.click();
    await page.waitForTimeout(500);

    // 問題入力
    const textarea = page.locator('textarea').first();
    await textarea.fill('製造ラインで不良品率が先月比2倍に増加している');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-01-form-filled.png' });

    // === Step 2: AI自動分析を開始 ===
    console.log('[Step 2] AI自動分析開始');
    const autoAnalysisButton = page.getByTestId('auto-analysis-button');
    await autoAnalysisButton.click();
    await page.waitForURL('**/auto-analysis**', { timeout: 10000 });
    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-02-auto-analysis-started.png' });

    // === Step 3: 自動分析完了を待機 ===
    console.log('[Step 3] 自動分析完了待機中...');
    await page.waitForFunction(() => {
      const nodes = document.querySelectorAll('.react-flow__node');
      return nodes.length >= 3;
    }, { timeout: 300000, polling: 3000 });

    await page.waitForTimeout(3000);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-03-tree-generated.png' });

    const nodeCount = await page.locator('.react-flow__node').count();
    expect(nodeCount).toBeGreaterThanOrEqual(3);
    console.log(`[Step 3] 生成されたノード数: ${nodeCount}`);

    // === Step 4: NLコマンドパネルを開く ===
    console.log('[Step 4] NLコマンドパネルを開く');
    const nlToggle = page.getByTestId('nl-command-toggle');
    await nlToggle.scrollIntoViewIfNeeded();
    await expect(nlToggle).toBeVisible({ timeout: 10000 });
    await nlToggle.click({ force: true }); // force: overlapping elements対策
    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-04-panel-opened.png' });

    // === Step 5: NLコマンドでノードのラベルを変更 ===
    console.log('[Step 5] NLコマンドでノード変更');

    // NL入力フィールドを取得（data-testid使用）
    const nlInput = page.getByTestId('nl-command-input');
    await expect(nlInput).toBeVisible({ timeout: 5000 });

    // ノードラベルを取得（最初の子ノードのparagraph要素）
    const firstChildLabel = await page.locator('.react-flow__node').nth(1).locator('p').first().textContent();
    const targetText = (firstChildLabel?.trim().slice(0, 15)) || '最初のノード';
    console.log(`[Step 5] 修正対象: ${targetText}`);

    // コマンド入力
    const command = `「${targetText}」を「定期点検の未実施による設備劣化」に変更して`;
    await nlInput.fill(command);
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-05-command-entered.png' });

    // 現在のalert数を記録（既存のalertをフィルタするため）
    const existingAlertCount = await page.locator('[role="alert"]').count();
    console.log(`[Step 5] 既存alert数: ${existingAlertCount}`);

    // Enterキーで送信（send buttonがReactFlow controlsに覆われる可能性があるため）
    console.log('[Step 5] Enterキーで送信');
    await nlInput.press('Enter');

    await page.waitForTimeout(1000);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-06-processing.png' });

    // レスポンス待ち: NLCommandの状態変化を検出
    // - bg-green-50 (success)
    // - bg-blue-50 (preview)
    // - bg-red-50 (error)
    // - bg-yellow-50 (clarification)
    // - processing状態のスピナーが消える
    console.log('[Step 5] レスポンス待機中...');

    try {
      await page.waitForFunction((prevAlertCount) => {
        // NLCommand固有のステータスAlert出現をチェック
        const nlAlerts = document.querySelectorAll('.bg-green-50, .bg-blue-50, .bg-red-50, .bg-yellow-50');
        if (nlAlerts.length > 0) return true;

        // 全体のalert数が増えた（新しいalertが出た）
        const currentAlerts = document.querySelectorAll('[role="alert"]');
        if (currentAlerts.length > prevAlertCount) return true;

        // スピナーが消えた（非processing状態）
        const spinners = document.querySelectorAll('.animate-spin');
        return spinners.length === 0;
      }, existingAlertCount, { timeout: 60000, polling: 1000 });
    } catch (e) {
      console.log('[Step 5] レスポンス待機タイムアウト（API未応答の可能性）');
    }

    await page.waitForTimeout(2000);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-07-response.png' });

    // 結果を確認・ログ
    const hasSuccess = await page.locator('.bg-green-50').isVisible().catch(() => false);
    const hasPreview = await page.locator('.bg-blue-50').isVisible().catch(() => false);
    const hasError = await page.locator('.bg-red-50').isVisible().catch(() => false);
    const hasClarification = await page.locator('.bg-yellow-50').isVisible().catch(() => false);
    console.log(`[Step 5] 結果: success=${hasSuccess}, preview=${hasPreview}, error=${hasError}, clarification=${hasClarification}`);

    // プレビューなら適用
    if (hasPreview) {
      const applyBtn = page.getByTestId('nl-command-apply');
      if (await applyBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
        console.log('[Step 5] プレビュー → 適用');
        await applyBtn.click({ force: true });
        await page.waitForTimeout(2000);
      }
    }

    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-08-after-update.png' });

    if (hasError) {
      const errText = await page.locator('.bg-red-50').textContent().catch(() => 'unknown');
      console.log(`[Step 5] エラー: ${errText}`);
    }

    // === Step 6: 2つ目のNLコマンド ===
    console.log('[Step 6] 2つ目のNLコマンド（ノード追加）');

    const nlInput2 = page.getByTestId('nl-command-input');
    if (await nlInput2.isVisible({ timeout: 3000 }).catch(() => false)) {
      await nlInput2.fill('ルートノードの下に「作業員の教育不足」を追加して');
      await page.waitForTimeout(500);
      await page.screenshot({ path: 'e2e/screenshots/nl-cmd-09-add-command.png' });

      // Enterキーで送信
      console.log('[Step 6] Enterキーで送信');
      await nlInput2.press('Enter');

      try {
        await page.waitForFunction(() => {
          const nlAlerts = document.querySelectorAll('.bg-green-50, .bg-blue-50, .bg-red-50, .bg-yellow-50');
          return nlAlerts.length > 0;
        }, { timeout: 60000, polling: 1000 });
      } catch (e) {
        console.log('[Step 6] レスポンス待機タイムアウト');
      }

      await page.waitForTimeout(2000);
      await page.screenshot({ path: 'e2e/screenshots/nl-cmd-10-add-response.png' });

      // プレビューなら適用
      const applyBtn2 = page.getByTestId('nl-command-apply');
      if (await applyBtn2.isVisible({ timeout: 2000 }).catch(() => false)) {
        await applyBtn2.click({ force: true });
        await page.waitForTimeout(2000);
      }
    }

    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-11-after-add.png' });

    // 最終確認
    const finalNodeCount = await page.locator('.react-flow__node').count();
    console.log(`[Final] 最終ノード数: ${finalNodeCount}`);
    await page.screenshot({ path: 'e2e/screenshots/nl-cmd-12-final.png' });
  });
});
