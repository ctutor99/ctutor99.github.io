const panel = document.querySelector('#reading-panel');
const welcome = document.querySelector('#welcome-panel');
const title = document.querySelector('#panel-title');
const content = document.querySelector('#panel-content');
const openLink = document.querySelector('#panel-open');
const labPlayer = document.querySelector('#lab-player');
const sideBySide = matchMedia('(min-width: 800px)');
let request;
let opener;

async function loadDetails(href, signal) {
  const response = await fetch(href, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error('Could not load ' + href);

  const page = new DOMParser().parseFromString(await response.text(), 'text/html');
  const heading = page.querySelector('.project > h1, body > h2');
  if (!heading) throw new Error('Could not find the portfolio content');

  // The standalone pages keep their own navigation outside this content.
  const end = page.querySelector('body > hr:last-of-type');
  const details = document.createDocumentFragment();
  for (let node = heading.nextElementSibling; node && node !== end; node = node.nextElementSibling) {
    details.append(document.importNode(node, true));
  }
  for (const link of details.querySelectorAll('a[href], img[src]')) {
    const attribute = link.matches('a') ? 'href' : 'src';
    link.setAttribute(attribute, new URL(link.getAttribute(attribute), response.url).href);
  }
  return details;
}

export async function openPanel(href, name, trigger) {
  request?.abort();
  const controller = new AbortController();
  request = controller;
  opener = trigger;
  title.textContent = name;
  openLink.href = href;
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = 'Loading…';
  content.replaceChildren(status);
  welcome.hidden = true;
  panel.hidden = false;
  content.scrollTop = 0;
  title.focus({ preventScroll: true });
  if (!sideBySide.matches) panel.scrollIntoView({ block: 'start' });

  try {
    const details = await loadDetails(href, controller.signal);
    if (request === controller) {
      content.replaceChildren(details);
      if (!sideBySide.matches && document.activeElement === title) {
        panel.scrollIntoView({ block: 'start' });
      }
    }
  } catch {
    if (request === controller) status.textContent = 'This page couldn’t load. Try the new tab link.';
  }
}

function closePanel() {
  request?.abort();
  request = undefined;
  panel.hidden = true;
  welcome.hidden = false;
  opener?.focus();
}

document.querySelector('#panel-close').addEventListener('click', closePanel);
addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !panel.hidden && !labPlayer.open) {
    event.preventDefault();
    closePanel();
  }
});
