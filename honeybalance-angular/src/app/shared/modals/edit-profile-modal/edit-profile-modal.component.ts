import { CommonModule } from '@angular/common';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { HbIconComponent } from '../../components/icon/hb-icon.component';
import {
  ProfileEditorComponent,
  ProfileEditorSavedEvent,
} from '../../components/profile-editor/profile-editor.component';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-edit-profile-modal',
  standalone: true,
  imports: [CommonModule, MatDialogModule, HbIconComponent, ProfileEditorComponent],
  template: `
    <div class="edit-profile-modal">
      <div class="modal-header">
        <div>
          <h2 class="modal-title">Editar perfil</h2>
          <p class="modal-subtitle">Actualiza tu nombre y avatar</p>
        </div>
        <button class="close-btn" (click)="close()" aria-label="Cerrar">
          <hb-icon name="x" [size]="16"></hb-icon>
        </button>
      </div>

      <app-profile-editor
        mode="modal"
        (saved)="onSaved($event)"
        (cancelled)="close()"
      ></app-profile-editor>
    </div>
  `,
  styleUrl: './edit-profile-modal.component.scss',
})
export class EditProfileModalComponent {
  private dialogRef = inject(MatDialogRef<EditProfileModalComponent>);

  close(): void {
    this.dialogRef.close();
  }

  onSaved(event: ProfileEditorSavedEvent): void {
    this.dialogRef.close(event);
  }
}
