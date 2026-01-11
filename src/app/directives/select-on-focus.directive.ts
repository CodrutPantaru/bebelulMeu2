import { Directive, ElementRef, HostListener } from '@angular/core';

@Directive({
  selector: '[appSelectOnFocus]',
  standalone: true
})
export class SelectOnFocusDirective {
  constructor(private el: ElementRef<HTMLInputElement>) {}

  @HostListener('focus')
  onFocus() {
    // Select all text when input receives focus
    this.el.nativeElement.select();
  }

  @HostListener('mouseup', ['$event'])
  onMouseUp(event: MouseEvent) {
    // Prevent default mouseup behavior which would clear selection
    event.preventDefault();
  }
}
