import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
  selector: 'input[type="number"][appSelectOnFocus]',
  standalone: true
})
export class SelectOnFocusDirective {
  constructor(private el: ElementRef<HTMLInputElement>) {}

  @HostListener('focus')
  onFocus() {
    // Use microtask to ensure selection after native focus handling
    setTimeout(() => this.el.nativeElement.select(), 0);
  }

  @HostListener('mouseup', ['$event'])
  onMouseUp(event: MouseEvent) {
    // Prevent mouseup from clearing the selection created on focus
    event.preventDefault();
  }
}
