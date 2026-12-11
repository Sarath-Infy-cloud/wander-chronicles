import { createOptimizedPicture } from '../../scripts/aem.js';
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
  let image = picture?.querySelector('img') || imageCell?.querySelector('img');
  let heroImage = picture;

  const imageAlt = getFieldText(imageAltRow) || image?.alt || '';
  if (image) {
    const imageSrc = image.getAttribute('src');
    if (imageSrc) {
      const breakpoints = [
        { media: '(min-width: 1200px)', width: '1600' },
        { media: '(min-width: 600px)', width: '1200' },
        { width: '750' },
      ];
      const optimizedPicture = createOptimizedPicture(imageSrc, imageAlt, true, breakpoints);
      const sourceUrl = new URL(imageSrc, window.location.href);
      const avifSources = document.createDocumentFragment();
      breakpoints.forEach(({ media, width }) => {
        const source = document.createElement('source');
        if (media) source.media = media;
        source.type = 'image/avif';
        source.srcset = `${sourceUrl.origin}${sourceUrl.pathname}?width=${width}&format=avif&optimize=medium`;
        avifSources.append(source);
      });
      optimizedPicture.prepend(avifSources);
      const optimizedImage = optimizedPicture.querySelector('img');
      optimizedPicture.classList.add('hero-image');
      optimizedImage.fetchPriority = 'high';
      moveInstrumentation(imageRow, optimizedPicture);
      if (picture) {
        moveInstrumentation(picture, optimizedPicture);
        picture.replaceWith(optimizedPicture);
      } else {
        image.replaceWith(optimizedPicture);
      }
      moveInstrumentation(image, optimizedImage);
      image = optimizedImage;
      heroImage = optimizedPicture;
    } else if (picture) {
      picture.classList.add('hero-image');
      moveInstrumentation(imageRow, picture);
    }
    image.alt = imageAlt;
    if (imageAltRow) moveInstrumentation(imageAltRow, image);
  }

  if (heroImage) block.append(heroImage);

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
