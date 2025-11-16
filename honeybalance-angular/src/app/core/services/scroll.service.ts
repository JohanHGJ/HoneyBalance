import { Injectable } from '@angular/core';
import { fromEvent, Observable } from 'rxjs';
import { map, throttleTime, startWith, shareReplay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class ScrollService {
  /** Emits current window.scrollY, throttled */
  readonly scrollY$: Observable<number> = fromEvent(window, 'scroll').pipe(
    throttleTime(50, undefined, { leading: true, trailing: true }),
    map(() => window.scrollY || window.pageYOffset || 0),
    startWith(typeof window !== 'undefined' ? window.scrollY || 0 : 0),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  /** Emits true if scrolled past threshold */
  readonly scrolled$ = this.scrollY$.pipe(map((y) => y > 20));

  /** Smoothly scrolls to an element or top if not found */
  scrollToElement(id: string, options: ScrollIntoViewOptions = { behavior: 'smooth', block: 'start' }): void {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView(options);
    }
  }

  /** Smoothly scroll to a vertical offset */
  scrollToY(y: number, behavior: ScrollBehavior = 'smooth'): void {
    window.scrollTo({ top: y, behavior });
  }

  scrollToTop(behavior: ScrollBehavior = 'smooth'): void {
    window.scrollTo({ top: 0, behavior });
  }

  /** Compute the current sticky header height if present */
  private headerOffset(): number {
    const header = document.querySelector('header');
    const h = header ? (header as HTMLElement).getBoundingClientRect().height : 0;
    // Fallback sensible if not found
    return h || 80;
  }

  /**
   * Robust smooth scroll to an element by id with header offset and retries.
   * Handles late layout shifts by reapplying target scroll a few times.
   */
  scrollToElementId(
    id: string,
    opts: { behavior?: ScrollBehavior; offset?: number; retries?: number; retryDelay?: number } = {}
  ): void {
    const behavior = opts.behavior ?? 'smooth';
    const offset = opts.offset ?? this.headerOffset();
    const retries = opts.retries ?? 2;
    const retryDelay = opts.retryDelay ?? 250;

    const el = document.getElementById(id);
    const doc = document.scrollingElement || document.documentElement;
    const maxY = (doc?.scrollHeight || document.body.scrollHeight) - window.innerHeight;

    if (!el) {
      // Fallback: go to bottom if anchor not found
      this.scrollToY(maxY, behavior);
      return;
    }

    const rect = el.getBoundingClientRect();
    let targetY = window.scrollY + rect.top - offset;
    if (targetY > maxY) targetY = maxY;
    if (targetY < 0) targetY = 0;

    window.scrollTo({ top: targetY, behavior });

    if (retries > 0) {
      setTimeout(() => this.scrollToElementId(id, { behavior, offset, retries: retries - 1, retryDelay }), retryDelay);
    }
  }
}
