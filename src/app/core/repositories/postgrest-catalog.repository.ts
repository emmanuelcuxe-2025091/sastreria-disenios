import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, timeout } from 'rxjs';
import { APP_ENVIRONMENT } from '../config/catalog.tokens';
import { CompanyMilestone, Garment } from '../models/catalog.models';
import { isSafeSlug } from '../security/input-sanitizer';
import { CatalogRepository } from './catalog.repository';
import { LocalCatalogRepository } from './local-catalog.repository';

const REQUEST_TIMEOUT_MS = 8_000;

/**
 * PostgREST-backed implementation of CatalogRepository.
 * Targets read-only views in PostgreSQL's exposed `api` schema:
 *   - GET /catalog_garments
 *   - GET /company_milestones
 *
 * Validates slugs against operator injection, applies request timeouts, and
 * gracefully falls back to LocalCatalogRepository if PostgREST is unavailable.
 */
@Injectable({ providedIn: 'root' })
export class PostgrestCatalogRepository implements CatalogRepository {
  readonly sourceName = 'postgrest' as const;

  private readonly http = inject(HttpClient);
  private readonly env = inject(APP_ENVIRONMENT);
  private readonly fallback = inject(LocalCatalogRepository);

  private get baseUrl(): string {
    return this.env.postgrestBaseUrl.replace(/\/+$/, '');
  }

  getGarments(): Observable<readonly Garment[]> {
    const params = new HttpParams()
      .set('select', '*')
      .set('order', 'year.desc,name.asc');

    return this.http
      .get<readonly Garment[]>(`${this.baseUrl}/catalog_garments`, { params })
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        catchError(() => this.fallback.getGarments()),
      );
  }

  getGarmentBySlug(slug: string): Observable<Garment | null> {
    if (!isSafeSlug(slug)) {
      return of(null);
    }

    const params = new HttpParams()
      .set('select', '*')
      .set('slug', `eq.${slug}`)
      .set('limit', '1');

    return this.http
      .get<readonly Garment[]>(`${this.baseUrl}/catalog_garments`, { params })
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        map((rows) => rows[0] ?? null),
        catchError(() => this.fallback.getGarmentBySlug(slug)),
      );
  }

  getMilestones(): Observable<readonly CompanyMilestone[]> {
    const params = new HttpParams()
      .set('select', '*')
      .set('order', 'sortOrder.asc');

    return this.http
      .get<readonly CompanyMilestone[]>(`${this.baseUrl}/company_milestones`, { params })
      .pipe(
        timeout(REQUEST_TIMEOUT_MS),
        catchError(() => this.fallback.getMilestones()),
      );
  }
}
