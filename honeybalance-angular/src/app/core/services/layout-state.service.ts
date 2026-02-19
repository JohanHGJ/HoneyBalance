import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class LayoutStateService {
  readonly sidebarCollapsed = signal<boolean>(false);

  toggle(collapsed: boolean): void {
    this.sidebarCollapsed.set(collapsed);
  }
}
