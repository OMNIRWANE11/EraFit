import cron from 'node-cron';
import { getDataStore } from '../db/store';

export interface PriceSyncReport {
  syncedOffersCount: number;
  validUrlsCount: number;
  invalidUrlsCount: number;
  itemsEvaluated: number;
  syncedAt: string;
}

export async function runPriceSyncJob(): Promise<PriceSyncReport> {
  const store = await getDataStore();
  const report = await store.syncAllOffers();
  console.log(
    `[EraFit PriceSync] Synced ${report.syncedOffersCount} offers across ${report.itemsEvaluated} items (valid URLs: ${report.validUrlsCount}, invalid: ${report.invalidUrlsCount}) at ${report.syncedAt}`
  );
  return report;
}

let scheduledTask: ReturnType<typeof cron.schedule> | null = null;

export function startPriceSyncScheduler() {
  if (scheduledTask) return scheduledTask;
  // Run automatically every 6 hours
  scheduledTask = cron.schedule('0 */6 * * *', () => {
    void runPriceSyncJob().catch((err) => {
      console.error('[EraFit PriceSync] Scheduled job error:', err);
    });
  });
  console.log('[EraFit PriceSync] Scheduled 6-hour offer sync job (0 */6 * * *).');
  return scheduledTask;
}
