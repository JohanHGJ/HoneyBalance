import {
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
  HostListener,
  ElementRef,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { trigger, transition, style, animate } from '@angular/animations';

/**
 * Componente de menú contextual de usuario
 * Muestra las iniciales del usuario y un dropdown con opciones de perfil
 */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-user-menu',
  standalone: true,
  imports: [CommonModule],
  animations: [
    trigger('dropdownAnimation', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(-10px) scale(0.95)' }),
        animate('200ms ease-out', style({ opacity: 1, transform: 'translateY(0) scale(1)' })),
      ]),
      transition(':leave', [
        animate('150ms ease-in', style({ opacity: 0, transform: 'translateY(-10px) scale(0.95)' })),
      ]),
    ]),
  ],
  template: `
    <div class="relative">
      <!-- Avatar Button -->
      <button
        (click)="toggleMenu($event)"
        class="w-12 h-12 rounded-full bg-gradient-to-r from-[#FFD8A9] to-[#EBA94E] flex items-center justify-center border-2 border-[#FFD8A9]/30 cursor-pointer hover:border-[#FFD8A9]/50 hover:shadow-lg hover:shadow-[#FFD8A9]/20 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#FFD8A9]/50"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="true"
        aria-label="Menú de usuario"
      >
        @if (userAvatar) {
          <img [src]="userAvatar" alt="Avatar" class="w-full h-full rounded-full object-cover" />
        } @else {
          <span class="text-[#0F0F0F] font-bold text-lg select-none">{{ initials }}</span>
        }
      </button>

      <!-- Dropdown Menu -->
      @if (isOpen()) {
        <div
          @dropdownAnimation
          class="absolute right-0 top-full mt-2 w-56 bg-gradient-to-br from-[#1C1C1C] to-[#0F0F0F] rounded-xl border border-[#FFD8A9]/20 shadow-xl shadow-black/30 overflow-hidden z-50"
          role="menu"
          aria-orientation="vertical"
        >
          <!-- User Info Header -->
          <div class="px-4 py-3 border-b border-[#FFD8A9]/10">
            <p class="text-sm font-medium text-[#F9F9F9] truncate">{{ userName }}</p>
            <p class="text-xs text-[#F9F9F9]/50 truncate">{{ userEmail }}</p>
          </div>

          <!-- Menu Items -->
          <div class="py-1">
            <button
              (click)="onViewProfile()"
              class="w-full px-4 py-2.5 flex items-center gap-3 text-[#F9F9F9]/80 hover:bg-[#FFD8A9]/10 hover:text-[#FFD8A9] transition-colors text-sm text-left"
              role="menuitem"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                ></path>
              </svg>
              Ver perfil
            </button>

            <button
              (click)="onChangePhoto()"
              class="w-full px-4 py-2.5 flex items-center gap-3 text-[#F9F9F9]/80 hover:bg-[#FFD8A9]/10 hover:text-[#FFD8A9] transition-colors text-sm text-left"
              role="menuitem"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                ></path>
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                ></path>
              </svg>
              Cambiar foto
            </button>
          </div>

          <!-- Logout -->
          <div class="border-t border-[#FFD8A9]/10 py-1">
            <button
              (click)="onLogoutClick()"
              class="w-full px-4 py-2.5 flex items-center gap-3 text-red-400/80 hover:bg-red-500/10 hover:text-red-400 transition-colors text-sm text-left"
              role="menuitem"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                ></path>
              </svg>
              Cerrar sesión
            </button>
          </div>
        </div>
      }

      <!-- Hidden file input for photo upload -->
      <input
        #fileInput
        type="file"
        accept="image/*"
        class="hidden"
        (change)="onFileSelected($event)"
      />
    </div>
  `,
})
export class UserMenuComponent {
  private router = inject(Router);
  private elementRef = inject(ElementRef);

  @Input() userName: string = '';
  @Input() userEmail: string = '';
  @Input() userAvatar: string | null = null;
  @Input() initials: string = 'U';

  @Output() logout = new EventEmitter<void>();
  @Output() photoChanged = new EventEmitter<string>();

  isOpen = signal(false);

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapePress(): void {
    this.isOpen.set(false);
  }

  toggleMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen.set(!this.isOpen());
  }

  onViewProfile(): void {
    this.isOpen.set(false);
    this.router.navigate(['/dashboard/settings']);
  }

  onChangePhoto(): void {
    this.isOpen.set(false);
    const fileInput = this.elementRef.nativeElement.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.click();
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Validar tamaño (máximo 500KB)
      if (file.size > 500 * 1024) {
        alert('La imagen es muy grande. Máximo 500KB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result as string;
        this.photoChanged.emit(result);
      };
      reader.readAsDataURL(file);
    }
  }

  onLogoutClick(): void {
    this.isOpen.set(false);
    this.logout.emit();
  }
}
