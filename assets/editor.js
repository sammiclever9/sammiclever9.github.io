import { draftKey, element, emailAddress, externalUrl, githubEditUrl, imageUrl, phoneNumber, portfolioFile, readDraft, readPortfolio } from './content.js';

const byId = (id) => document.getElementById(id);
const form = byId('editor-form');
const projectsPanel = byId('editor-projects');
const status = byId('editor-status');
const error = byId('editor-error');
const fallback = byId('copy-fallback');
const profileFields = ['name', 'roles', 'headline', 'highlight', 'intro', 'about', 'email', 'phone', 'linkedIn', 'github'];
const projectFields = [
  ['title', 'Project title', 'text'], ['category', 'Category', 'text'],
  ['summary', 'Summary', 'textarea'], ['finding', 'Key finding', 'textarea'], ['scope', 'How to read the result', 'textarea'],
  ['metric', 'Headline number', 'text'], ['metricLabel', 'What the number measures', 'text'],
  ['tools', 'Tools, separated by commas', 'text'],
  ['repository', 'GitHub repository URL', 'url'], ['hub', 'Intelligence Hub URL (optional)', 'url'], ['studio', 'Launch Studio URL (optional)', 'url'], ['planner', 'Trial Planner URL (optional)', 'url'], ['monitor', 'Capacity Monitor URL (optional)', 'url'], ['sensitivity', 'Sensitivity Explorer URL (optional)', 'url'],
  ['release', 'Release or source download URL', 'url'],
  ['dataDownload', 'Synthetic dataset download URL (optional)', 'url'], ['previousRelease', 'Previous release URL (optional)', 'url'], ['currentRelease', 'Release notes URL (optional)', 'url'], ['compareRelease', 'Version comparison URL (optional)', 'url'],
  ['releaseLabel', 'Release label', 'text'], ['image', 'Dashboard image URL or assets path', 'text'],
  ['imageAlt', 'Dashboard image description', 'text'],
];
const evidenceFields = [
  ['tab', 'Results panel button label'], ['title', 'Chart title'], ['unit', 'Units'], ['note', 'Context for the chart'],
  ['bars', 'Bars, one per line as Label | Value | Display value'],
];
let published;
let draft;
let writingPhoto = false;

function announce(text) {
  status.textContent = text;
  status.hidden = false;
}

function showError(text) {
  error.textContent = text;
  error.hidden = !text;
}

function saveDraft() {
  try {
    localStorage.setItem(draftKey, JSON.stringify(draft));
    return true;
  } catch {
    announce('Browser storage is unavailable. Copy or download your changes before closing this page.');
    return false;
  }
}

function updatePhoto() {
  byId('photo-preview').src = imageUrl(draft.profile.photo) || 'assets/favicon.png';
  byId('remove-photo').disabled = !draft.profile.photo;
}

function parseSkills(value) {
  return value.split('\n').filter((line) => line.trim()).map((line) => {
    const [title, list] = line.split('|');
    return { title: title.trim(), items: (list || '').split(',').map((item) => item.trim()).filter(Boolean) };
  });
}

function parseBars(text) {
  return text.split('\n').filter((line) => line.trim()).map((line) => {
    const [label, value, display] = line.split('|').map((item) => item.trim());
    return { label, value: value ? Number(value) : null, display: display || value || '' };
  });
}

function bindField(labelText, type, value, update) {
  const label = element('label', '', labelText);
  const input = element(type === 'textarea' ? 'textarea' : 'input');
  if (type === 'textarea') input.rows = 2;
  else input.type = type;
  input.value = value ?? '';
  input.addEventListener('input', () => {
    update(input.value);
    saveDraft();
  });
  label.append(input);
  return label;
}

function renderProjects(openId = '') {
  projectsPanel.replaceChildren(...draft.projects.map((project, index) => {
    const detail = element('details', 'editor-project');
    detail.open = openId === project.id;
    detail.dataset.projectId = project.id;
    const title = element('summary', '', project.title || 'New project');
    const body = element('div', 'editor-project-body');
    const fields = element('div', 'field-grid');
    fields.append(...projectFields.map(([field, label, type]) => {
      const value = field === 'tools' ? (project.tools || []).join(', ') : project[field];
      const row = bindField(label, type, value, (next) => {
        project[field] = field === 'tools' ? next.split(',').map((tool) => tool.trim()).filter(Boolean) : next;
        if (field === 'title') title.textContent = next || 'New project';
      });
      if (field === 'title') row.lastElementChild.required = true;
      return row;
    }));
    const evidence = element('details');
    evidence.append(element('summary', '', 'Optional chart in the results panel'));
    const chartFields = element('div', 'field-grid');
    chartFields.append(...evidenceFields.map(([field, label]) => {
      const bars = project.evidence?.bars || [];
      const value = field === 'bars' ? bars.map((bar) => `${bar.label} | ${bar.value ?? ''} | ${bar.display}`).join('\n')
        : field === 'tab' ? project.tab : project.evidence?.[field];
      return bindField(label, field === 'bars' ? 'textarea' : 'text', value, (next) => {
        if (field === 'tab') project.tab = next;
        else {
          project.evidence ||= { title: '', unit: '', note: '', bars: [] };
          project.evidence[field] = field === 'bars' ? parseBars(next) : next;
        }
      });
    }));
    evidence.append(chartFields);
    const actions = element('div', 'form-actions');
    const order = element('div', 'form-actions');
    for (const [label, delta] of [['Move up', -1], ['Move down', 1]]) {
      const move = element('button', 'button secondary', label);
      move.type = 'button';
      move.disabled = index + delta < 0 || index + delta >= draft.projects.length;
      move.addEventListener('click', () => {
        draft.projects.splice(index, 1);
        draft.projects.splice(index + delta, 0, project);
        saveDraft();
        renderProjects(project.id);
        projectsPanel.querySelector('[open] summary')?.focus();
      });
      order.append(move);
    }
    const remove = element('button', 'button secondary', 'Remove project');
    remove.type = 'button';
    remove.addEventListener('click', () => {
      if (!confirm(`Remove ${project.title || 'this project'} from your local draft?`)) return;
      draft.projects.splice(index, 1);
      saveDraft();
      renderProjects();
      byId('add-project').focus();
    });
    actions.append(order, remove);
    body.append(fields, evidence, actions);
    detail.append(title, body);
    return detail;
  }));
}

function displayDraft() {
  for (const field of profileFields) form.elements.namedItem(field).value = draft.profile[field] || '';
  byId('skills-data').value = draft.skills.map(({ title, items }) => `${title} | ${items.join(', ')}`).join('\n');
  updatePhoto();
  renderProjects();
}

function validatedContent() {
  const person = draft.profile;
  if (!person.name.trim()) throw new Error('Enter your name.');
  if (person.email && !emailAddress(person.email)) throw new Error('Enter a valid public email address.');
  if (person.phone && !phoneNumber(person.phone)) throw new Error('Enter a valid public phone number, including the country code for international use.');
  if (!externalUrl(person.github)) throw new Error('Enter a GitHub profile URL beginning with https://.');
  if (person.linkedIn && !externalUrl(person.linkedIn)) throw new Error('Enter a LinkedIn profile URL beginning with https://.');
  if (draft.skills.some(({ title, items }) => !title || !items.length)) throw new Error('Each skills line needs a group name and a list of skills.');
  for (const project of draft.projects) {
    if (!project.title.trim() || !project.category?.trim() || !project.summary?.trim() || !project.finding?.trim()) {
      throw new Error(`Enter a title, category, summary, and key finding for ${project.title || 'the new project'}.`);
    }
    if (!externalUrl(project.repository)) throw new Error(`Enter an HTTPS repository URL for ${project.title}.`);
    if (project.hub && !externalUrl(project.hub)) throw new Error(`Enter an HTTPS Intelligence Hub URL for ${project.title}.`);
    if (project.studio && !externalUrl(project.studio)) throw new Error(`Enter an HTTPS Launch Studio URL for ${project.title}.`);
    if (project.release && !externalUrl(project.release)) throw new Error(`Enter an HTTPS release URL for ${project.title}.`);
    for (const key of ['dataDownload', 'previousRelease', 'currentRelease', 'planner', 'monitor', 'compareRelease', 'sensitivity']) {
      if (project[key] && !externalUrl(project[key])) throw new Error(`Enter an HTTPS URL for ${project.title}.`);
    }
    if (project.image && !imageUrl(project.image)) throw new Error(`Use an HTTPS image URL or a path in assets for ${project.title}.`);
    if (project.evidence?.bars?.length) {
      const chart = project.evidence;
      if (!chart.title || !chart.unit || !project.metric || !project.metricLabel
        || chart.bars.some((bar) => !bar.label || !Number.isFinite(bar.value) || bar.value < 0)) {
        throw new Error(`Complete chart labels, positive or zero values, and the headline number for ${project.title}.`);
      }
    }
  }
  return `${JSON.stringify(draft, null, 2)}\n`;
}

async function resizePhoto(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a JPG, PNG, or WebP image under 10 MB.');
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    if (!side) throw new Error('That image could not be opened.');
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(640, side);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/webp', .86);
  } finally { URL.revokeObjectURL(url); }
}

function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const anchor = element('a');
  anchor.href = url;
  anchor.download = portfolioFile;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce(`${portfolioFile} downloaded.`);
}

try {
  published = await readPortfolio();
  draft = readDraft() || structuredClone(published);
  byId('open-github').href = githubEditUrl;
  displayDraft();
  form.hidden = false;
  for (const field of profileFields) {
    form.elements.namedItem(field).addEventListener('input', (event) => {
      draft.profile[field] = event.currentTarget.value;
      saveDraft();
    });
  }
  byId('skills-data').addEventListener('input', (event) => {
    draft.skills = parseSkills(event.currentTarget.value);
    saveDraft();
  });
  byId('add-project').addEventListener('click', () => {
    const id = `project-${crypto.randomUUID()}`;
    draft.projects.push({ id, title: '', tools: [] });
    saveDraft();
    renderProjects(id);
    projectsPanel.querySelector('[open] input')?.focus();
  });
  byId('photo-upload').addEventListener('change', async (event) => {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    input.disabled = true;
    writingPhoto = true;
    try {
      draft.profile.photo = await resizePhoto(file);
      updatePhoto();
      saveDraft();
      showError('');
      announce('Photo added to your local draft.');
    } catch (error) {
      showError(error.message);
    } finally {
      input.value = '';
      input.disabled = false;
      writingPhoto = false;
    }
  });
  byId('remove-photo').addEventListener('click', () => {
    draft.profile.photo = '';
    updatePhoto();
    saveDraft();
  });
  byId('restore-content').addEventListener('click', () => {
    if (writingPhoto || !confirm('Discard your local draft and restore the published portfolio?')) return;
    draft = structuredClone(published);
    try { localStorage.removeItem(draftKey); } catch { /* Restore displayed fields. */ }
    displayDraft();
    fallback.hidden = true;
    announce('Published content restored in the editor.');
  });

  const validOrReport = () => {
    try {
      if (writingPhoto) throw new Error('Wait for the profile photo to finish loading.');
      const content = validatedContent();
      showError('');
      return content;
    } catch (error) {
      showError(error.message);
      byId('editor-error').scrollIntoView({ block: 'center' });
      return '';
    }
  };
  byId('preview-draft').addEventListener('click', (event) => {
    if (!validOrReport() || !saveDraft()) event.preventDefault();
  });
  byId('download-content').addEventListener('click', () => {
    const content = validOrReport();
    if (content) download(content);
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const content = validOrReport();
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      fallback.hidden = true;
      announce('Content copied. Open the GitHub editor to replace portfolio.json and commit your changes.');
    } catch {
      fallback.value = content;
      fallback.hidden = false;
      fallback.focus();
      fallback.select();
      announce('Copy the selected content below or download the JSON.');
    }
  });
} catch (error) {
  showError(error.message);
}
