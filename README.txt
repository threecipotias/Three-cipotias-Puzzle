# Three Cipotias – Puzzle (Canvas v2)

## Novedades
- **Estados**: Menú, Tutorial, Juego, Pausa y Game Over (con overlays).
- **Power-ups**:
  - **Chip Dorado**: aparece después de un Tetris (4 líneas). Es una pieza O dorada; al bloquear, limpia la fila donde cae y otorga +300×nivel.
  - **Bolsa Turbo**: probabilidad 25% al limpiar 2+ líneas. Dura 10 s, acelera la caída y añade **+20%** de puntuación.
- **HUD** con estado del juego y vista previa de la siguiente pieza.

## Ejecutar
1. Descomprime el ZIP.
2. Abre `index.html` en tu navegador.

## Controles
←/→ mover • ↑/X rotar • Z rotar inverso • ↓ soft drop • Espacio hard drop • C hold • P pausa.

## Personalización rápida
- Probabilidades/duración en `game.js` (buscar `pendingGold`, `turboTime`, `scoreMult`).
- Velocidad inicial y progresión: `drop` y `levelUp()`.
- Colores: objeto `COLORS`.

## Pendiente (si lo deseas)
- Sonidos/música y vibración.
- Guardar High Score en LocalStorage.
- Ajustar tamaños táctiles y añadir botones para Hold/Hard Drop dedicados en móvil.
