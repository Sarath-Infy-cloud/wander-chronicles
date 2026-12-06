import { getMetadata } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

const textFieldSelector = 'p, h1, h2, h3, h4, h5, h6, span, div';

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

function getTextFields(fragment) {
  return [...fragment.querySelectorAll(textFieldSelector)].filter((element) => {
    if (!element.textContent.trim()
      || element.closest('a, ul, ol, li, nav')
      || element.querySelector('a, img, picture, ul, ol')) return false;

    return ![...element.children].some((child) => child.matches(textFieldSelector));
  });
}

/**
 * Loads and decorates the site header from the shared fragment.
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  if (!fragment) {
    // eslint-disable-next-line no-console
    console.warn(`Unable to load the header fragment at ${navPath}`);
    block.replaceChildren();
    return;
  }

  const logoImage = fragment.querySelector('picture img, img');
  const links = [...fragment.querySelectorAll('a')].filter((link) => (
    !link.closest('ul, ol, li, nav') && hasValidHref(link.getAttribute('href'))
  ));
  const imageLink = logoImage?.closest('a');
  const logoLink = imageLink && hasValidHref(imageLink.getAttribute('href'))
    ? imageLink
    : links[0];
  const utilityAction = links.find((link) => link !== logoLink);
  const [logoTextField, ...additionalTextFields] = getTextFields(fragment);
  let utilityLabelField = null;
  if (additionalTextFields.length) {
    [utilityLabelField] = additionalTextFields.slice(-1);
  } else if (logoImage && utilityAction) {
    utilityLabelField = logoTextField;
  }
  const logoText = logoTextField?.textContent.trim() || logoLink?.textContent.trim() || '';
  const utilityLabel = utilityLabelField?.textContent.trim()
    || utilityAction?.getAttribute('aria-label')?.trim()
    || utilityAction?.title?.trim()
    || utilityAction?.textContent.trim()
    || '';

  const headerContent = document.createElement('div');
  headerContent.className = 'header-inner';
  const brand = document.createElement('div');
  brand.className = 'header-brand';

  const logoHref = logoLink?.getAttribute('href');
  const isLogoLinkValid = hasValidHref(logoHref);
  const logo = isLogoLinkValid ? logoLink : document.createElement('div');
  logo.classList.add('header-logo');
  if (isLogoLinkValid) {
    logo.classList.add('header-logo-link');
    logo.classList.remove('button', 'primary', 'secondary');
  }

  if (logoImage) {
    const logoMedia = logoImage.closest('picture') || logoImage;
    if (!logoImage.alt.trim()) logoImage.alt = logoText || logoLink?.title || 'Home';
    moveInstrumentation(logoImage, logo);
    if (logoTextField) moveInstrumentation(logoTextField, logo);
    logo.replaceChildren(logoMedia);
  } else if (logoText) {
    const logoTextElement = document.createElement('span');
    logoTextElement.className = 'header-logo-text';
    logoTextElement.textContent = logoText;
    if (logoTextField) moveInstrumentation(logoTextField, logoTextElement);
    logo.replaceChildren(logoTextElement);
  }

  if (logo.childNodes.length) brand.append(logo);
  if (brand.childNodes.length) headerContent.append(brand);

  if (utilityAction && hasValidHref(utilityAction.getAttribute('href')) && utilityLabel) {
    utilityAction.classList.remove('button', 'primary', 'secondary');
    utilityAction.classList.add('header-utility-link');
    utilityAction.textContent = utilityLabel;
    if (utilityLabelField) moveInstrumentation(utilityLabelField, utilityAction);
    headerContent.append(utilityAction);
  }

  block.replaceChildren(headerContent);
}
