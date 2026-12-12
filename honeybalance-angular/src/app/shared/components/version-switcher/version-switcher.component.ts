import {
  Component,
  inject,
  signal,
  OnInit,
  DestroyRef,
  input,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter, startWith } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type VistaMode = 'personal' | 'empresarial';

@Component({
  selector: 'app-version-switcher',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './version-switcher.component.html',
  styleUrl: './version-switcher.component.scss',
})
export class VersionSwitcherComponent implements OnInit {
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private destroyRef = inject(DestroyRef);

  activeMode = input<VistaMode>('personal');
  open = signal(false);
  isVisible = signal(false);

  ngOnInit(): void {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        startWith(null),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        const url = this.router.url;
        const mode = this.activeMode();
        this.isVisible.set(
          mode === 'empresarial'
            ? url === '/empresa'
            : url === '/' || url.startsWith('/dashboard'),
        );
        if (!this.isVisible()) this.open.set(false);
        this.cdr.markForCheck();
      });
  }

  toggleOpen(): void {
    this.open.set(!this.open());
  }

  onPersonalClick(): void {
    this.open.set(false);
    if (this.activeMode() !== 'personal') {
      this.router.navigate(['/dashboard']);
    }
  }

  onEmpresarialClick(): void {
    this.open.set(false);
    if (this.activeMode() !== 'empresarial') {
      this.router.navigate(['/empresa']);
    }
  }
}
