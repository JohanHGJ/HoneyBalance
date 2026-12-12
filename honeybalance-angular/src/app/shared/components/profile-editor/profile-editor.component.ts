import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, input, output, signal, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { take } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ConfiguracionesUsuarioService } from '../../../core/services/configuraciones-usuario.service';
import { ToastService } from '../../../core/services/toast.service';

export interface ProfileEditorSavedEvent {
  nombreCompleto: string;
  email: string;
  avatar: string | null;
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-profile-editor',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile-editor.component.html',
  styleUrl: './profile-editor.component.scss',
})
export class ProfileEditorComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private configService = inject(ConfiguracionesUsuarioService);
  private toast = inject(ToastService);
  private readonly cdr = inject(ChangeDetectorRef);

  mode = input<'settings' | 'modal'>('settings');
  saved = output<ProfileEditorSavedEvent>();
  cancelled = output<void>();

  avatarHovered = signal(false);
  userAvatar = signal<string | null>(null);
  userEmail = signal<string>('');

  profileForm = this.fb.group({
    nombreCompleto: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void {
    this.loadInitialState();
  }

  triggerAvatarUpload(input: HTMLInputElement): void {
    input.click();
  }

  onAvatarChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.[0]) return;

    const file = input.files[0];
    if (file.size > 500 * 1024) {
      this.toast.error('La imagen es muy grande. Máximo 500KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      this.userAvatar.set(result);
      this.configService.guardarAvatar(result);
      this.toast.success('Foto de perfil actualizada');
    };
    reader.readAsDataURL(file);
  }

  removeAvatar(): void {
    this.userAvatar.set(null);
    this.configService.eliminarAvatar();
    this.toast.success('Foto de perfil eliminada');
  }

  onCancel(): void {
    if (this.mode() === 'modal') {
      this.cancelled.emit();
      return;
    }

    this.loadInitialState();
    this.profileForm.markAsPristine();
  }

  saveProfile(): void {
    if (!this.profileForm.valid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const nombreCompleto = (this.profileForm.controls.nombreCompleto.value ?? '').trim();
    const email = (this.profileForm.controls.email.value ?? '').trim();

    this.configService
      .guardarConfiguracion({
        nombreCompleto,
      })
      .pipe(take(1))
      .subscribe({
        next: () => {
          this.profileForm.markAsPristine();
          this.cdr.markForCheck();
          this.toast.success('Perfil guardado correctamente');
          this.saved.emit({
            nombreCompleto,
            email,
            avatar: this.userAvatar(),
          });
        },
        error: () => {
          this.profileForm.markAsPristine();
          this.cdr.markForCheck();
          this.saved.emit({
            nombreCompleto,
            email,
            avatar: this.userAvatar(),
          });
        },
      });
  }

  getInitials(): string {
    const name = (this.profileForm.controls.nombreCompleto.value ?? '').trim();
    if (!name) return 'U';
    const parts = name.split(/\s+/).filter(Boolean);
    if (parts.length >= 1 && parts[0].length >= 1) return parts[0][0].toUpperCase();
    return 'U';
  }

  private loadInitialState(): void {
    const user = this.auth.getCurrentUser();
    const config = this.configService.obtenerConfiguracionCombinada();

    const nombreCompleto =
      config.nombreCompleto || user?.nombreCompleto || user?.name || user?.email || '';
    const email = user?.correo || user?.email || '';

    this.profileForm.patchValue({
      nombreCompleto,
      email,
    });
    this.userEmail.set(email);

    const avatar = this.configService.obtenerAvatar();
    this.userAvatar.set(avatar);
  }
}
