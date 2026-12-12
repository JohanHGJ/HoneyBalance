import { Component, signal, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EmpresaConfigService, NegocioConfig, MonedaConfig } from '../../services/empresa-config.service';

type ConfigTab = 'negocio' | 'moneda';

interface NavTab {
  key: ConfigTab;
  label: string;
  icon: string;
}

const TABS: NavTab[] = [
  {
    key: 'negocio',
    label: 'Mi Negocio',
    icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4',
  },
  {
    key: 'moneda',
    label: 'Moneda y Formato',
    icon: 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
];

const MONEDAS = [
  { code: 'MXN', label: 'Peso mexicano (MXN)' },
  { code: 'COP', label: 'Peso colombiano (COP)' },
  { code: 'USD', label: 'Dólar estadounidense (USD)' },
  { code: 'EUR', label: 'Euro (EUR)' },
  { code: 'ARS', label: 'Peso argentino (ARS)' },
];

@Component({
  selector: 'app-empresa-configuracion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './empresa-configuracion.component.html',
  styleUrl: './empresa-configuracion.component.scss',
})
export class EmpresaConfiguracionComponent implements OnInit {
  readonly cfgSvc = inject(EmpresaConfigService);

  readonly tabs = TABS;
  readonly monedas = MONEDAS;

  tabActivo = signal<ConfigTab>('negocio');
  guardadoExito = signal(false);

  // Copia local del formulario (borrador hasta que el usuario guarda)
  negocio: NegocioConfig = { nombre: '', tipo: 'SAS', rfc: '', pais: 'Colombia', ciudad: '', tel: '', web: '', correo: '', desc: '' };
  monedaSel = 'COP';
  localeSel = 'es-CO';
  showCents = false;
  showSymbol = true;

  ngOnInit(): void {
    // Precargar formulario desde el servicio (fuente única de verdad)
    const n = this.cfgSvc.negocio();
    this.negocio = { ...n };

    const m = this.cfgSvc.moneda();
    this.monedaSel = m.monedaSel;
    this.localeSel = m.localeSel;
    this.showCents = m.showCents;
    this.showSymbol = m.showSymbol;
  }

  guardarNegocio(): void {
    this.cfgSvc.updateNegocio({ ...this.negocio });
    this.mostrarExito();
  }

  guardarMoneda(): void {
    this.cfgSvc.updateMoneda({
      monedaSel: this.monedaSel,
      localeSel: this.localeSel,
      showCents: this.showCents,
      showSymbol: this.showSymbol,
    });
    this.mostrarExito();
  }

  previewMonto(): string {
    if (this.showSymbol) {
      return new Intl.NumberFormat(this.localeSel, {
        style: 'currency',
        currency: this.monedaSel,
        minimumFractionDigits: this.showCents ? 2 : 0,
        maximumFractionDigits: this.showCents ? 2 : 0,
      }).format(1250000);
    }
    return new Intl.NumberFormat(this.localeSel, {
      style: 'decimal',
      minimumFractionDigits: this.showCents ? 2 : 0,
      maximumFractionDigits: this.showCents ? 2 : 0,
    }).format(1250000);
  }

  private mostrarExito(): void {
    this.guardadoExito.set(true);
    setTimeout(() => this.guardadoExito.set(false), 2000);
  }
}
