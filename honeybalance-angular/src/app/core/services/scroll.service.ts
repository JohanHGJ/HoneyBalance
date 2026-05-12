import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser, DOCUMENT } from '@angular/common';
import { fromEvent, Observable, EMPTY } from 'rxjs';
import { map, throttleTime, startWith, shareReplay } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class ScrollService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly doc = inject(DOCUMENT);

  readonly scrollY$: Observable<number> = isPlatformBrowser(this.platformId)
    ? fromEvent(window, 'scroll').pipe(
        throttleTime(50, undefined, { leading: true, trailing: true }),
        map(() => window.scrollY || window.pageYOffset || 0),
        startWith(window.scrollY || 0),
        shareReplay({ bufferSize: 1, refCount: true })
      )
    : EMPTY;

  readonly scrolled$ = this.scrollY$.pipe(map((y) => y > 20));

  scrollToElement(id: string, options: ScrollIntoViewOptions = { behavior: 'smooth', block: 'start' }): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const el = this.doc.getElementById(id);
    if (el) {
      el.scrollIntoView(options);
    }
  }

  scrollToY(y: number, behavior: ScrollBehavior = 'smooth'): void {
    if (!isPlatformBrowser(this.platformId)) return;
    window.scrollTo({ top: y, behavior });
  }

  scrollToTop(behavior: ScrollBehavior = 'smooth'): void {
    if (!isPlatformBrowser(this.platformId)) return;
    window.scrollTo({ top: 0, behavior });
  }

  private headerOffset(): number {
    if (!isPlatformBrowser(this.platformId)) return 80;
    const header = this.doc.querySelector('header');
    const h = header ? (header as HTMLElement).getBoundingClientRect().height : 0;
    return h || 80;
  }

  scrollToElementId(
    id: string,
    opts: { behavior?: ScrollBehavior; offset?: number; retries?: number; retryDelay?: number } = {}
  ): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const behavior = opts.behavior ?? 'smooth';
    const offset = opts.offset ?? this.headerOffset();
    const retries = opts.retries ?? 2;
    const retryDelay = opts.retryDelay ?? 250;

    const el = this.doc.getElementById(id);
    const scrollEl = this.doc.scrollingElement || this.doc.documentElement;
    const maxY = (scrollEl?.scrollHeight || this.doc.body.scrollHeight) - window.innerHeight;

    if (!el) {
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
