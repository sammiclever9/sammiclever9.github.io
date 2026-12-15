export const portfolioFile = 'portfolio.json';
export const draftKey = 'bediako-portfolio-draft-v1';
export const githubEditUrl = 'https://github.com/sammiclever9/sammiclever9.github.io/edit/main/portfolio.json';

export function isPortfolio(data) {
  return Boolean(data?.profile && typeof data.profile.name === 'string'
    && Array.isArray(data.skills) && Array.isArray(data.projects)
    && data.projects.every((project) => typeof project.id === 'string' && typeof project.title === 'string'));
}

export function readDraft() {
  try {
    const data = JSON.parse(localStorage.getItem(draftKey));
    return isPortfolio(data) ? data : null;
  } catch { return null; }
}

export async function readPortfolio() {
  const response = await fetch(portfolioFile, { cache: 'no-cache' });
  if (!response.ok) throw new Error('Portfolio content could not be loaded.');
  const data = await response.json();
  if (!isPortfolio(data)) throw new Error('Portfolio content has an unexpected format.');
  return data;
}

export function externalUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : '';
  } catch { return ''; }
}

export function imageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  if (/^data:image\/(jpeg|png|webp);base64,[a-z\d+/=]+$/i.test(value)) return value;
  if (/^assets\/[a-z\d_-]+\.(webp|png|jpe?g)$/i.test(value)) return value;
  return externalUrl(value);
}

export function emailAddress(value) {
  const email = String(value || '').trim();
  return /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d]+(?:[.-][a-z\d]+)+$/i.test(email) ? email : '';
}

export function mailLink(email, subject, body) {
  const address = encodeURIComponent(email).replace('%40', '@');
  return subject === undefined ? `mailto:${address}` : `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function phoneNumber(value) {
  const number = String(value || '').trim().replace(/[\s().-]/g, '');
  return /^\+?\d{7,15}$/.test(number) ? number : '';
}

export function initials(name) {
  const words = name.trim().split(/\s+/);
  return `${words[0]?.[0] || ''}${words.length > 1 ? words.at(-1)[0] : ''}`.toUpperCase();
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function link(url, label, className = 'text-link') {
  const node = element('a', className, label);
  node.href = url;
  return node;
}
