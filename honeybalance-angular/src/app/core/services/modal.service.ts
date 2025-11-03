import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { ComponentType } from '@angular/cdk/portal';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class ModalService {
  private loginModalRef?: MatDialogRef<any>;
  private registerModalRef?: MatDialogRef<any>;
  private contactModalRef?: MatDialogRef<any>;

  // Estado global reactivo
  private readonly loginOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly registerOpenSubject = new BehaviorSubject<boolean>(false);
  private readonly contactOpenSubject = new BehaviorSubject<boolean>(false);

  readonly loginOpen$ = this.loginOpenSubject.asObservable();
  readonly registerOpen$ = this.registerOpenSubject.asObservable();
  readonly contactOpen$ = this.contactOpenSubject.asObservable();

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
    this.loginOpenSubject.next(true);
    this.loginModalRef.afterClosed().subscribe(() => this.loginOpenSubject.next(false));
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
    this.registerOpenSubject.next(true);
    this.registerModalRef.afterClosed().subscribe(() => this.registerOpenSubject.next(false));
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
    this.contactOpenSubject.next(true);
    this.contactModalRef.afterClosed().subscribe(() => this.contactOpenSubject.next(false));
    return this.contactModalRef;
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

  closeAll(): void {
    this.dialog.closeAll();
    this.loginOpenSubject.next(false);
    this.registerOpenSubject.next(false);
    this.contactOpenSubject.next(false);
  }
}
