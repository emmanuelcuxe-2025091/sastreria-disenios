import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './shared/components/header/header';
import { SplashLoaderComponent } from './shared/components/splash-loader/splash-loader';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, SplashLoaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
