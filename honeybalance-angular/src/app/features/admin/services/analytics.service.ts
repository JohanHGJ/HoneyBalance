import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface OverviewKpis {
  total_usuarios: number;
  usuarios_activos: number;
  contactos_sin_revisar: number;
}

export interface ChartPoint {
  label: string;
  count: number;
}

export interface AnaliticasKpis {
  mau: number;
  dau: number;
  churn_rate: number;
  avg_session_minutes: number;
}

export interface RetentionPoint {
  label: string;
  value: number;
}

export interface UsageSplit {
  personal: number;
  empresarial: number;
}

export interface ChurnedUser {
  user_id: number;
  nombre: string;
  email: string;
  ultima_actividad: string | null;
  dias_inactivo: number;
  criterio: string;
}

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private http = inject(HttpClient);
  private base = environment.analyticsBase;

  getOverviewKpis(): Observable<OverviewKpis> {
    return this.http.get<OverviewKpis>(`${this.base}/overview/kpis`);
  }

  getUserGrowth(months = 6): Observable<ChartPoint[]> {
    return this.http.get<ChartPoint[]>(`${this.base}/overview/user-growth`, {
      params: { months },
    });
  }

  getDailyActivity(days = 7): Observable<ChartPoint[]> {
    return this.http.get<ChartPoint[]>(`${this.base}/overview/daily-activity`, {
      params: { days },
    });
  }

  getAnaliticasKpis(): Observable<AnaliticasKpis> {
    return this.http.get<AnaliticasKpis>(`${this.base}/analiticas/kpis`);
  }

  getRetention(months = 12): Observable<RetentionPoint[]> {
    return this.http.get<RetentionPoint[]>(`${this.base}/analiticas/retention`, {
      params: { months },
    });
  }

  getUsageSplit(): Observable<UsageSplit> {
    return this.http.get<UsageSplit>(`${this.base}/analiticas/usage-split`);
  }

  getChurnDetail(inactivityDays = 30): Observable<ChurnedUser[]> {
    return this.http.get<ChurnedUser[]>(`${this.base}/analiticas/churn-detail`, {
      params: { inactivity_days: inactivityDays },
    });
  }
}
