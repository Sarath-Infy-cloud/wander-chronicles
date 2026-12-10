import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  const rows = [...block.children];
  if (rows.length === 1) block.classList.add('columns-feature');
  if (rows.length === 3) block.classList.add('columns-showcase');

  const section = block.closest('.section');
  const hasSectionHeading = [...(section?.children || [])].some((child) => (
    child.classList.contains('default-content-wrapper') && child.querySelector('h2')
  ));
  const cardHeadingTag = hasSectionHeading ? 'h3' : 'h2';
  const grid = document.createElement('div');
  grid.className = 'columns-grid';

  rows.forEach((row) => {
    const card = document.createElement('article');
    card.className = 'columns-card';
    moveInstrumentation(row, card);

    while (row.firstElementChild) card.append(row.firstElementChild);

    const cells = [...card.children];
    const imageCell = cells.find((cell) => cell.querySelector('picture, img'));
    const imageAltCell = imageCell && cells.length > 2
      ? cells[cells.indexOf(imageCell) + 1]
      : null;
    const contentCell = cells.find((cell) => cell !== imageCell
      && cell !== imageAltCell
      && (cell.textContent.trim() || cell.querySelector('a, h1, h2, h3, h4, h5, h6, p')));
    const image = imageCell?.querySelector('img');

    if (imageCell) {
      imageCell.classList.add('columns-image');
      card.classList.add('columns-card-has-image');
    }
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
      const content = document.createElement('div');
      content.className = 'columns-content-inner';
      while (contentCell.firstChild) content.append(contentCell.firstChild);
      contentCell.append(content);

      const paragraphs = [...content.querySelectorAll('p')];
      const links = [...content.querySelectorAll('a')];
      const cta = links[links.length - 1];
      let ctaWrapper = cta?.closest('p');

      if (cta) {
        const ctaIndex = paragraphs.indexOf(ctaWrapper);
        const ctaLabel = ctaWrapper
          ? paragraphs.slice(ctaIndex + 1)
            .find((paragraph) => !paragraph.querySelector('a') && paragraph.textContent.trim())
          : null;

        if (ctaLabel) {
          cta.textContent = ctaLabel.textContent.trim();
          moveInstrumentation(ctaLabel, cta);
          ctaLabel.remove();
        }

        cta.classList.add('button', 'primary', 'columns-cta');
        if (!ctaWrapper) {
          ctaWrapper = document.createElement('p');
          cta.before(ctaWrapper);
          ctaWrapper.append(cta);
        }
        ctaWrapper.classList.add('button-wrapper', 'columns-cta-wrapper');
        if (ctaWrapper.parentElement !== content) content.append(ctaWrapper);
      }

      const textElements = [...content.querySelectorAll('p')]
        .filter((paragraph) => paragraph !== ctaWrapper);
      const [eyebrow, authoredHeading, ...description] = textElements;
      eyebrow?.classList.add('columns-eyebrow');
      description.forEach((paragraph) => paragraph.classList.add('columns-description'));

      if (authoredHeading) {
        const heading = document.createElement(cardHeadingTag);
        heading.className = 'columns-heading';
        moveInstrumentation(authoredHeading, heading);
        while (authoredHeading.firstChild) heading.append(authoredHeading.firstChild);
        authoredHeading.replaceWith(heading);
      }
    }

    grid.append(card);
  });

  block.replaceChildren(grid);
}
