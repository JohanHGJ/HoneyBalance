import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ComponentType } from '@angular/cdk/portal';

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  private loginModalRef?: MatDialogRef<any>;
  private registerModalRef?: MatDialogRef<any>;
  private contactModalRef?: MatDialogRef<any>;

  constructor(private dialog: MatDialog) {}

  openLogin(component: ComponentType<any>): MatDialogRef<any> {
    this.closeAll();
    this.loginModalRef = this.dialog.open(component, {
      width: '450px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    return this.loginModalRef;
  }

  openRegister(component: ComponentType<any>): MatDialogRef<any> {
    this.closeAll();
    this.registerModalRef = this.dialog.open(component, {
      width: '450px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    return this.registerModalRef;
  }

  openContact(component: ComponentType<any>): MatDialogRef<any> {
    this.closeAll();
    this.contactModalRef = this.dialog.open(component, {
      width: '500px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    return this.contactModalRef;
  }

  closeLogin(): void {
    this.loginModalRef?.close();
  }

  closeRegister(): void {
    this.registerModalRef?.close();
  }

  closeContact(): void {
    this.contactModalRef?.close();
  }

  closeAll(): void {
    this.dialog.closeAll();
  }
}
