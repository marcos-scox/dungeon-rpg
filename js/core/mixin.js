/**
 * mixin(): instala em uma classe os métodos definidos em outros módulos, permitindo dividir classes grandes por sistema.
 */
export function mixin(target, ...sources) {
  for (const source of sources) Object.defineProperties(target.prototype, Object.getOwnPropertyDescriptors(source));
}
