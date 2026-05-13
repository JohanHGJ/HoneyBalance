import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { ContactModalComponent } from '../modals/contact-modal/contact-modal.component';
import { ReportModalComponent } from '../modals/report-modal/report-modal.component';
import { ModalService } from '../../core/services/modal.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, LogoComponent],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  private modalService = inject(ModalService);
  readonly currentYear = new Date().getFullYear();

  onContactClick(): void {
    this.modalService.openContact(ContactModalComponent);
  }

  onReportClick(): void {
    this.modalService.openReport(ReportModalComponent);
  }

}
