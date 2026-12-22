# As Aventuras de Praxedes em Busca do Bigode

Plataforma 2,5D para navegador, com React Three Fiber e áudio sintetizado. Requer WebGL 2.

- `npm ci` e `npm run dev` para desenvolver com Vite.
- `npm test` verifica o percurso até a vitória com comandos simulados.
- `npm run build` gera `dist/index.html` com jogo e recursos embutidos. Pode ser aberto direto no navegador ou servido em hospedagem estática.

**Controles:** A/D ou setas para correr, espaço para pular e disparar o estilingue, X ou Shift para arrancada, turbo ou chute, S para mergulhar, Esc para pausar e M para o som. Em telas sensíveis ao toque, use os botões do jogo.

A simulação em `src/game.js` usa passos fixos de 1/120 s. A câmera e o personagem ficam em `src/Stage.jsx`, a geometria procedural em `src/art.js` e a trilha em `src/audio.js`.
