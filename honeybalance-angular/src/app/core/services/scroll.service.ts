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
}
