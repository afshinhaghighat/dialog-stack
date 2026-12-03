import { expect, test, type Page } from '@playwright/test';

const focused = (page: Page) => page.locator(':focus');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test.describe('drawer → confirmation', () => {
  test('Escape closes only the top layer and focus returns to its opener inside the drawer', async ({ page }) => {
    await page.getByTestId('open-drawer').click();
    await expect(page.getByTestId('drawer')).toBeVisible();

    await page.getByTestId('delete-project').click();
    await expect(page.getByTestId('confirm')).toBeVisible();
    await expect(page.getByTestId('confirm-cancel')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    await expect(page.getByTestId('drawer')).toBeVisible();
    await expect(page.getByTestId('delete-project')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('drawer')).toHaveCount(0);
    await expect(page.getByTestId('open-drawer')).toBeFocused();
  });

  test('works with the keyboard only', async ({ page }) => {
    await page.getByTestId('open-drawer').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('drawer')).toBeVisible();
    await page.getByTestId('delete-project').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('confirm-cancel')).toBeFocused();
    await page.keyboard.press('Enter'); // Cancel
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    await expect(page.getByTestId('delete-project')).toBeFocused();
  });

  test('the page underneath is inert while layers are open', async ({ page }) => {
    await page.getByTestId('open-drawer').click();
    await page.getByTestId('delete-project').click();
    // A click on the backdrop of the confirm closes it, but must not reach the drawer.
    await page.mouse.click(5, 5);
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    await expect(page.getByTestId('drawer')).toBeVisible();
    await expect(page.getByTestId('delete-project')).toBeFocused();
  });

  test('closing both layers at once returns focus to the page opener', async ({ page }) => {
    await page.getByTestId('open-drawer').click();
    await page.getByTestId('delete-project').click();
    await page.getByTestId('confirm-delete').click();
    await expect(page.getByTestId('drawer')).toHaveCount(0);
    await expect(page.getByTestId('open-drawer')).toBeFocused();
    await expect(page.getByRole('status')).toContainText('Deleted');
  });
});

test.describe('opener disappears', () => {
  test('focus goes to the designated fallback (list heading)', async ({ page }) => {
    await page.getByTestId('remove-Grace').click();
    await expect(page.getByTestId('remove-confirm')).toBeVisible();
    await page.getByTestId('remove-confirm-yes').click();
    await expect(page.getByTestId('remove-confirm')).toHaveCount(0);
    await expect(page.getByTestId('remove-Grace')).toHaveCount(0);
    await expect(page.getByTestId('members-heading')).toBeFocused();
    await expect(page.getByTestId('last-restore')).toHaveAttribute('data-source', 'layer-fallback');
  });

  test('keeping the item returns focus to the still-present opener', async ({ page }) => {
    await page.getByTestId('remove-Alan').click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('remove-Alan')).toBeFocused();
  });

  test('inside a drawer with no fallback, focus goes to the parent layer', async ({ page }) => {
    await page.getByTestId('open-tags').click();
    await page.getByTestId('tag-remove-frontend').click();
    await page.getByTestId('tag-confirm-yes').click();
    await expect(page.getByTestId('tag-confirm')).toHaveCount(0);
    await expect(page.getByTestId('tags-drawer')).toBeVisible();
    await expect(page.getByTestId('tags-close')).toBeFocused();
    await expect(page.getByTestId('last-restore')).toHaveAttribute('data-source', 'parent-layer');
  });
});

test.describe('dismissal policies', () => {
  test('backdrop click closes and reports the reason', async ({ page }) => {
    await page.getByTestId('open-notes').click();
    await page.mouse.click(page.viewportSize()!.width - 10, 300);
    await expect(page.getByTestId('notes-drawer')).toHaveCount(0);
    await expect(page.getByTestId('last-reason')).toContainText('backdrop');
    await expect(page.getByTestId('open-notes')).toBeFocused();
  });

  test('Escape disabled: the drawer stays open and nothing underneath reacts', async ({ page }) => {
    await page.getByText('Close on Escape').click();
    await expect(page.getByTestId('toggle-escape')).not.toBeChecked();
    await page.getByTestId('open-notes').click();
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('notes-drawer')).toBeVisible();
  });

  test('unsaved changes block Escape and backdrop until discarded', async ({ page }) => {
    await page.getByTestId('open-notes').click();
    await page.getByTestId('notes-draft').fill('half-written idea');
    await page.keyboard.press('Escape');
    await page.mouse.click(page.viewportSize()!.width - 10, 300);
    await expect(page.getByTestId('notes-drawer')).toBeVisible();
    await page.getByTestId('notes-draft').fill('');
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('notes-drawer')).toHaveCount(0);
    await expect(page.getByTestId('last-reason')).toContainText('escape');
  });

  test('a text selection dragged onto the backdrop does not close the dialog', async ({ page }) => {
    await page.getByTestId('open-notes').click();
    const box = (await page.getByTestId('notes-draft').boundingBox())!;
    await page.mouse.move(box.x + 10, box.y + 10);
    await page.mouse.down();
    await page.mouse.move(page.viewportSize()!.width - 10, 300);
    await page.mouse.up();
    await expect(page.getByTestId('notes-drawer')).toBeVisible();
  });
});

test.describe('deep stack', () => {
  test('three levels unwind one Escape at a time, restoring focus each step', async ({ page }) => {
    await page.getByTestId('open-level-1').click();
    await page.getByTestId('open-level-2').click();
    await page.getByTestId('open-level-3').click();
    await expect(page.getByTestId('inspector')).toContainText('3 open');

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('level-3')).toHaveCount(0);
    await expect(page.getByTestId('open-level-3')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('open-level-2')).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByTestId('open-level-1')).toBeFocused();
    await expect(page.getByTestId('inspector')).toContainText('0 open');
  });

  test('scroll is locked while layers are open', async ({ page }) => {
    await page.getByTestId('open-level-1').click();
    await expect(page.locator('html')).toHaveCSS('overflow', 'hidden');
    await page.keyboard.press('Escape');
    await expect(page.locator('html')).not.toHaveCSS('overflow', 'hidden');
  });
});

test('nothing is focused on <body> after any close', async ({ page }) => {
  await page.getByTestId('open-drawer').click();
  await page.keyboard.press('Escape');
  await expect(focused(page)).toHaveCount(1);
});

test.describe('custom targets and placements', () => {
  test('initialFocus and returnFocus override the defaults', async ({ page }) => {
    await page.getByTestId('open-invite').click();
    await expect(page.getByTestId('invite-email')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('invite')).toHaveCount(0);
    await expect(page.getByTestId('search')).toBeFocused();
    await expect(page.getByTestId('last-restore')).toHaveAttribute('data-source', 'return-focus');
  });

  for (const side of ['left', 'right', 'top', 'bottom']) {
    test(`drawer opens from the ${side} and returns focus`, async ({ page }) => {
      await page.getByTestId(`placement-${side}`).click();
      await expect(page.getByTestId('placement-drawer')).toHaveAttribute('data-placement', side);
      await page.keyboard.press('Escape');
      await expect(page.getByTestId(`placement-${side}`)).toBeFocused();
    });
  }
});
