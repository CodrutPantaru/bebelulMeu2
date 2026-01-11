import { Directive, HostListener } from '@angular/core';

@Directive({
  selector: 'input[type="number"]',
  standalone: true
})
export class NumberInputDirective {

  @HostListener('keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const allowedKeys = ['Backspace', 'Delete', 'Tab', 'Escape', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
    const key = event.key;
    
    // Allow special keys
    if (allowedKeys.includes(key)) {
      return;
    }
    
    // Allow Ctrl/Cmd + A, C, V, X, Z
    if ((event.ctrlKey || event.metaKey) && ['a', 'c', 'v', 'x', 'z'].includes(key.toLowerCase())) {
      return;
    }
    
    // Allow digits 0-9
    if (/^[0-9]$/.test(key)) {
      return;
    }
    
    // Allow minus sign only at the beginning
    if (key === '-') {
      const input = event.target as HTMLInputElement;
      const value = input.value;
      const selectionStart = input.selectionStart || 0;
      // Allow minus only if input is empty or cursor is at the beginning and there's no minus yet
      if ((value.length === 0 || selectionStart === 0) && !value.includes('-')) {
        return;
      }
      event.preventDefault();
      return;
    }
    
    // Allow decimal point (.) and comma (,)
    if (key === '.' || key === ',') {
      const input = event.target as HTMLInputElement;
      const value = input.value;
      // Prevent multiple decimal separators
      if (value.includes('.') || value.includes(',')) {
        event.preventDefault();
        return;
      }
      return;
    }
    
    // Block all other keys
    event.preventDefault();
  }
}
