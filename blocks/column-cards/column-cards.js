import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const grid = document.createElement('div');
  grid.className = 'column-cards-grid';

  [...block.children].forEach((row) => {
    const card = document.createElement('article');
    card.className = 'column-cards-card';
    moveInstrumentation(row, card);

    while (row.firstElementChild) card.append(row.firstElementChild);

    [...card.children].forEach((cell) => {
      if (cell.querySelector('picture')) {
        cell.classList.add('column-cards-image');
      } else {
        cell.classList.add('column-cards-content');
        const cta = cell.querySelector('p:last-child a');
        if (cta) cta.classList.add('column-cards-cta');
      }
    });

    grid.append(card);
  });

  block.replaceChildren(grid);
}
