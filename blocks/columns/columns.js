import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const grid = document.createElement('div');
  grid.className = 'columns-grid';

  [...block.children].forEach((row) => {
    const card = document.createElement('article');
    card.className = 'columns-card';
    moveInstrumentation(row, card);

    while (row.firstElementChild) card.append(row.firstElementChild);

    const cells = [...card.children];
    const imageCell = cells.find((cell) => cell.querySelector('picture')) || cells[0];
    const imageIndex = cells.indexOf(imageCell);
    const imageAltCell = cells.length > 2 ? cells[imageIndex + 1] : null;
    const contentCell = cells.find((cell) => cell !== imageCell && cell !== imageAltCell);
    const image = imageCell?.querySelector('img');

    imageCell?.classList.add('columns-image');
    if (imageAltCell) {
      const altText = imageAltCell.textContent.trim();
      if (image) {
        if (altText) image.alt = altText;
        moveInstrumentation(imageAltCell, image);
      }
      imageAltCell.remove();
    }

    if (contentCell) {
      contentCell.classList.add('columns-content');
      const content = contentCell.firstElementChild || contentCell;
      const cta = content.querySelector('p:last-child a');
      const ctaWrapper = cta?.closest('p');
      const textElements = [...content.children]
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

    grid.append(card);
  });

  block.replaceChildren(grid);
}
