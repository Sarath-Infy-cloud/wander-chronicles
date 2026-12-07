import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

function getFieldCell(row) {
  return row?.firstElementChild;
}

function getFieldText(row) {
  return getFieldCell(row)?.textContent.trim() || '';
}

function hasValidHref(href) {
  const value = href?.trim();
  if (!value || value === '#') return false;

  try {
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(
      new URL(value, window.location.href).protocol,
    );
  } catch (error) {
    if (error instanceof TypeError) return false;
    throw error;
  }
}

function createTextElement(tagName, className, fieldRow, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  moveInstrumentation(fieldRow, element);
  return element;
}

export default function decorate(block) {
  const rows = [...block.children];
  const headingRow = rows[0];
  const hasRegionHeading = headingRow
    && headingRow.children.length === 1
    && !headingRow.querySelector('picture');
  const headingText = hasRegionHeading ? getFieldText(headingRow) : '';
  const cardRows = hasRegionHeading ? rows.slice(1) : rows;
  const grid = document.createElement('ul');
  grid.className = 'cards-grid';

  cardRows.forEach((row) => {
    const fields = [...row.children];
    const [imageRow, eyebrowRow, titleRow, descriptionRow, ctaTextRow, ctaLinkRow] = fields;
    const item = document.createElement('li');
    const article = document.createElement('article');
    item.className = 'cards-grid-item';
    article.className = 'cards-card';
    moveInstrumentation(row, item);

    const imageCell = getFieldCell(imageRow);
    const picture = imageCell?.matches('picture')
      ? imageCell
      : imageCell?.querySelector('picture') || imageRow?.querySelector('picture');
    const image = picture?.querySelector('img')
      || imageCell?.querySelector('img')
      || imageRow?.querySelector('img');

    if (picture || image) {
      const imageWrapper = document.createElement('div');
      imageWrapper.className = 'cards-card-image';
      moveInstrumentation(imageRow, imageWrapper);
      imageWrapper.append(picture || image);
      article.append(imageWrapper);
    }

    const content = document.createElement('div');
    content.className = 'cards-card-content';

    const eyebrow = getFieldText(eyebrowRow);
    if (eyebrow) {
      content.append(createTextElement('p', 'cards-card-eyebrow', eyebrowRow, eyebrow));
    }

    const title = getFieldText(titleRow);
    if (title) {
      content.append(createTextElement('h3', 'cards-card-title', titleRow, title));
    }

    const descriptionCell = getFieldCell(descriptionRow);
    if (descriptionCell?.textContent.trim()) {
      const description = document.createElement('div');
      description.className = 'cards-card-description';
      moveInstrumentation(descriptionRow, description);
      if (descriptionCell.tagName === 'DIV') {
        while (descriptionCell.firstChild) description.append(descriptionCell.firstChild);
      } else {
        description.append(descriptionCell);
      }
      content.append(description);
    }

    const ctaText = getFieldText(ctaTextRow);
    const ctaLinkCell = getFieldCell(ctaLinkRow);
    const authoredLink = ctaLinkCell?.matches('a')
      ? ctaLinkCell
      : ctaLinkCell?.querySelector('a');
    const ctaUrl = authoredLink?.getAttribute('href') || getFieldText(ctaLinkRow);
    if (ctaText && hasValidHref(ctaUrl)) {
      const cta = document.createElement('a');
      cta.className = 'button primary cards-card-cta';
      cta.href = ctaUrl;
      cta.textContent = ctaText;
      moveInstrumentation(ctaTextRow, cta);
      moveInstrumentation(ctaLinkRow, cta);
      content.append(cta);
    }

    article.append(content);
    item.append(article);
    grid.append(item);
  });

  const heading = headingText
    ? createTextElement('h2', 'cards-region-heading', headingRow, headingText)
    : null;
  const pictureImages = grid.querySelectorAll('picture > img');
  pictureImages.forEach((img) => {
    const optimizedPicture = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimizedPicture.querySelector('img'));
    img.closest('picture').replaceWith(optimizedPicture);
  });

  block.replaceChildren(...(heading ? [heading, grid] : [grid]));
}
