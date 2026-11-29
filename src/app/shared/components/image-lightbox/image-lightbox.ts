import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { GarmentImage } from '../../../core/models/catalog.models';

const MIN_SCALE = 1;
const MAX_SCALE = 3.5;
const DOUBLE_TAP_SCALE = 2.25;
const SWIPE_THRESHOLD_PX = 48;

@Component({
  selector: 'app-image-lightbox',
  host: {
    '(document:keydown.escape)': 'close()',
    '(document:keydown.arrowleft)': 'prev()',
    '(document:keydown.arrowright)': 'next()',
    '(document:mouseup)': 'onMouseUp()',
    '(document:mousemove)': 'onMouseMove($event)',
  },
  template: `
    <div
      class="lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Visor de imágenes a pantalla completa"
      (click)="onBackdropClick($event)"
    >
      <header class="lightbox-top" (click)="$event.stopPropagation()">
        <span class="lightbox-counter" aria-live="polite">
          {{ activeIndex() + 1 }} / {{ images().length }}
        </span>

        <div class="lightbox-tools">
          <button
            type="button"
            class="tool-btn"
            [attr.aria-label]="isZoomed() ? 'Alejar imagen' : 'Acercar imagen'"
            (click)="toggleZoom()"
          >
            {{ isZoomed() ? '−' : '+' }}
          </button>
          <button
            type="button"
            class="tool-btn close-btn"
            aria-label="Cerrar visor"
            (click)="close()"
          >
            ✕
          </button>
        </div>
      </header>

      <div
        #stageRef
        class="lightbox-stage"
        (touchstart)="onTouchStart($event)"
        (touchmove)="onTouchMove($event)"
        (touchend)="onTouchEnd($event)"
        (touchcancel)="onTouchEnd($event)"
        (mousedown)="onMouseDown($event)"
        (dblclick)="toggleZoom()"
      >
        @if (hasMultiple()) {
          <button
            type="button"
            class="nav-btn nav-prev"
            aria-label="Imagen anterior"
            (click)="$event.stopPropagation(); prev()"
            (touchstart)="$event.stopPropagation()"
            (mousedown)="$event.stopPropagation()"
          >
            ‹
          </button>
        }

        @if (currentImage(); as img) {
          <div class="stage-frame" (click)="$event.stopPropagation()">
            <img
              #imageRef
              [src]="img.url"
              [alt]="img.alt"
              class="stage-img"
              [class.is-zoomed]="isZoomed()"
              [class.is-dragging]="isDragging()"
              [style.transform]="imageTransform()"
              draggable="false"
            />
          </div>
        }

        @if (hasMultiple()) {
          <button
            type="button"
            class="nav-btn nav-next"
            aria-label="Siguiente imagen"
            (click)="$event.stopPropagation(); next()"
            (touchstart)="$event.stopPropagation()"
            (mousedown)="$event.stopPropagation()"
          >
            ›
          </button>
        }
      </div>

      <footer class="lightbox-bottom" (click)="$event.stopPropagation()">
        @if (currentImage()?.caption; as caption) {
          <p class="lightbox-caption">{{ caption }}</p>
        }

        @if (hasMultiple()) {
          <div class="lightbox-strip" role="group" aria-label="Miniaturas">
            @for (img of images(); track i; let i = $index) {
              <button
                type="button"
                class="strip-thumb"
                [class.is-active]="activeIndex() === i"
                [attr.aria-label]="'Ir a fotografía ' + (i + 1)"
                (click)="goTo(i)"
              >
                <img [src]="img.url" [alt]="img.alt" />
              </button>
            }
          </div>
        }
      </footer>
    </div>
  `,
  styles: `
    .lightbox-overlay {
      position: fixed;
      inset: 0;
      z-index: 1200;
      display: grid;
      grid-template-rows: auto 1fr auto;
      background: rgba(8, 16, 34, 0.96);
      color: #ffffff;
      overscroll-behavior: none;
      touch-action: none;
      padding-top: env(safe-area-inset-top, 0);
      padding-bottom: env(safe-area-inset-bottom, 0);
      animation: lightboxFade 0.2s ease-out;
    }

    .lightbox-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0.75rem clamp(0.85rem, 3vw, 1.5rem);
      background: linear-gradient(180deg, rgba(8, 16, 34, 0.85), transparent);
      z-index: 2;
    }

    .lightbox-counter {
      font-size: 0.85rem;
      font-weight: 600;
      letter-spacing: 0.14em;
      color: #c1d4fa;
    }

    .lightbox-tools {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .tool-btn {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: 1px solid rgba(193, 212, 250, 0.3);
      border-radius: 999px;
      background: rgba(28, 67, 142, 0.55);
      color: #ffffff;
      font-size: 1.25rem;
      cursor: pointer;
      touch-action: manipulation;
    }

    .close-btn {
      font-size: 1rem;
    }

    .lightbox-stage {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      min-height: 0;
      touch-action: none;
      user-select: none;
      -webkit-user-select: none;
    }

    .stage-frame {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 100%;
      height: 100%;
      padding: 0.5rem clamp(0.5rem, 4vw, 4.5rem);
      touch-action: none;
    }

    .stage-img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
      cursor: zoom-in;
      touch-action: none;
    }

    .stage-img.is-zoomed {
      cursor: grab;
    }

    .stage-img.is-dragging {
      cursor: grabbing;
      transition: none;
    }

    .nav-btn {
      position: absolute;
      top: 50%;
      transform: translateY(-50%);
      z-index: 3;
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      border: 1px solid rgba(193, 212, 250, 0.32);
      border-radius: 999px;
      background: rgba(16, 36, 77, 0.72);
      color: #ffffff;
      font-size: 1.75rem;
      line-height: 1;
      cursor: pointer;
      touch-action: manipulation;
    }

    .nav-prev {
      left: clamp(0.5rem, 2.5vw, 1.25rem);
    }

    .nav-next {
      right: clamp(0.5rem, 2.5vw, 1.25rem);
    }

    .lightbox-bottom {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.6rem;
      padding: 0.65rem clamp(0.85rem, 3vw, 1.5rem) 1rem;
      background: linear-gradient(0deg, rgba(8, 16, 34, 0.92), transparent);
      z-index: 2;
    }

    .lightbox-caption {
      margin: 0;
      font-size: 0.84rem;
      color: #e4ecfc;
      text-align: center;
      max-width: 56ch;
    }

    .lightbox-strip {
      display: flex;
      gap: 0.5rem;
      max-width: 100%;
      overflow-x: auto;
      padding: 0.2rem 0.1rem;
      touch-action: pan-x;
      -webkit-overflow-scrolling: touch;
    }

    .strip-thumb {
      flex-shrink: 0;
      width: 48px;
      height: 60px;
      padding: 2px;
      border: 2px solid transparent;
      background: rgba(255, 255, 255, 0.08);
      opacity: 0.58;
      cursor: pointer;
      transition: opacity 0.18s ease, border-color 0.18s ease;
    }

    .strip-thumb.is-active {
      border-color: #edad2f;
      opacity: 1;
    }

    .strip-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    @keyframes lightboxFade {
      from {
        opacity: 0;
      }
      to {
        opacity: 1;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageLightboxComponent {
  private readonly destroyRef = inject(DestroyRef);

  private readonly stageRef = viewChild<ElementRef<HTMLElement>>('stageRef');
  private readonly imageRef = viewChild<ElementRef<HTMLImageElement>>('imageRef');

  readonly images = input.required<readonly GarmentImage[]>();
  readonly initialIndex = input<number>(0);

  readonly closed = output<void>();
  readonly indexChange = output<number>();

  protected readonly activeIndex = signal<number>(0);
  protected readonly scale = signal<number>(MIN_SCALE);
  protected readonly offsetX = signal<number>(0);
  protected readonly offsetY = signal<number>(0);
  protected readonly isDragging = signal<boolean>(false);

  protected readonly isZoomed = computed(() => this.scale() > MIN_SCALE + 0.05);
  protected readonly hasMultiple = computed(() => this.images().length > 1);
  protected readonly currentImage = computed(() => {
    const list = this.images();
    return list[this.activeIndex()] ?? list[0] ?? null;
  });

  protected readonly imageTransform = computed(
    () => `translate3d(${this.offsetX()}px, ${this.offsetY()}px, 0) scale(${this.scale()})`,
  );

  // Gesture state (touch + mouse pan)
  private dragStartX = 0;
  private dragStartY = 0;
  private panOriginX = 0;
  private panOriginY = 0;
  private pinchStartDistance = 0;
  private pinchStartScale = MIN_SCALE;
  private lastTapTime = 0;
  private isSwiping = false;
  private isMousePanning = false;

  constructor() {
    effect(() => {
      const len = this.images().length;
      const requested = this.initialIndex();
      const clamped = len > 0 ? Math.max(0, Math.min(requested, len - 1)) : 0;
      this.activeIndex.set(clamped);
      this.resetZoom();
    });

    if (typeof document !== 'undefined') {
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      this.destroyRef.onDestroy(() => {
        document.body.style.overflow = previousOverflow;
      });
    }
  }

  protected close(): void {
    this.closed.emit();
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  protected next(): void {
    const len = this.images().length;
    if (len <= 1) return;
    this.goTo((this.activeIndex() + 1) % len);
  }

  protected prev(): void {
    const len = this.images().length;
    if (len <= 1) return;
    this.goTo((this.activeIndex() - 1 + len) % len);
  }

  protected goTo(index: number): void {
    const len = this.images().length;
    if (index < 0 || index >= len) return;
    this.activeIndex.set(index);
    this.indexChange.emit(index);
    this.resetZoom();
  }

  protected toggleZoom(): void {
    if (this.isZoomed()) {
      this.resetZoom();
    } else {
      this.scale.set(DOUBLE_TAP_SCALE);
      this.offsetX.set(0);
      this.offsetY.set(0);
    }
  }

  protected onTouchStart(event: TouchEvent): void {
    if (event.touches.length === 2) {
      this.isSwiping = false;
      this.isDragging.set(true);
      this.pinchStartDistance = this.getTouchDistance(event.touches[0], event.touches[1]);
      this.pinchStartScale = this.scale();
      return;
    }

    if (event.touches.length === 1) {
      const touch = event.touches[0];
      const now = Date.now();
      if (now - this.lastTapTime < 280) {
        this.toggleZoom();
        this.lastTapTime = 0;
        this.isSwiping = false;
        this.isDragging.set(false);
        return;
      }
      this.lastTapTime = now;
      this.dragStartX = touch.clientX;
      this.dragStartY = touch.clientY;
      this.panOriginX = this.offsetX();
      this.panOriginY = this.offsetY();
      this.isSwiping = !this.isZoomed();
      this.isDragging.set(this.isZoomed());
    }
  }

  protected onTouchMove(event: TouchEvent): void {
    if (event.touches.length === 2 && this.pinchStartDistance > 0) {
      event.preventDefault();
      const distance = this.getTouchDistance(event.touches[0], event.touches[1]);
      const nextScale = Math.max(
        MIN_SCALE,
        Math.min(MAX_SCALE, this.pinchStartScale * (distance / this.pinchStartDistance)),
      );
      this.scale.set(nextScale);
      if (nextScale <= MIN_SCALE + 0.05) {
        this.offsetX.set(0);
        this.offsetY.set(0);
      } else {
        this.applyClampedPan(this.offsetX(), this.offsetY(), nextScale);
      }
      return;
    }

    if (event.touches.length === 1 && this.isZoomed()) {
      event.preventDefault();
      const touch = event.touches[0];
      this.applyClampedPan(
        this.panOriginX + (touch.clientX - this.dragStartX),
        this.panOriginY + (touch.clientY - this.dragStartY),
        this.scale(),
      );
    }
  }

  protected onTouchEnd(event: TouchEvent): void {
    if (event.touches.length < 2) {
      this.pinchStartDistance = 0;
    }

    if (this.isSwiping && event.changedTouches.length === 1 && !this.isZoomed()) {
      const touch = event.changedTouches[0];
      const dx = touch.clientX - this.dragStartX;
      const dy = touch.clientY - this.dragStartY;

      if (Math.abs(dx) > SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          this.next();
        } else {
          this.prev();
        }
      }
    }

    this.isSwiping = false;
    this.isDragging.set(false);
    if (this.scale() < MIN_SCALE + 0.05) {
      this.resetZoom();
    }
  }

  protected onMouseDown(event: MouseEvent): void {
    if (!this.isZoomed() || event.button !== 0) return;
    event.preventDefault();
    this.isMousePanning = true;
    this.isDragging.set(true);
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.panOriginX = this.offsetX();
    this.panOriginY = this.offsetY();
  }

  protected onMouseMove(event: MouseEvent): void {
    if (!this.isMousePanning || !this.isZoomed()) return;
    event.preventDefault();
    this.applyClampedPan(
      this.panOriginX + (event.clientX - this.dragStartX),
      this.panOriginY + (event.clientY - this.dragStartY),
      this.scale(),
    );
  }

  protected onMouseUp(): void {
    if (!this.isMousePanning) return;
    this.isMousePanning = false;
    this.isDragging.set(false);
  }

  private applyClampedPan(nextX: number, nextY: number, currentScale: number): void {
    const { maxX, maxY } = this.computePanBounds(currentScale);
    this.offsetX.set(Math.max(-maxX, Math.min(maxX, nextX)));
    this.offsetY.set(Math.max(-maxY, Math.min(maxY, nextY)));
  }

  private computePanBounds(currentScale: number): { maxX: number; maxY: number } {
    const imgEl = this.imageRef()?.nativeElement;
    const stageEl = this.stageRef()?.nativeElement;

    const imgW = imgEl?.clientWidth || 0;
    const imgH = imgEl?.clientHeight || 0;
    const stageW = stageEl?.clientWidth || 0;
    const stageH = stageEl?.clientHeight || 0;

    if (imgW > 0 && imgH > 0 && stageW > 0 && stageH > 0) {
      const overflowX = Math.max(0, (imgW * currentScale - stageW) / 2);
      const overflowY = Math.max(0, (imgH * currentScale - stageH) / 2);
      // Always allow smooth vertical & horizontal exploration even when slightly zoomed
      return {
        maxX: Math.max(overflowX + 24, (imgW * (currentScale - 1)) / 2),
        maxY: Math.max(overflowY + 24, (imgH * (currentScale - 1)) / 2),
      };
    }

    const fallback = 320 * Math.max(0, currentScale - 1);
    return { maxX: fallback, maxY: fallback };
  }

  private resetZoom(): void {
    this.scale.set(MIN_SCALE);
    this.offsetX.set(0);
    this.offsetY.set(0);
    this.isDragging.set(false);
    this.isMousePanning = false;
  }

  private getTouchDistance(a: Touch, b: Touch): number {
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
}
