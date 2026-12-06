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
        const content = cell.firstElementChild || cell;
        const cta = content?.querySelector('p:last-child a');
        const ctaWrapper = cta?.closest('p');
        const textElements = [...(content?.children || [])]
          .filter((element) => !ctaWrapper || !element.contains(ctaWrapper));

        const [eyebrow, heading, ...description] = textElements;
        eyebrow?.classList.add('columns-eyebrow');
        heading?.classList.add('columns-heading');
        description.forEach((element) => element.classList.add('columns-description'));

        if (cta) {
          cta.classList.add('button', 'primary', 'columns-cta');
          ctaWrapper?.classList.add('button-wrapper', 'columns-cta-wrapper');
        }
      }
    });

    grid.append(card);
  });

  block.replaceChildren(grid);
}
