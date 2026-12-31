import { element, emailAddress, externalUrl, imageUrl, initials, link, mailLink, phoneNumber, readDraft, readPortfolio } from './content.js';
import { startBackground } from './background.js';

const byId = (id) => document.getElementById(id);
const projectGrid = byId('projects-grid');
const filters = byId('filters');
const search = byId('project-search');
const status = byId('project-status');
const projectSelect = byId('message-project');
const messageForm = byId('message-form');
const dialog = byId('project-dialog');
let activeCategory = '';

function profile(data) {
  const { profile: person, skills } = data;
  document.title = `${person.name} | Data Portfolio`;
  document.querySelectorAll('[data-name]').forEach((node) => { node.textContent = person.name; });
  document.querySelectorAll('[data-initials]').forEach((node) => { node.textContent = initials(person.name); });
  for (const key of ['roles', 'headline', 'highlight', 'intro']) {
    if (person[key]) byId(`profile-${key}`).textContent = person[key];
  }
  for (const node of document.querySelectorAll('[data-social]')) {
    const url = externalUrl(person[node.dataset.social]);
    node.hidden = !url;
    if (url) node.href = url;
  }
  const about = String(person.about || '').split(/\n\s*\n/).filter((paragraph) => paragraph.trim());
  if (about.length) byId('profile-about').replaceChildren(...about.map((paragraph) => element('p', '', paragraph.trim())));
  const src = imageUrl(person.photo);
  if (src) {
    byId('profile-photo').alt = `Portrait of ${person.name}`;
    for (const photo of document.querySelectorAll('[data-profile-photo]')) {
      photo.addEventListener('error', () => { photo.hidden = true; }, { once: true });
      photo.src = src;
      photo.hidden = false;
    }
  }
  byId('skills').replaceChildren(...skills.map(({ title, items }) => {
    const group = element('div', 'skill-group');
    group.append(element('h3', '', title), element('p', '', items.join(' · ')));
    return group;
  }));
}

function showContact(project = '') {
  if ([...projectSelect.options].some((option) => option.value === project)) projectSelect.value = project;
  byId('contact').scrollIntoView({ block: 'start' });
  byId('message-text').focus({ preventScroll: true });
}

function setupContact({ profile: person, projects }) {
  const email = emailAddress(person.email);
  const phone = phoneNumber(person.phone);
  const emailLink = byId('email-link');
  const phoneLink = byId('phone-link');
  const draft = byId('open-draft');
  const message = byId('message-text');
  const result = byId('message-status');
  const manualCopy = byId('manual-copy');
  emailLink.hidden = !email;
  phoneLink.hidden = !phone;
  if (email) {
    emailLink.href = mailLink(email);
    emailLink.title = email;
  }
  if (phone) {
    phoneLink.href = `tel:${phone}`;
    phoneLink.title = person.phone;
    phoneLink.setAttribute('aria-label', `Call ${person.name} at ${person.phone}`);
  }
  for (const project of projects) projectSelect.add(new Option(project.title, project.id));
  draft.hidden = !email;
  byId('message-hint').textContent = email
    ? 'Your email app opens a draft for you to review and send.'
    : 'Copy your message and send it through LinkedIn.';
  messageForm.hidden = false;

  const draftParts = () => {
    message.setCustomValidity(message.value.trim() ? '' : 'Enter a question or comment.');
    if (!messageForm.reportValidity()) return null;
    const sender = byId('message-name').value.trim();
    const title = projects.find((project) => project.id === projectSelect.value)?.title;
    const subject = title ? `Portfolio question: ${title}` : 'Portfolio inquiry';
    const body = [message.value.trim(), sender ? `From ${sender}` : ''].filter(Boolean).join('\n\n');
    return { subject, body };
  };
  message.addEventListener('input', () => message.setCustomValidity(''));
  messageForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!email) return;
    const parts = draftParts();
    if (!parts) return;
    result.hidden = false;
    result.textContent = 'Review the draft in your email app.';
    location.href = mailLink(email, parts.subject, parts.body);
  });
  byId('copy-message').addEventListener('click', async () => {
    const parts = draftParts();
    if (!parts) return;
    const text = `${parts.subject}\n\n${parts.body}`;
    result.hidden = false;
    try {
      await navigator.clipboard.writeText(text);
      manualCopy.hidden = true;
      result.textContent = 'Message copied.';
    } catch {
      manualCopy.value = text;
      manualCopy.hidden = false;
      manualCopy.focus();
      manualCopy.select();
      result.textContent = 'Select and copy your message below.';
    }
  });
}

function appendProjectPages(container, project, className) {
  for (const [key, label] of [['hub', 'Intelligence Hub'], ['studio', 'Launch Studio'], ['planner', 'Trial Planner'], ['monitor', 'Capacity Monitor'], ['sensitivity', 'Sensitivity Explorer']]) {
    const url = externalUrl(project[key]);
    if (!url) continue;
    const page = link(url, `${label} ↗`, className);
    page.target = '_blank';
    page.rel = 'noopener noreferrer';
    page.setAttribute('aria-label', `${label}: ${project.title} (opens in a new tab)`);
    container.append(page);
  }
}

function appendProjectData(container, project, className) {
  const href = externalUrl(project.dataDownload);
  if (href) container.append(link(href, project.dataDownloadLabel || 'Download synthetic data', className));
}

function projectDetails(project) {
  const content = byId('dialog-content');
  const title = element('h2', '', project.title);
  title.id = 'dialog-title';
  const actionRow = element('div', 'dialog-links');
  const repo = externalUrl(project.repository);
  const release = externalUrl(project.release);
  appendProjectPages(actionRow, project, 'button secondary');
  if (repo) actionRow.append(link(repo, 'View source ↗', 'button secondary'));
  if (release) actionRow.append(link(release, `${project.releaseLabel || 'Release'} ↗`, 'button secondary'));
  appendProjectData(actionRow, project, 'button secondary');
  const currentVersion = externalUrl(project.currentRelease);
  const previousVersion = externalUrl(project.previousRelease);
  if (currentVersion) actionRow.append(link(currentVersion, 'Release notes ↗', 'button secondary'));
  if (previousVersion) actionRow.append(link(previousVersion, 'Previous release ↗', 'button secondary'));
  const compare = externalUrl(project.compareRelease);
  if (compare) actionRow.append(link(compare, 'Compare versions ↗', 'button secondary'));
  const ask = element('button', 'button primary', 'Ask about this project');
  ask.type = 'button';
  ask.addEventListener('click', () => {
    dialog.close();
    showContact(project.id);
  });
  actionRow.append(ask);

  const block = element('div', 'dialog-block');
  block.append(element('h3', '', 'Finding'), element('p', '', project.finding));
  if (project.scope) block.append(element('h3', '', 'How to read it'), element('p', '', project.scope));
  content.replaceChildren(element('p', 'project-category', project.category), title, block);
  const src = imageUrl(project.image);
  if (src) {
    const figure = element('figure', 'dialog-screen');
    const picture = element('img');
    picture.src = src;
    picture.alt = project.imageAlt || `${project.title} dashboard`;
    picture.addEventListener('error', () => figure.remove(), { once: true });
    figure.append(picture, element('figcaption', '', 'Published dashboard preview'));
    content.append(figure);
  }
  content.append(actionRow);
  dialog.showModal();
}

function projectCard(project, index) {
  const card = element('article', 'project-card');
  const src = imageUrl(project.image);
  if (src) {
    const visual = element('div', 'project-visual');
    const frame = element('div', 'dashboard-frame');
    const rail = element('span', 'frame-rail');
    rail.setAttribute('aria-hidden', 'true');
    rail.append(element('i'), element('i'), element('i'));
    const picture = element('img');
    picture.src = src;
    picture.loading = index < 4 ? 'eager' : 'lazy';
    picture.decoding = 'async';
    picture.alt = project.imageAlt || `${project.title} dashboard`;
    picture.addEventListener('error', () => visual.remove(), { once: true });
    frame.append(rail, picture);
    visual.append(frame);
    card.append(visual);
  }
  const body = element('div', 'project-body');
  body.append(element('p', 'project-category', project.category), element('h3', '', project.title), element('p', 'project-description', project.summary));
  if (project.metric) {
    const result = element('p', 'project-result');
    result.append(element('strong', '', project.metric), element('span', '', project.metricLabel));
    body.append(result);
  }
  const tools = element('ul', 'tags');
  tools.setAttribute('aria-label', 'Project tools');
  tools.append(...(project.tools || []).map((tool) => element('li', '', tool)));
  if (tools.childElementCount) body.append(tools);
  const actions = element('div', 'project-actions');
  const details = element('button', 'card-detail', 'Project details →');
  details.type = 'button';
  details.setAttribute('aria-label', `Project details: ${project.title}`);
  details.addEventListener('click', () => projectDetails(project));
  actions.append(details);
  appendProjectPages(actions, project);
  const repo = externalUrl(project.repository);
  const release = externalUrl(project.release);
  if (repo) actions.append(link(repo, 'GitHub ↗'));
  if (release) actions.append(link(release, `${project.releaseLabel || 'Release'} ↗`));
  appendProjectData(actions, project);
  body.append(actions);
  card.append(body);
  return card;
}

function setupProjects(projects) {
  const categories = ['', ...new Set(projects.map((project) => project.category).filter(Boolean))];
  const entries = projects.map((project) => ({
    project,
    terms: [project.title, project.category, project.summary, project.finding, ...(project.tools || [])].join(' ').toLowerCase(),
  }));

  const update = () => {
    const tokens = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const matches = entries.filter(({ project, terms }) => (!activeCategory || activeCategory === project.category)
      && tokens.every((token) => terms.includes(token)));
    filters.querySelectorAll('button').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.category === activeCategory)));
    status.textContent = matches.length === projects.length
      ? `${matches.length} ${matches.length === 1 ? 'project' : 'projects'}`
      : `${matches.length} of ${projects.length} projects`;
    projectGrid.replaceChildren(...matches.map(({ project }, index) => projectCard(project, index)));
    if (matches.length) return;
    const empty = element('div', 'empty-results');
    const clear = element('button', 'button secondary', 'Clear filters');
    clear.type = 'button';
    clear.addEventListener('click', () => {
      activeCategory = '';
      search.value = '';
      update();
      search.focus();
    });
    empty.append(element('p', '', 'No projects match your search.'), clear);
    projectGrid.append(empty);
  };

  filters.replaceChildren(...categories.map((category) => {
    const button = element('button', 'chip', category || 'All projects');
    button.type = 'button';
    button.dataset.category = category;
    button.addEventListener('click', () => { activeCategory = category; update(); });
    return button;
  }));
  search.addEventListener('input', update);
  byId('project-controls').hidden = false;
  update();
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
}

function evidenceSlide(project, index, count) {
  const slide = element('div', 'evidence-slide');
  slide.id = `evidence-slide-${index}`;
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  slide.setAttribute('aria-label', `${index + 1} of ${count}`);
  slide.inert = true;
  slide.append(element('h3', 'evidence-title', project.title));

  if (project.metric) {
    const metric = element('div', 'hero-metric');
    metric.append(element('strong', 'metric-value', project.metric), element('span', 'metric-label', project.metricLabel));
    slide.append(metric);
  }
  const evidence = project.evidence;
  if (evidence?.bars?.length) {
    const chart = element('div', 'chart');
    const bars = element('ul', 'chart-list');
    bars.setAttribute('aria-label', `${evidence.title}. ${evidence.unit}.`);
    const max = Math.max(1e-8, ...evidence.bars.map((row) => row.value));
    for (const row of evidence.bars) {
      const item = element('li', 'chart-row');
      const track = element('span', 'chart-track');
      track.setAttribute('aria-hidden', 'true');
      const bar = element('span', 'chart-bar');
      bar.style.width = `${Math.max(0, row.value) / max * 100}%`;
      track.append(bar);
      item.append(element('span', '', row.label), track, element('span', 'chart-number', row.display || row.value));
      bars.append(item);
    }
    chart.append(element('p', 'chart-title', evidence.title), element('p', 'chart-unit', evidence.unit), bars);
    slide.append(chart);
  } else {
    slide.append(element('p', 'evidence-finding', project.finding || project.summary));
  }

  const last = element('div', 'evidence-last');
  const details = element('button', 'card-detail text-link', 'Project details →');
  details.type = 'button';
  details.addEventListener('click', () => projectDetails(project));
  if (evidence?.note) last.append(element('p', 'evidence-note', evidence.note));
  last.append(details);
  slide.append(last);
  return slide;
}

function setupEvidence(projects) {
  if (!projects.length) return;

  const panel = byId('evidence-panel');
  const options = byId('evidence-options');
  const playButton = byId('evidence-play');
  const position = byId('evidence-position');
  const announcement = byId('evidence-announcement');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const hasMultiple = projects.length > 1;
  const slideDelay = 6500;
  const slides = projects.map((project, index) => evidenceSlide(project, index, projects.length));
  let active = 0;
  let timer;
  let playbackChoice;
  let hovered = false;
  let keyboardFocus = false;
  let inView = false;

  const autoEnabled = () => playbackChoice ?? !reducedMotion.matches;
  const canAdvance = () => hasMultiple && autoEnabled() && inView && !hovered && !keyboardFocus && !document.hidden && !dialog.open;
  const schedule = () => {
    clearTimeout(timer);
    if (canAdvance()) timer = setTimeout(() => { if (canAdvance()) select(active + 1); }, slideDelay);
  };
  const select = (index, announce = false) => {
    active = (index + projects.length) % projects.length;
    slides.forEach((slide, i) => {
      slide.inert = i !== active;
      slide.classList.toggle('is-active', i === active);
      tabs[i].setAttribute('aria-pressed', String(i === active));
    });
    position.textContent = `${active + 1} / ${projects.length}`;
    if (!options.hidden) {
      const bounds = options.getBoundingClientRect();
      const selected = tabs[active].getBoundingClientRect();
      if (selected.left < bounds.left) options.scrollLeft += selected.left - bounds.left - 3;
      if (selected.right > bounds.right) options.scrollLeft += selected.right - bounds.right + 3;
    }
    if (announce) announcement.textContent = `${active + 1} of ${projects.length}. ${projects[active].title}`;
    schedule();
  };
  const tabs = projects.map((project, index) => {
    const tab = element('button', 'chip', project.tab || project.category || project.title);
    tab.type = 'button';
    tab.setAttribute('aria-controls', slides[index].id);
    tab.addEventListener('click', () => select(index, true));
    return tab;
  });
  byId('evidence-body').append(...slides);
  options.append(...tabs);
  options.hidden = playButton.hidden = byId('evidence-nav').hidden = !hasMultiple;
  panel.hidden = false;
  select(0);
  if (!hasMultiple) return;

  const syncPlayback = () => {
    const label = autoEnabled() ? 'Pause' : 'Play';
    playButton.dataset.paused = String(!autoEnabled());
    byId('evidence-play-label').textContent = label;
    playButton.setAttribute('aria-label', `${label} slideshow`);
    schedule();
  };
  playButton.addEventListener('click', () => {
    playbackChoice = !autoEnabled();
    if (playbackChoice) keyboardFocus = false;
    syncPlayback();
  });
  byId('evidence-prev').addEventListener('click', () => select(active - 1, true));
  byId('evidence-next').addEventListener('click', () => select(active + 1, true));
  panel.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    hovered = true;
    schedule();
  });
  panel.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch') return;
    hovered = false;
    schedule();
  });
  panel.addEventListener('focusin', (event) => {
    keyboardFocus = event.target.matches(':focus-visible');
    schedule();
  });
  panel.addEventListener('focusout', (event) => {
    if (panel.contains(event.relatedTarget)) return;
    keyboardFocus = false;
    schedule();
  });
  panel.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    keyboardFocus = true;
    select(active + (event.key === 'ArrowLeft' ? -1 : 1), true);
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(panel);
  document.addEventListener('visibilitychange', schedule);
  dialog.addEventListener('close', schedule);
  reducedMotion.addEventListener('change', syncPlayback);
  syncPlayback();
}

startBackground();
try {
  const preview = new URLSearchParams(location.search).get('preview') === '1' ? readDraft() : null;
  const portfolio = preview || await readPortfolio();
  if (preview) byId('preview-notice').hidden = false;
  profile(portfolio);
  setupContact(portfolio);
  setupProjects(portfolio.projects);
  setupEvidence(portfolio.projects);
} catch (error) {
  console.error(error);
  byId('projects-error').hidden = false;
}
