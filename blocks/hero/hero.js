import { moveInstrumentation } from '../../scripts/scripts.js';

function getFieldRow(block, index) {
  return block.children[index];
}

function getFieldCell(row) {
  return row?.firstElementChild;
}

function getFieldText(row) {
  return getFieldCell(row)?.textContent.trim() || '';
}

function createDescription(row) {
  const cell = getFieldCell(row);
  if (!cell || !cell.textContent.trim()) return null;

  const description = document.createElement('div');
  description.className = 'hero-description';
  moveInstrumentation(row, description);

  const hasBlockContent = [...cell.children].some((child) => (
    ['P', 'DIV', 'UL', 'OL', 'BLOCKQUOTE'].includes(child.tagName)
  ));

  if (hasBlockContent) {
    while (cell.firstChild) description.append(cell.firstChild);
  } else {
    const paragraph = document.createElement('p');
    while (cell.firstChild) paragraph.append(cell.firstChild);
    description.append(paragraph);
  }

  return description;
}

export default function decorate(block) {
  const eyebrowRow = getFieldRow(block, 0);
  const titleRow = getFieldRow(block, 1);
  const descriptionRow = getFieldRow(block, 2);
  const ctaTextRow = getFieldRow(block, 3);
  const ctaLinkRow = getFieldRow(block, 4);
  const imageRow = getFieldRow(block, 5);
  const imageAltRow = getFieldRow(block, 6);
  const content = document.createElement('div');
  content.className = 'hero-content';

  const imageCell = getFieldCell(imageRow);
  const picture = imageCell?.querySelector('picture');
  const image = picture?.querySelector('img') || imageCell?.querySelector('img');
  let heroImage = picture;

  if (picture) {
    picture.classList.add('hero-image');
    moveInstrumentation(imageRow, picture);
    block.append(picture);
  } else if (image) {
    const fallbackPicture = document.createElement('picture');
    fallbackPicture.className = 'hero-image';
    image.replaceWith(fallbackPicture);
    fallbackPicture.append(image);
    moveInstrumentation(imageRow, fallbackPicture);
    block.append(fallbackPicture);
    heroImage = fallbackPicture;
  }

  const imageAlt = getFieldText(imageAltRow);
  if (image) {
    if (imageAltRow) {
      image.alt = imageAlt;
      moveInstrumentation(imageAltRow, image);
    }
  }

  const eyebrowText = getFieldText(eyebrowRow);
  if (eyebrowText) {
    const eyebrow = document.createElement('p');
    eyebrow.className = 'hero-eyebrow';
    moveInstrumentation(eyebrowRow, eyebrow);
    eyebrow.textContent = eyebrowText;
    content.append(eyebrow);
  }

  const titleText = getFieldText(titleRow);
  if (titleText) {
    const main = block.closest('main');
    const titleTag = !main || main.querySelector('.hero') === block ? 'h1' : 'h2';
    const title = document.createElement(titleTag);
    title.className = 'hero-title';
    moveInstrumentation(titleRow, title);
    title.textContent = titleText;
    content.append(title);
  }

  const description = createDescription(descriptionRow);
  if (description) content.append(description);

  const ctaText = getFieldText(ctaTextRow);
  const ctaLinkCell = getFieldCell(ctaLinkRow);
  const authoredLink = ctaLinkCell?.querySelector('a');
  const ctaUrl = authoredLink?.getAttribute('href') || getFieldText(ctaLinkRow);
  if (ctaText && ctaUrl) {
    const cta = document.createElement('a');
    cta.className = 'hero-cta';
    cta.href = ctaUrl;
    cta.textContent = ctaText;
    moveInstrumentation(ctaTextRow, cta);
    moveInstrumentation(ctaLinkRow, cta);
    content.append(cta);
  }

  block.replaceChildren(...(heroImage ? [heroImage, content] : [content]));
}
