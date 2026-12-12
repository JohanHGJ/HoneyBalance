import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  private loginModalRef?: MatDialogRef<unknown>;
  private registerModalRef?: MatDialogRef<unknown>;
  private contactModalRef?: MatDialogRef<unknown>;
  private reportModalRef?: MatDialogRef<unknown>;
  private changePasswordModalRef?: MatDialogRef<unknown>;

  // Estado global reactivo
  private readonly loginOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly registerOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly contactOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly reportOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly changePasswordOpenSubject = new BehaviorSubject<boolean>(false);

  readonly loginOpen$ = this.loginOpenSubject.asObservable();
  readonly registerOpen$ = this.registerOpenSubject.asObservable();
  readonly contactOpen$ = this.contactOpenSubject.asObservable();
  readonly reportOpen$ = this.reportOpenSubject.asObservable();
  readonly changePasswordOpen$ = this.changePasswordOpenSubject.asObservable();

  constructor(private dialog: MatDialog) {}

  openLogin(component: ComponentType<unknown>): MatDialogRef<unknown> {
    this.closeAll();
    this.loginModalRef = this.dialog.open(component, {
      width: '450px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    this.loginOpenSubject.next(true);
    this.loginModalRef.afterClosed().subscribe(() => this.loginOpenSubject.next(false));
    return this.loginModalRef;
  }

  openRegister(component: ComponentType<unknown>): MatDialogRef<unknown> {
    this.closeAll();
    this.registerModalRef = this.dialog.open(component, {
      width: '450px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    this.registerOpenSubject.next(true);
    this.registerModalRef.afterClosed().subscribe(() => this.registerOpenSubject.next(false));
    return this.registerModalRef;
  }

  openContact(component: ComponentType<unknown>): MatDialogRef<unknown> {
    this.closeAll();
    this.contactModalRef = this.dialog.open(component, {
      width: '500px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    this.contactOpenSubject.next(true);
    this.contactModalRef.afterClosed().subscribe(() => this.contactOpenSubject.next(false));
    return this.contactModalRef;
  }

  openReport(component: ComponentType<unknown>): MatDialogRef<unknown> {
    this.closeAll();
    this.reportModalRef = this.dialog.open(component, {
      width: '520px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    this.reportOpenSubject.next(true);
    this.reportModalRef.afterClosed().subscribe(() => this.reportOpenSubject.next(false));
    return this.reportModalRef;
  }

  openChangePassword(component: ComponentType<unknown>): MatDialogRef<unknown> {
    this.closeAll();
    this.changePasswordModalRef = this.dialog.open(component, {
      width: '450px',
      maxWidth: '95vw',
      panelClass: 'custom-dialog-container',
      autoFocus: false,
      restoreFocus: false,
    });
    this.changePasswordOpenSubject.next(true);
    this.changePasswordModalRef.afterClosed().subscribe(() => this.changePasswordOpenSubject.next(false));
    return this.changePasswordModalRef;
  }

  closeLogin(): void {
    this.loginModalRef?.close();
    this.loginOpenSubject.next(false);
  }

  closeRegister(): void {
    this.registerModalRef?.close();
    this.registerOpenSubject.next(false);
  }

  closeContact(): void {
    this.contactModalRef?.close();
    this.contactOpenSubject.next(false);
  }

  closeReport(): void {
    this.reportModalRef?.close();
    this.reportOpenSubject.next(false);
  }

  closeChangePassword(): void {
    this.changePasswordModalRef?.close();
    this.changePasswordOpenSubject.next(false);
  }

  closeAll(): void {
    this.dialog.closeAll();
    this.loginOpenSubject.next(false);
    this.registerOpenSubject.next(false);
    this.contactOpenSubject.next(false);
    this.reportOpenSubject.next(false);
    this.changePasswordOpenSubject.next(false);
  }
}
