import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const grid = document.createElement('div');
  grid.className = 'columns-grid';

  [...block.children].forEach((row) => {
    const card = document.createElement('article');
    card.className = 'columns-card';
    moveInstrumentation(row, card);

    while (row.firstElementChild) card.append(row.firstElementChild);

    [...card.children].forEach((cell) => {
      if (cell.querySelector('picture')) {
        cell.classList.add('columns-image');
      } else {
        cell.classList.add('columns-content');
        const cta = cell.querySelector('p:last-child a');
        if (cta) cta.classList.add('columns-cta');
      }
    });

    grid.append(card);
  });

  block.replaceChildren(grid);
}
