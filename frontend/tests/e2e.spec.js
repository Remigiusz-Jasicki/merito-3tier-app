// E2 – Test E2E kluczowej ścieżki użytkownika SalaGo (Playwright)
// Scenariusz: otwarcie strony -> dodanie sali przez formularz
// -> sprawdzenie, że sala jest na liście -> sprzątanie (usunięcie).
import { test, expect } from '@playwright/test';

test('użytkownik dodaje nową salę i widzi ją na liście', async ({ page }) => {
  const nazwa = `E2E-${Date.now()}`;

  // 1. Otwarcie strony
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'SalaGo' })).toBeVisible();
  await expect(page.getByRole('cell', { name: 'A101' })).toBeVisible();

  // 2. Interakcja z formularzem (input + submit)
  await page.getByRole('button', { name: '+ Dodaj salę' }).click();
  await page.getByLabel('Nazwa sali').fill(nazwa);
  await page.getByLabel('Budynek').fill('E');
  await page.getByLabel('Piętro').fill('2');
  await page.getByLabel('Liczba miejsc:', { exact: true }).fill('45');
  await page.getByLabel('Wyposażenie').fill('rzutnik, tablica');
  await page.getByRole('button', { name: 'Zapisz salę' }).click();

  // 3. Asercja nowego elementu na liście UI
  await expect(page.getByRole('status')).toHaveText('Nowa sala została dodana!');
  const wiersz = page.getByRole('row').filter({ hasText: nazwa });
  await expect(wiersz).toBeVisible();
  await expect(wiersz).toContainText('rzutnik, tablica');
  await expect(wiersz).toContainText('Wolna');

  // Sprzątanie: usuwamy salę testową, żeby nie zostawiać danych w bazie
  page.once('dialog', (dialog) => dialog.accept());
  await wiersz.getByRole('button', { name: 'Usuń' }).click();
  await expect(page.getByRole('status')).toHaveText('Sala została usunięta!');
  await expect(wiersz).toHaveCount(0);
});
