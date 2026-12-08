import { expect, test } from '@playwright/test';

test.describe('TripSplit MVP journey', () => {
  test('public landing and how-it-works calculator work cleanly', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Make memories');

    // Verify pill link contrast (cream text on brown pill, dark text on cream pill)
    const startBtn = page.getByRole('link', { name: 'Start planning' }).first();
    const startColors = await startBtn.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, bg: cs.backgroundColor };
    });
    expect(startColors.color).toBe('rgb(255, 248, 238)');
    expect(startColors.bg).toBe('rgb(59, 26, 18)');

    const createBtn = page.getByRole('link', { name: 'Create your first trip' }).first();
    const createColors = await createBtn.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { color: cs.color, bg: cs.backgroundColor };
    });
    expect(createColors.color).toBe('rgb(35, 21, 16)');
    expect(createColors.bg).toBe('rgb(255, 248, 238)');

    await page.goto('/how-it-works');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Plan together');
    await expect(page.getByText('Every paisa adds up.')).toBeVisible();

    // Clicking Sample trip Guest demo pill on landing opens Rajasthan workspace
    await page.goto('/');
    await page.getByRole('button', { name: /Rajasthan, Slowly/i }).click();
    await page.waitForURL('**/trips/trip_rajasthan');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Rajasthan');
  });

  test('guest demo signs in and navigates workspace, community, notifications, settings, and settlement', async ({
    page,
  }) => {
    await page.goto('/auth');
    await page.getByRole('button', { name: /Continue as guest demo/i }).click();
    await page.waitForURL('**/dashboard');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Riya');

    // My Trips
    await page.goto('/trips');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('My trips');
    await expect(page.getByText('Rajasthan, Slowly').first()).toBeVisible();

    // Open Rajasthan, Slowly workspace
    await page.getByText('Rajasthan, Slowly').first().click();
    await page.waitForURL('**/trips/**');

    // Overview tab
    await expect(page.getByText('Trip total')).toBeVisible();
    await expect(page.getByText('₹12,600')).toBeVisible();

    // Itinerary tab
    await page.getByRole('tab', { name: 'Itinerary' }).click();
    await expect(page.getByText('Jaipur').first()).toBeVisible();

    // Expenses tab + Add Expense drawer + AI Quick Fill + Late Joiner lock
    await page.getByRole('tab', { name: 'Expenses' }).click();
    await expect(page.getByText('Jaipur hotel')).toBeVisible();
    await page.getByRole('button', { name: /Add expense/i }).click();
    await page
      .getByLabel('Describe expense in natural language')
      .fill('Riya paid 300 for chai with Aman and Karan');
    await page.getByRole('button', { name: 'Fill', exact: true }).click();
    await expect(page.getByText(/₹300 split 3 ways adds up to exactly ₹300/i)).toBeVisible();
    await page.getByRole('button', { name: 'Close expense drawer' }).click();

    // Members tab
    await page.getByRole('tab', { name: 'Members' }).click();
    await expect(page.getByText('Aman Verma')).toBeVisible();

    // Settlement preview page
    const tripUrl = page.url().split('?')[0];
    await page.goto(`${tripUrl}/settlement`);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('settle up');
    await expect(page.getByText('₹12,600').first()).toBeVisible();

    // Community
    await page.goto('/community');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Friends');

    // Notifications
    await page.goto('/notifications');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Stay in');

    // Settings
    await page.goto('/settings');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Riya Sharma');

    // Create Trip Wizard: route-aware stop suggestions & destination photo
    await page.goto('/trips/new');
    await page.getByLabel('Trip name').fill('Konkan Coast');
    await page.getByLabel('Starting from').fill('Mumbai');
    await page.getByLabel('Final destination').fill('Goa');
    await page.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText('Suggested for Mumbai → Goa:')).toBeVisible();
    await expect(page.getByRole('button', { name: '+ Pune' })).toBeVisible();
  });

  test('mobile viewport renders bottom navigation bar without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/auth');
    await page.getByRole('button', { name: /Continue as guest demo/i }).click();
    await page.waitForURL('**/dashboard');

    const bottomNav = page.getByRole('navigation', { name: 'Bottom navigation' });
    await expect(bottomNav).toBeVisible();

    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    expect(overflow).toBe(false);
  });
});
