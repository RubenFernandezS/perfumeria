import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

/** El frasco de la marca, del color del texto que lo rodea. */
@Component({
  selector: 'app-logo',
  template: `<svg aria-hidden="true" [attr.height]="alto" viewBox="0 0 48 56" fill="currentColor">
    <rect x="16" y="1" width="16" height="11" rx="2" />
    <rect x="20" y="13.5" width="8" height="4" />
    <path fill-rule="evenodd" d="M11 19h26a7 7 0 0 1 7 7v22a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7V26a7 7 0 0 1 7-7zm0 4a3 3 0 0 0-3 3v9c5-4 10-4 16 0s11 4 16 0v-9a3 3 0 0 0-3-3z" />
  </svg>`,
  styles: [':host { display: flex; flex: none }'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class LogoComponent {
  @Input() alto = 44;
}
