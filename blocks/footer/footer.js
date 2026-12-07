import { getMetadata } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

function normalizeFooterHeadings(footer) {
  const sections = [...footer.children]
    .filter((child) => child.classList.contains('section'));

  sections.forEach((section, index) => {
    section.querySelectorAll('h1').forEach((heading) => {
      const title = document.createElement(index === 0 ? 'p' : 'h2');
      if (index === 0) title.className = 'footer-brand-title';
      moveInstrumentation(heading, title);
      while (heading.firstChild) title.append(heading.firstChild);
      heading.replaceWith(title);
    });
  });
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  // load footer as fragment
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);

  if (!fragment) {
    // eslint-disable-next-line no-console
    console.warn(`Unable to load the footer fragment at ${footerPath}`);
    block.replaceChildren();
    return;
  }

  const footer = document.createElement('div');
  footer.className = 'footer-inner';
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);
  normalizeFooterHeadings(footer);

  block.replaceChildren(footer);
}
