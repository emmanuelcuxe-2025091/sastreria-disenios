import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { SplashLoaderComponent } from './splash-loader';

describe('SplashLoaderComponent', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('displays the EX logo, company name Expert, and Desde 2014, then fades out and unmounts', async () => {
    await TestBed.configureTestingModule({
      imports: [SplashLoaderComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(SplashLoaderComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.splash-logo')?.textContent?.trim()).toBe('EX');
    expect(el.querySelector('.splash-name')?.textContent?.trim()).toBe('Expert');
    expect(el.querySelector('.splash-since')?.textContent?.trim()).toBe('Desde 2014');

    vi.advanceTimersByTime(1150);
    fixture.detectChanges();
    expect(el.querySelector('.splash-overlay')?.classList.contains('is-fading')).toBe(true);

    vi.advanceTimersByTime(700);
    fixture.detectChanges();
    expect(el.querySelector('.splash-overlay')).toBeNull();
  });
});
