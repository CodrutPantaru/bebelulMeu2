import { Directive, HostListener } from '@angular/core';

@Directive({
  selector: 'input[inputmode="decimal"]',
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
    const cursorPosition = input.selectionStart || 0;

    // First, normalize comma to dot for standard number input
    if (value.includes(',')) {
      const commaIndex = value.indexOf(',');
      
      // Handle European format like "1.234,56"
      const parts = value.split('.');
      if (parts.length === 2) {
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
    let finalValue = cleaned;
    const decimalCount = (cleaned.match(/\./g) || []).length;
    if (decimalCount > 1) {
      const parts = cleaned.split('.');
      finalValue = parts[0] + '.' + parts.slice(1).join('');
    }
    
    // Ensure only one minus sign at the beginning
    if (finalValue.match(/\-/g) && finalValue.match(/\-/g)!.length > 1) {
      finalValue = finalValue.replace(/\-+/g, '');
      const firstDigit = finalValue.search(/[0-9]/);
      if (firstDigit !== -1) {
        finalValue = '-' + finalValue;
      }
    }
    
    // Only update if value actually changed
    if (finalValue !== input.value) {
      input.value = finalValue;
      // Try to restore cursor position
      if (cursorPosition <= finalValue.length) {
        setTimeout(() => input.setSelectionRange(cursorPosition, cursorPosition), 0);
      }
    }
  }
}
