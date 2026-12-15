/**
 * UA: Стан сайту в одному Durable Object (один екземпляр на весь Worker, тож лічба точна):
 *     - добова межа входів через Steam — запис `{ day, count }` (доба — за UTC);
 *     - лічильник виконаних перевірок — одне число.
 *     Жодних даних про людей тут немає: ні SteamID, ні списків, ні адрес.
 * EN: The site state in one Durable Object (one instance for the whole Worker, so the count is exact):
 *     - the daily Steam sign-in cap — a `{ day, count }` record (the day is UTC);
 *     - the counter of checks performed — a single number.
 *     It holds no data about people: no SteamIDs, no lists, no addresses.
 */
import { DurableObject } from 'cloudflare:workers';

interface CapRecord {
  day: string;
  count: number;
}

export class SiteState extends DurableObject {
  private async signIns(day: string): Promise<number> {
    const rec = await this.ctx.storage.get<CapRecord>('cap');
    return rec && rec.day === day ? rec.count : 0;
  }

  /** UA: Чи лишилися входи на цю добу (без витрати). / EN: Whether sign-ins remain for the day (without spending one). */
  async peekSignIn(day: string, limit: number): Promise<boolean> {
    return (await this.signIns(day)) < limit;
  }

  /** UA: Витрачає один вхід; `false` — межу вичерпано. / EN: Spends one sign-in; `false` means the cap is reached. */
  async takeSignIn(day: string, limit: number): Promise<boolean> {
    const count = await this.signIns(day);
    if (count >= limit) return false;
    await this.ctx.storage.put<CapRecord>('cap', { day, count: count + 1 });
    return true;
  }

  /** UA: Кількість виконаних перевірок. / EN: The number of checks performed. */
  async checks(): Promise<number> {
    return (await this.ctx.storage.get<number>('checks')) ?? 0;
  }

  /** UA: Додає одну виконану перевірку. / EN: Adds one check performed. */
  async addCheck(): Promise<number> {
    const n = (await this.checks()) + 1;
    await this.ctx.storage.put('checks', n);
    return n;
  }
}
