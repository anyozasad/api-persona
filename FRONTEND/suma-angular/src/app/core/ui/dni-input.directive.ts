import { Directive, ElementRef, HostListener, OnDestroy } from '@angular/core';

/** El registro y la recuperación comparten el mismo campo de texto para preservar los ceros iniciales. */
@Directive({selector: 'input[appDni]', standalone: true})
export class DniInputDirective implements OnDestroy {
  private readonly campo: HTMLInputElement;

  constructor(elemento: ElementRef<HTMLInputElement>) {
    this.campo = elemento.nativeElement;
    // Limpiar antes de que ngModel lea el valor, incluso al escribir desde un teclado móvil.
    this.campo.addEventListener('input', this.normalizar, true);
  }

  ngOnDestroy(): void {
    this.campo.removeEventListener('input', this.normalizar, true);
  }

  private readonly normalizar = (): void => {
    const campo = this.campo;
    const valor = campo.value;
    const limpio = valor.replace(/[^0-9]/g, '').slice(0, 8);
    if (valor === limpio) return;
    const posicion = valor.slice(0, campo.selectionStart ?? valor.length).replace(/[^0-9]/g, '').length;
    campo.value = limpio;
    campo.setSelectionRange(posicion, posicion);
  };

  @HostListener('paste', ['$event'])
  pegar(evento: ClipboardEvent): void {
    if (!evento.clipboardData) return;
    // Quitar los separadores antes de que maxlength recorte un DNI pegado con espacios.
    evento.preventDefault();
    const campo = this.campo;
    const inicio = campo.selectionStart ?? campo.value.length;
    const fin = campo.selectionEnd ?? inicio;
    const disponibles = 8 - campo.value.length + fin - inicio;
    const digitos = evento.clipboardData.getData('text/plain').replace(/[^0-9]/g, '').slice(0, disponibles);
    if (!digitos) return;
    campo.setRangeText(digitos, inicio, fin, 'end');
    campo.dispatchEvent(new Event('input', {bubbles: true}));
  }
}
