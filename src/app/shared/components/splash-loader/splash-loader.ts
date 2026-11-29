import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { APP_ENVIRONMENT } from '../../../core/config/catalog.tokens';

@Component({
  selector: 'app-splash-loader',
  template: `
    @if (mounted()) {
      <div
        class="splash-overlay"
        [class.is-fading]="fading()"
        role="status"
        aria-live="polite"
        [attr.aria-label]="'Cargando ' + env.company.name"
      >
        <div class="splash-content">
          <div class="splash-logo" aria-hidden="true">EX</div>
          <p class="splash-name">{{ env.company.name }}</p>
          <p class="splash-since">Desde {{ env.company.foundedYear }}</p>
          <div class="splash-bar" aria-hidden="true">
            <span class="splash-bar-fill"></span>
          </div>
        </div>
      </div>
    }
  `,
  styles: `
    .splash-overlay {
      position: fixed;
      inset: 0;
      z-index: 9999;
      display: grid;
      place-items: center;
      padding: 1.5rem;
      background: radial-gradient(circle at 50% 35%, #2656b3 0%, #1c438e 58%, #10244d 100%);
      color: #ffffff;
      opacity: 1;
      transition: opacity 0.65s cubic-bezier(0.22, 1, 0.36, 1), visibility 0.65s ease;
    }

    .splash-overlay.is-fading {
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
    }

    .splash-content {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 0.7rem;
      animation: splashRise 0.65s cubic-bezier(0.22, 1, 0.36, 1) both;
    }

    .splash-logo {
      display: grid;
      place-items: center;
      width: clamp(4.25rem, 16vw, 5.25rem);
      height: clamp(4.25rem, 16vw, 5.25rem);
      border: 2px solid #edad2f;
      background: rgba(237, 173, 47, 0.14);
      font-family: var(--font-display);
      font-size: clamp(1.85rem, 6vw, 2.3rem);
      font-weight: 600;
      letter-spacing: 0.1em;
      color: #f6d697;
      box-shadow: 0 0 32px rgba(237, 173, 47, 0.25);
    }

    .splash-name {
      margin: 0.25rem 0 0;
      font-family: var(--font-display);
      font-size: clamp(2.2rem, 8vw, 3.2rem);
      font-weight: 600;
      letter-spacing: 0.04em;
      line-height: 1.05;
      color: #ffffff;
    }

    .splash-since {
      margin: 0;
      font-size: clamp(0.72rem, 2.5vw, 0.84rem);
      font-weight: 600;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #c1d4fa;
    }

    .splash-bar {
      width: min(11rem, 52vw);
      height: 2px;
      margin-top: 0.85rem;
      background: rgba(193, 212, 250, 0.25);
      overflow: hidden;
    }

    .splash-bar-fill {
      display: block;
      width: 100%;
      height: 100%;
      background: linear-gradient(90deg, #edad2f, #f6d697);
      transform-origin: left;
      animation: splashProgress 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }

    @keyframes splashRise {
      from {
        opacity: 0;
        transform: translateY(14px) scale(0.96);
      }
      to {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    @keyframes splashProgress {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplashLoaderComponent implements OnInit {
  protected readonly env = inject(APP_ENVIRONMENT);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly mounted = signal<boolean>(true);
  protected readonly fading = signal<boolean>(false);

  ngOnInit(): void {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const holdMs = prefersReducedMotion ? 250 : 1100;
    const unmountDelayMs = prefersReducedMotion ? 400 : 1780;

    const fadeTimer = setTimeout(() => {
      this.fading.set(true);
    }, holdMs);

    const removeTimer = setTimeout(() => {
      this.mounted.set(false);
    }, unmountDelayMs);

    this.destroyRef.onDestroy(() => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    });
  }
}
