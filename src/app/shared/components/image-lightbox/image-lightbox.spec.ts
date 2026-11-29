import { TestBed } from '@angular/core/testing';
import { GarmentImage } from '../../../core/models/catalog.models';
import { ImageLightboxComponent } from './image-lightbox';

const MOCK_IMAGES: readonly GarmentImage[] = [
  { url: 'images/catalog/traje-cruzado-azul.jpg', alt: 'Foto 1', caption: 'Vista 1', isPrimary: true },
  { url: 'images/catalog/hero-atelier.jpg', alt: 'Foto 2', caption: 'Vista 2', isPrimary: false },
  { url: 'images/catalog/esmoquin-gala.jpg', alt: 'Foto 3', caption: 'Vista 3', isPrimary: false },
];

describe('ImageLightboxComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ImageLightboxComponent],
    }).compileComponents();
  });

  it('opens at the requested image index and navigates next/prev across all images', () => {
    const fixture = TestBed.createComponent(ImageLightboxComponent);
    fixture.componentRef.setInput('images', MOCK_IMAGES);
    fixture.componentRef.setInput('initialIndex', 1);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.lightbox-counter')?.textContent?.trim()).toBe('2 / 3');
    expect(el.querySelector('.lightbox-caption')?.textContent?.trim()).toBe('Vista 2');

    const nextBtn = el.querySelector('.nav-next') as HTMLButtonElement;
    nextBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('.lightbox-counter')?.textContent?.trim()).toBe('3 / 3');

    // Wraps cleanly back to 1 / 3
    nextBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('.lightbox-counter')?.textContent?.trim()).toBe('1 / 3');

    const prevBtn = el.querySelector('.nav-prev') as HTMLButtonElement;
    prevBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('.lightbox-counter')?.textContent?.trim()).toBe('3 / 3');
  });

  it('toggles zoom and emits closed when clicking the close button', () => {
    const fixture = TestBed.createComponent(ImageLightboxComponent);
    fixture.componentRef.setInput('images', MOCK_IMAGES);
    fixture.componentRef.setInput('initialIndex', 0);

    let closedCount = 0;
    fixture.componentInstance.closed.subscribe(() => closedCount++);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const zoomBtn = el.querySelector('.tool-btn') as HTMLButtonElement;
    const img = el.querySelector('.stage-img') as HTMLImageElement;

    expect(img.classList.contains('is-zoomed')).toBe(false);
    zoomBtn.click();
    fixture.detectChanges();
    expect(img.classList.contains('is-zoomed')).toBe(true);

    zoomBtn.click();
    fixture.detectChanges();
    expect(img.classList.contains('is-zoomed')).toBe(false);

    const closeBtn = el.querySelector('.close-btn') as HTMLButtonElement;
    closeBtn.click();
    expect(closedCount).toBe(1);
  });

  it('allows panning vertically (up and down) and horizontally when zoomed in', () => {
    const fixture = TestBed.createComponent(ImageLightboxComponent);
    fixture.componentRef.setInput('images', MOCK_IMAGES);
    fixture.componentRef.setInput('initialIndex', 0);
    fixture.detectChanges();

    const component = fixture.componentInstance as unknown as {
      toggleZoom(): void;
      onTouchStart(e: Partial<TouchEvent>): void;
      onTouchMove(e: Partial<TouchEvent>): void;
      onTouchEnd(e: Partial<TouchEvent>): void;
      offsetX(): number;
      offsetY(): number;
    };

    component.toggleZoom();
    fixture.detectChanges();

    const preventDefault = () => undefined;
    component.onTouchStart({
      touches: [{ clientX: 150, clientY: 300 } as Touch] as unknown as TouchList,
    });
    // Drag upward (negative Y) and left
    component.onTouchMove({
      preventDefault,
      touches: [{ clientX: 110, clientY: 160 } as Touch] as unknown as TouchList,
    });
    expect(component.offsetY()).toBeLessThan(0);
    expect(component.offsetX()).toBeLessThan(0);

    // Drag downward (positive Y)
    component.onTouchMove({
      preventDefault,
      touches: [{ clientX: 180, clientY: 440 } as Touch] as unknown as TouchList,
    });
    expect(component.offsetY()).toBeGreaterThan(0);
    expect(component.offsetX()).toBeGreaterThan(0);

    component.onTouchEnd({
      touches: [] as unknown as TouchList,
      changedTouches: [{ clientX: 180, clientY: 440 } as Touch] as unknown as TouchList,
    });
  });
});
