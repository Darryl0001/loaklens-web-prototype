import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';

const password = 'playwright-only-password';

async function createShopper(page: Page, display_name: string) {
  const email = `shopper-${randomUUID()}@example.com`;
  const response = await page.request.post('/api/v1/auth/register', { data: { email, password, display_name } });
  expect(response.status()).toBe(201);
  return { email, token: (await response.json()).access_token as string };
}

async function signIn(page: Page, email: string) {
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

test('guest search handles zero, three, and four matches, with chat history', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Find products nearby' })).toBeVisible();
  const query = page.getByRole('textbox', { name: 'Search local products' });
  await query.fill('teleportation device');
  await query.press('Enter');
  await expect(page.getByText('No matches found.')).toBeVisible();
  await page.getByRole('button', { name: 'Edit search' }).click();
  await expect(query).toHaveValue('teleportation device');
  await expect(query).toBeFocused();
  await query.fill('Coffee essentials');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.getByText('3 matches')).toBeVisible();
  await expect(page.getByRole('button', { name: 'View all results' })).toHaveCount(0);
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: 'Rice cooker under ₱1,500' }).click();
  await expect(page.getByText('4 matches')).toBeVisible();
  await page.getByRole('button', { name: 'View all results' }).click();
  await expect(page.getByText('4 products')).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Chat history', exact: true }).click();
  await page.getByRole('button', { name: 'teleportation device', exact: true }).click();
  await expect(page.getByText('3 matches')).toBeVisible();
});

test('browser Back and in-app Back restore Browse filter values and scroll', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Browse', exact: true }).click();
  const browse = page.getByRole('region', { name: 'Browse products' });
  await browse.getByRole('button', { name: 'Kitchen', exact: true }).click();
  const query = browse.getByRole('textbox', { name: 'Search products' });
  await query.fill('rice cooker');
  await expect(browse.getByText('5 products')).toBeVisible();
  await browse.evaluate((element) => { element.scrollTop = 200; });
  const target = browse.getByRole('button', { name: /Family Rice Cooker/ });
  const offset = await browse.evaluate((element) => element.scrollTop);
  expect(offset).toBeGreaterThan(0);
  await target.click();
  await expect(page.getByRole('heading', { name: 'Family Rice Cooker' })).toBeVisible();
  await page.getByRole('button', { name: 'View shop profile' }).click();
  await expect(page.getByRole('heading', { name: 'Kusina Corner' })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.goBack();
  await expect(query).toHaveValue('rice cooker');
  await expect(browse.getByRole('button', { name: 'Kitchen', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => browse.evaluate((element) => element.scrollTop)).toBe(offset);
});

test('shopper sign-in carries guest favorites into Profile', async ({ page }) => {
  const shopper = await createShopper(page, 'Alex Reyes');
  await page.goto('/');
  await page.getByRole('button', { name: 'Rice cooker under ₱1,500' }).click();
  await page.getByRole('button', { name: /Everyday Rice Cooker/ }).click();
  await expect(page.getByRole('dialog', { name: 'Product preview' })).toBeVisible();
  await page.getByRole('button', { name: 'Add to favorites' }).click();
  await page.getByRole('button', { name: 'Full details' }).click();
  await expect(page.getByRole('img', { name: 'Everyday Rice Cooker' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove from favorites' })).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await signIn(page, shopper.email);
  await expect(page.getByRole('heading', { name: 'Alex Reyes' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Alex Reyes' })).toBeVisible();
  await page.getByRole('button', { name: /Favorites/ }).click();
  await expect(page.getByRole('button', { name: /Everyday Rice Cooker/ })).toBeVisible();
});

test('desktop moderation opens directly and can hide and restore catalog records', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/admin');
  await signIn(page, 'admin@lokalens.dev');
  await page.getByRole('button', { name: 'Moderation', exact: true }).click();
  await page.getByRole('button', { name: 'Products', exact: true }).click();
  await page.getByLabel('Search records').fill('mini rice cooker');
  await page.getByRole('button', { name: /Mini Rice Cooker.*Published.*Visible/ }).click();
  await expect(page.getByRole('heading', { name: 'Mini Rice Cooker' })).toBeVisible();
  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  await expect(page.getByRole('button', { name: /Mini Rice Cooker.*Published.*Hidden/ })).toBeVisible();
  await page.getByRole('button', { name: 'Restore', exact: true }).click();
  await expect(page.getByRole('button', { name: /Mini Rice Cooker.*Published.*Visible/ })).toBeVisible();
});

test('the local demo button starts an admin session and supports sign-out', async ({ page }) => {
  await page.goto('/admin');
  await page.getByRole('button', { name: 'Use demo account' }).click();
  await expect(page.getByRole('heading', { name: 'Business review' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Use demo account' })).toBeVisible();
});

test('a new shopper can register and submit a shop application', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await page.getByLabel('Full name').fill('Sam Santos');
  await page.getByLabel('Email address').fill('sam@example.com');
  await page.getByLabel('Password', { exact: true }).fill('shopper-demo');
  await page.getByLabel('Confirm password', { exact: true }).fill('shopper-demo');
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Sam Santos' })).toBeVisible();
  await page.getByRole('button', { name: 'Set up your shop', exact: true }).click();
  await page.getByRole('button', { name: 'Set up your shop', exact: true }).click();
  await page.getByLabel('Shop name').fill('Sam’s Local Finds');
  await page.getByLabel('Shop address').fill('Quezon City');
  await page.getByLabel('Business phone').fill('+63 2 8555 0149');
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByRole('heading', { name: 'Pending review' })).toBeVisible();
  await expect(page.getByText('Sam’s Local Finds', { exact: true })).toBeVisible();
});

test('admin approves an application and the owner can publish a product', async ({ page }) => {
  const shopper = await createShopper(page, 'Sampaguita Owner');
  const name = 'Sampaguita Test Shop';
  const application = await page.request.post('/api/v1/owner/shop', {
    headers: { Authorization: `Bearer ${shopper.token}` },
    data: { name, address: 'Makati', phone: '+63 2 8555 0146' },
  });
  expect(application.status()).toBe(201);
  await page.goto('/');
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await signIn(page, shopper.email);
  await page.getByRole('button', { name: 'Business', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Pending review' })).toBeVisible();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Admin', exact: true }).click();
  await signIn(page, 'admin@lokalens.dev');
  await page.getByRole('button', { name: new RegExp(name) }).click();
  await page.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.getByRole('button', { name: new RegExp(name) })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: 'Business', exact: true }).click();
  await page.getByRole('button', { name: 'Continue to My shop' }).click();
  await page.getByRole('button', { name: 'Add product' }).click();
  await page.getByLabel('Product name').fill('Seagrass Tray');
  await page.getByLabel('Description', { exact: true }).fill('A handwoven serving tray.');
  await page.getByLabel('Category').selectOption({ label: 'Home' });
  await page.getByLabel('Choose photo').setInputFiles('assets/products/woven_storage_basket.jpg');
  await expect(page.getByRole('img', { name: 'Photo preview' })).toBeVisible();
  await page.getByLabel('Price in PHP (required)').fill('680.50');
  await page.getByLabel('Availability', { exact: true }).selectOption({ label: 'In stock' });
  await page.getByRole('button', { name: 'Save and publish' }).click();
  await expect(page.getByRole('heading', { name: 'Seagrass Tray' })).toBeVisible();
  await page.getByRole('button', { name: 'Browse', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search products' }).fill('Seagrass Tray');
  await expect(page.getByRole('button', { name: /Seagrass Tray.*₱680.50/ })).toBeVisible();
  await page.getByRole('button', { name: /Seagrass Tray.*₱680.50/ }).click();
  await expect.poll(() => page.getByRole('img', { name: 'Seagrass Tray' }).evaluate((image) =>
    (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});
