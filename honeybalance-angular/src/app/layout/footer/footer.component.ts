import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { MatDialogModule } from '@angular/material/dialog';
import { ContactModalComponent } from '../modals/contact-modal/contact-modal.component';
import { ReportModalComponent } from '../modals/report-modal/report-modal.component';
import { ModalService } from '../../core/services/modal.service';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, LogoComponent, MatDialogModule],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.scss',
})
export class FooterComponent {
  private modalService = inject(ModalService);
  currentYear = new Date().getFullYear();

  onContactClick(): void {
    this.modalService.openContact(ContactModalComponent);
  }

  onReportClick(): void {
    this.modalService.openReport(ReportModalComponent);
  }

  scrollToSection(id: string): void {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
