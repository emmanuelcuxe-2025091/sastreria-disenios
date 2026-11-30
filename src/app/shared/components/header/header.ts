import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_ENVIRONMENT } from '../../../core/config/catalog.tokens';

interface NavItem {
  readonly label: string;
  readonly path: string;
  readonly exact: boolean;
}

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  protected readonly env = inject(APP_ENVIRONMENT);

  protected readonly navItems: readonly NavItem[] = [
    { label: 'Inicio', path: '/', exact: true },
  ];
}
