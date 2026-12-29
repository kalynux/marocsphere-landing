import { Subject, of, throwError } from 'rxjs';
import { Page } from '@core/api/api';
import { ErrorTexts } from '@core/api/error-texts';
import { PagedList } from './paged-list';

const texts = { of: () => 'COMMON.ERROR_GENERIC' } as unknown as ErrorTexts;
const page = (n: number, items: string[], pages = 2): Page<string> => ({ items, meta: { total: 4, page: n, limit: 2, pages } });

describe('PagedList', () => {
  it('adds the next page to what is shown', () => {
    const list = new PagedList((n) => of(page(n, [`a${n}`, `b${n}`])), texts);
    list.reload();
    expect(list.hasMore()).toBe(true);
    list.more();
    expect(list.items()).toEqual(['a1', 'b1', 'a2', 'b2']);
    expect(list.hasMore()).toBe(false);
  });

  it('drops the answer to an older question', () => {
    const answers = [new Subject<Page<string>>(), new Subject<Page<string>>()];
    let asked = 0;
    const list = new PagedList(() => answers[asked++], texts);
    list.reload();
    list.reload();
    answers[1].next(page(1, ['new']));
    answers[0].next(page(1, ['old']));
    expect(list.items()).toEqual(['new']);
  });

  it('keeps what is shown when a later page fails, and asks for that page again', () => {
    let fail = true;
    const list = new PagedList((n) => (n === 2 && fail ? throwError(() => new Error()) : of(page(n, [`a${n}`]))), texts);
    list.reload();
    list.more();
    expect(list.items()).toEqual(['a1']);
    expect(list.error()).toBe('COMMON.ERROR_GENERIC');
    fail = false;
    list.retry();
    expect(list.items()).toEqual(['a1', 'a2']);
    expect(list.error()).toBe('');
  });

  it('shows an item once when new ones pushed it to the next page', () => {
    const list = new PagedList((n) => of(page(n, n === 1 ? ['a', 'b'] : ['b', 'c'])), texts, (item) => item);
    list.reload();
    list.more();
    expect(list.items()).toEqual(['a', 'b', 'c']);
  });

  it('misses nothing after items were dropped', () => {
    let all = ['a', 'b', 'c', 'd'];
    const list = new PagedList((n) => of(page(n, all.slice((n - 1) * 2, n * 2))), texts, (item) => item);
    list.reload();
    list.drop((item) => item === 'a');
    all = ['b', 'c', 'd'];
    list.more();
    expect(list.items()).toEqual(['b', 'c']);
    list.more();
    expect(list.items()).toEqual(['b', 'c', 'd']);
  });

  it('says it is empty only once it was read', () => {
    const answer = new Subject<Page<string>>();
    const list = new PagedList(() => answer, texts);
    list.reload();
    expect(list.empty()).toBe(false);
    answer.next(page(1, [], 0));
    expect(list.empty()).toBe(true);
  });
});
