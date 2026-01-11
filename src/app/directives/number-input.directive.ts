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
    
    // Allow decimal point (.) and comma (,) - both are valid decimal separators
    if (key === '.' || key === ',') {
      const input = event.target as HTMLInputElement;
      const value = input.value;
      // Allow if there's no decimal separator yet
      if (!value.includes('.') && !value.includes(',')) {
        return;
      }
      // If there's already a separator, prevent adding another
      event.preventDefault();
      return;
    }
    
    // Block all other keys
    event.preventDefault();
  }

  @HostListener('input', ['$event'])
  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Normalize comma to dot for standard number input
    if (value.includes(',')) {
      // Count decimals to handle cases like "1.234,56"
      const parts = value.split('.');
      if (parts.length === 2) {
        // Format like "1.234,56" - European format
        const integerPart = parts[0] + parts[1].substring(0, parts[1].indexOf(','));
        const decimalPart = value.substring(value.indexOf(',') + 1);
        value = integerPart + '.' + decimalPart;
      } else {
        // Simple "12,34" format
        value = value.replace(',', '.');
      }
      input.value = value;
    }

    // Remove any characters that are not digits, decimal point, or minus
    const cleaned = value.replace(/[^0-9.\-]/g, '');
    
    // Ensure only one decimal point
    if ((cleaned.match(/\./g) || []).length > 1) {
      const parts = cleaned.split('.');
      input.value = parts[0] + '.' + parts.slice(1).join('');
    } else if (cleaned !== value) {
      input.value = cleaned;
    }
  }
}
