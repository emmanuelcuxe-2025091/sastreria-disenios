import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CATALOG_REPOSITORY } from '../../core/config/catalog.tokens';
import { LocalCatalogRepository } from '../../core/repositories/local-catalog.repository';
import { CatalogStateService } from '../../core/services/catalog-state.service';
import { GarmentDetailPageComponent } from './garment-detail-page';

describe('GarmentDetailPageComponent', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GarmentDetailPageComponent],
      providers: [
        provideRouter([{ path: '**', component: GarmentDetailPageComponent }]),
        { provide: CATALOG_REPOSITORY, useClass: LocalCatalogRepository },
      ],
    }).compileComponents();

    const catalog = TestBed.inject(CatalogStateService);
    await catalog.ensureLoaded();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('asks for confirmation before deleting a garment and deletes only when confirmed', async () => {
    const fixture = TestBed.createComponent(GarmentDetailPageComponent);
    const catalog = TestBed.inject(CatalogStateService);
    const router = TestBed.inject(Router);
    let navigatedToHome = false;
    const origNavigate = router.navigate.bind(router);
    router.navigate = (commands) => {
      if (commands[0] === '/') navigatedToHome = true;
      return origNavigate(commands);
    };

    fixture.componentRef.setInput('slug', 'traje-cruzado-azul-medianoche');
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const deleteBtn = el.querySelector('.btn-danger-outline') as HTMLButtonElement;
    expect(deleteBtn).toBeTruthy();

    // Open confirmation modal and cancel -> garment remains
    deleteBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeTruthy();

    const cancelBtn = el.querySelector('[role="dialog"] .btn-outline') as HTMLButtonElement;
    cancelBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    expect(catalog.getGarmentBySlug('traje-cruzado-azul-medianoche')).not.toBeNull();

    // Open confirmation modal and confirm -> garment is deleted and navigates home
    deleteBtn.click();
    fixture.detectChanges();
    const confirmBtn = el.querySelector('[role="dialog"] .btn-danger') as HTMLButtonElement;
    confirmBtn.click();
    fixture.detectChanges();

    expect(catalog.getGarmentBySlug('traje-cruzado-azul-medianoche')).toBeNull();
    expect(navigatedToHome).toBe(true);
  });
});
