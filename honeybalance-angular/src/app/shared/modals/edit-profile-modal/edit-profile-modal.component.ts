import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { HbIconComponent } from '../../components/icon/hb-icon.component';
import {
  ProfileEditorComponent,
  ProfileEditorSavedEvent,
} from '../../components/profile-editor/profile-editor.component';

@Component({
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
  styles: [
    `
      .edit-profile-modal {
        width: 100%;
        border-radius: 18px;
        border: 1px solid rgba(255, 216, 169, 0.2);
        background: linear-gradient(160deg, #0f0f0f, #090909);
        box-shadow:
          0 30px 60px rgba(0, 0, 0, 0.5),
          inset 0 1px 0 rgba(255, 216, 169, 0.12);
        padding: 20px;
      }

      .modal-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 16px;
      }

      .modal-title {
        margin: 0;
        color: #f5f5f5;
        font-size: 20px;
        font-weight: 700;
      }

      .modal-subtitle {
        margin: 4px 0 0;
        color: #a1a1b5;
        font-size: 13px;
      }

      .close-btn {
        width: 32px;
        height: 32px;
        border-radius: 8px;
        border: 1px solid rgba(255, 216, 169, 0.2);
        background: transparent;
        color: #a1a1b5;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .close-btn:hover {
        color: #f5f5f5;
        border-color: rgba(255, 216, 169, 0.4);
      }
    `,
  ],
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
