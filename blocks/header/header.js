import { getMetadata } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { loadFragment } from '../fragment/fragment.js';

const textFieldSelector = 'p, h1, h2, h3, h4, h5, h6, span, div';
const navigationFallbacks = {
  destinations: '/journeys',
  experiences: '/#experiences',
  'travel guide': '/#travel-guide',
};

function getNavigationFallback(label) {
  return navigationFallbacks[label.trim().toLowerCase()];
}

function getFieldCell(row) {
  return row?.firstElementChild;
}

function getFieldText(row) {
  return getFieldCell(row)?.textContent.trim() || '';
}

function getFieldHref(row) {
  const cell = getFieldCell(row);
  return cell?.querySelector('a')?.getAttribute('href') || getFieldText(row);
}

function getFieldImage(row) {
  const cell = getFieldCell(row);
  const image = cell?.querySelector('picture img, img');
  return {
    image,
    picture: image?.closest('picture'),
  };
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

function getTextFields(fragment) {
  return [...fragment.querySelectorAll(textFieldSelector)].filter((element) => {
    if (!element.textContent.trim()
      || element.closest('a, ul, ol, li, nav')
      || element.querySelector('a, img, picture, ul, ol')) return false;

    return ![...element.children].some((child) => child.matches(textFieldSelector));
  });
}

function getHeaderFields(fragment) {
  const authoredHeader = fragment.querySelector('.header-fields');
  if (authoredHeader) {
    const [
      logoImageRow,
      logoTextRow,
      logoLinkRow,
      utilityRow,
    ] = authoredHeader.children;
    const { image: logoImage, picture: logoPicture } = getFieldImage(logoImageRow);
    const utilityCell = getFieldCell(utilityRow);
    const utilityLinkElement = utilityCell?.querySelector('a');
    const utilityTextFields = utilityCell ? getTextFields(utilityCell) : [];
    const utilityUrlField = utilityTextFields.find((field) => (
      hasValidHref(field.textContent.trim())
    ));
    const utilityLabelRow = utilityTextFields.find((field) => field !== utilityUrlField);
    return {
      logoImage,
      logoPicture,
      logoText: getFieldText(logoTextRow),
      logoHref: getFieldHref(logoLinkRow),
      utilityLabel: utilityLinkElement?.textContent.trim()
        || utilityLabelRow?.textContent.trim()
        || '',
      utilityHref: utilityLinkElement?.getAttribute('href')
        || utilityUrlField?.textContent.trim()
        || '',
      logoImageRow,
      logoTextRow,
      logoLinkRow,
      utilityRow,
      utilityLinkElement,
      utilityLabelRow,
      utilityUrlRow: utilityLinkElement ? null : utilityUrlField,
    };
  }

  const logoImage = fragment.querySelector('picture img, img');
  const links = [...fragment.querySelectorAll('a')].filter((link) => (
    !link.closest('ul, ol, li, nav') && hasValidHref(link.getAttribute('href'))
  ));
  const imageLink = logoImage?.closest('a');
  const [logoTextRow, ...additionalTextRows] = getTextFields(fragment);
  const logoLink = imageLink && hasValidHref(imageLink.getAttribute('href'))
    ? imageLink
    : links.find((link) => (
      logoTextRow && link.textContent.trim() === logoTextRow.textContent.trim()
    ));
  const utilityAction = links.find((link) => (
    link !== logoLink
    && (link.classList.contains('button') || link.closest('.button-wrapper'))
  )) || links.filter((link) => link !== logoLink).pop();
  let utilityLabelRow = null;
  if (additionalTextRows.length) {
    [utilityLabelRow] = additionalTextRows.slice(-1);
  } else if (logoImage && utilityAction) {
    utilityLabelRow = logoTextRow;
  }

  return {
    logoImage,
    logoPicture: logoImage?.closest('picture'),
    logoText: logoTextRow?.textContent.trim() || logoLink?.textContent.trim() || '',
    logoHref: logoLink?.getAttribute('href') || '',
    utilityLabel: utilityAction?.textContent.trim()
      || utilityAction?.getAttribute('aria-label')?.trim()
      || utilityAction?.title?.trim()
      || utilityLabelRow?.textContent.trim()
      || '',
    utilityHref: utilityAction?.getAttribute('href') || '',
    logoLinkElement: logoLink,
    utilityLinkElement: utilityAction,
    logoTextRow,
    utilityLabelRow,
  };
}

/**
 * Loads and decorates the site header from the shared fragment.
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  if (block.closest('main')) {
    block.classList.add('header-fields');
    return;
  }

  block.parentElement?.classList.add('header-container');

  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);

  if (!fragment) {
    // eslint-disable-next-line no-console
    console.warn(`Unable to load the header fragment at ${navPath}`);
    block.replaceChildren();
    return;
  }

  const fields = getHeaderFields(fragment);
  const navigationLinks = [...fragment.querySelectorAll('a[href]')].filter((link) => (
    link !== fields.logoLinkElement
    && link !== fields.utilityLinkElement
    && hasValidHref(link.getAttribute('href'))
  ));
  const authoredItems = [...fragment.querySelectorAll('ul > li, ol > li')];
  const navigationItems = authoredItems.length
    ? authoredItems
    : navigationLinks;

  const headerContent = document.createElement('div');
  headerContent.className = 'header-inner';
  const brand = document.createElement('div');
  brand.className = 'header-brand';

  const isLogoLinkValid = hasValidHref(fields.logoHref);
  const logo = isLogoLinkValid
    ? fields.logoLinkElement || document.createElement('a')
    : document.createElement('div');
  logo.classList.add('header-logo');
  if (isLogoLinkValid) {
    logo.setAttribute('href', fields.logoHref);
    logo.classList.add('header-logo-link');
    logo.classList.remove('button', 'primary', 'secondary');
  }

  const logoContent = document.createDocumentFragment();
  if (fields.logoImage) {
    const logoMedia = fields.logoPicture || fields.logoImage;
    if (!fields.logoImage.alt.trim()) {
      fields.logoImage.alt = fields.logoText ? '' : logo.title || 'Home';
    }
    if (fields.logoImageRow) moveInstrumentation(fields.logoImageRow, logo);
    logoContent.append(logoMedia);
  } else if (fields.logoImageRow) {
    moveInstrumentation(fields.logoImageRow, logo);
  }

  if (fields.logoText) {
    const logoTextElement = document.createElement('span');
    logoTextElement.className = 'header-logo-text';
    logoTextElement.textContent = fields.logoText;
    if (fields.logoTextRow) moveInstrumentation(fields.logoTextRow, logoTextElement);
    logoContent.append(logoTextElement);
  }

  if (fields.logoLinkRow) {
    moveInstrumentation(fields.logoLinkRow, logo);
  }
  logo.replaceChildren(logoContent);

  if (logo.childNodes.length) brand.append(logo);
  if (brand.childNodes.length) headerContent.append(brand);

  if (navigationItems.length) {
    const navigation = document.createElement('nav');
    navigation.className = 'header-nav';
    navigation.id = 'primary-navigation';
    navigation.setAttribute('aria-label', 'Primary navigation');
    const navigationList = document.createElement('ul');

    navigationItems.forEach((entry) => {
      const item = document.createElement('li');
      let link = entry.matches('a')
        ? entry
        : entry.querySelector('a[href]');
      const label = entry.textContent.trim();
      const fallbackHref = getNavigationFallback(label);

      if (entry.matches('li')) moveInstrumentation(entry, item);

      if (link && fallbackHref
        && (link.getAttribute('href') === '/' || !hasValidHref(link.getAttribute('href')))) {
        link.setAttribute('href', fallbackHref);
      } else if (!link && fallbackHref) {
        link = document.createElement('a');
        link.setAttribute('href', fallbackHref);
        link.textContent = label;
      }

      if (link && hasValidHref(link.getAttribute('href'))) {
        link.classList.remove('button', 'primary', 'secondary');
        link.classList.add('header-nav-link');
        item.append(link);
      } else {
        const labelElement = document.createElement('span');
        labelElement.className = 'header-nav-label';
        labelElement.textContent = label;
        item.append(labelElement);
      }

      navigationList.append(item);
    });

    navigation.append(navigationList);

    const menuToggle = document.createElement('button');
    menuToggle.className = 'header-menu-toggle';
    menuToggle.type = 'button';
    menuToggle.setAttribute('aria-label', 'Open navigation');
    menuToggle.setAttribute('aria-controls', navigation.id);
    menuToggle.setAttribute('aria-expanded', 'false');
    const menuIcon = document.createElement('span');
    menuIcon.className = 'header-menu-icon';
    menuIcon.setAttribute('aria-hidden', 'true');
    menuToggle.append(menuIcon);

    const closeNavigation = () => {
      headerContent.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation');
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      headerContent.classList.toggle('is-open', !isOpen);
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
    });
    navigation.addEventListener('click', (event) => {
      if (event.target.closest('a')) closeNavigation();
    });
    headerContent.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeNavigation();
        menuToggle.focus();
      }
    });

    headerContent.append(menuToggle, navigation);
  }

  if (hasValidHref(fields.utilityHref) && fields.utilityLabel) {
    const utilityAction = fields.utilityLinkElement || document.createElement('a');
    utilityAction.setAttribute('href', fields.utilityHref);
    utilityAction.classList.remove('button', 'primary', 'secondary');
    utilityAction.classList.add('header-utility-link');
    utilityAction.textContent = fields.utilityLabel;
    if (fields.utilityRow) moveInstrumentation(fields.utilityRow, utilityAction);
    if (fields.utilityLabelRow) moveInstrumentation(fields.utilityLabelRow, utilityAction);
    if (fields.utilityUrlRow) moveInstrumentation(fields.utilityUrlRow, utilityAction);
    headerContent.append(utilityAction);
  }

  block.replaceChildren(headerContent);
}
