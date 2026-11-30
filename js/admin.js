(() => {
  const $ = selector => document.querySelector(selector);
  const setupNotice = $('#setup-notice'), loginCard = $('#login-card'), editor = $('#editor');
  const loginForm = $('#login-form'), loginStatus = $('#login-status'), editorStatus = $('#editor-status');
  const photoList = $('#photo-list'), categoryList = $('#category-list'), uploadCategory = $('#upload-category');
  let catalog = { categories: [], items: [] }, dirty = false;

  const say = (element, message, error = false) => { element.textContent = message; element.classList.toggle('is-error', error); };
  const slugify = text => text.normalize('NFKD').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
  const escapeText = text => String(text || '');
  const api = async (url, options = {}) => {
    const response = await fetch(url, { credentials: 'same-origin', ...options, headers: { ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }), ...(options.headers || {}) } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
    return data;
  };

  function markDirty() { dirty = true; say(editorStatus, 'Unsaved changes · save gallery to publish them.'); }

  function renderCategories() {
    categoryList.replaceChildren(); uploadCategory.replaceChildren();
    catalog.categories.forEach(category => {
      const count = catalog.items.filter(item => item.category === category.id).length;
      const chip = document.createElement('span'); chip.className = 'category-chip';
      const label = document.createElement('span'); label.textContent = category.label;
      const total = document.createElement('small'); total.textContent = `${count} ${count === 1 ? 'frame' : 'frames'}`;
      chip.append(label, total);
      const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', `Remove ${category.label} category`); remove.title = count ? 'Move or remove its frames first' : 'Remove category'; remove.disabled = count > 0;
      remove.addEventListener('click', () => { catalog.categories = catalog.categories.filter(item => item.id !== category.id); render(); markDirty(); });
      chip.append(remove); categoryList.append(chip);
      const option = document.createElement('option'); option.value = category.id; option.textContent = category.label; uploadCategory.append(option);
    });
  }

  function field(labelText, value, className, onInput, multiline = false) {
    const wrapper = document.createElement('label'); if (className) wrapper.className = className;
    wrapper.append(document.createTextNode(labelText));
    const control = multiline ? document.createElement('textarea') : document.createElement('input');
    control.value = escapeText(value); if (!multiline) control.type = 'text';
    control.maxLength = labelText === 'ALT DESCRIPTION' ? 180 : 100;
    control.addEventListener('input', () => onInput(control.value));
    wrapper.append(control); return wrapper;
  }

  function render() {
    renderCategories(); photoList.replaceChildren();
    $('#photo-count').textContent = String(catalog.items.length);
    catalog.items.forEach((item, index) => {
      const card = document.createElement('article'); card.className = 'photo-card';
      const image = document.createElement('img'); image.className = 'photo-thumb'; image.src = item.image; image.alt = ''; image.loading = 'lazy';
      const fields = document.createElement('div'); fields.className = 'photo-fields';
      fields.append(field('CAPTION', item.caption, '', value => { item.caption = value; markDirty(); }));
      const categoryLabel = document.createElement('label'); categoryLabel.append(document.createTextNode('CATEGORY'));
      const select = document.createElement('select');
      catalog.categories.forEach(category => { const option = document.createElement('option'); option.value = category.id; option.textContent = category.label; option.selected = item.category === category.id; select.append(option); });
      select.addEventListener('change', () => { item.category = select.value; renderCategories(); markDirty(); }); categoryLabel.append(select); fields.append(categoryLabel);
      fields.append(field('ALT DESCRIPTION', item.alt, 'wide-field', value => { item.alt = value; markDirty(); }));
      const source = document.createElement('p'); source.className = 'photo-src wide-field'; source.textContent = item.image; fields.append(source);
      const actions = document.createElement('div'); actions.className = 'photo-actions';
      const number = document.createElement('span'); number.className = 'photo-number'; number.textContent = String(index + 1).padStart(2, '0');
      const moves = document.createElement('div'); moves.className = 'move-actions';
      [['↑','Move up',-1],['↓','Move down',1]].forEach(([glyph,title,direction]) => { const button = document.createElement('button'); button.type = 'button'; button.textContent = glyph; button.title = title; button.setAttribute('aria-label', `${title}: ${item.caption}`); button.disabled = index + direction < 0 || index + direction >= catalog.items.length; button.addEventListener('click', () => { const [moved] = catalog.items.splice(index, 1); catalog.items.splice(index + direction, 0, moved); render(); markDirty(); }); moves.append(button); });
      const remove = document.createElement('button'); remove.type = 'button'; remove.className = 'remove-photo'; remove.textContent = '×'; remove.title = 'Remove from gallery'; remove.setAttribute('aria-label', `Remove ${item.caption} from gallery`); remove.addEventListener('click', () => { catalog.items.splice(index, 1); render(); markDirty(); });
      actions.append(number, moves, remove); card.append(image, fields, actions); photoList.append(card);
    });
  }

  async function openEditor() {
    loginCard.hidden = true; setupNotice.hidden = true; editor.hidden = false;
    try { catalog = await api('/api/admin/gallery'); render(); say(editorStatus, 'Gallery loaded · your changes are saved when you choose Save Gallery.'); }
    catch (error) { editor.hidden = true; loginCard.hidden = false; say(loginStatus, error.message, true); }
  }

  async function checkSession() {
    try {
      const session = await api('/api/auth/session');
      setupNotice.hidden = session.configured;
      if (!session.configured) { loginCard.hidden = true; return; }
      if (session.authenticated) await openEditor(); else loginCard.hidden = false;
    } catch { loginCard.hidden = false; say(loginStatus, 'Could not reach the admin API. Run this project with Vercel Dev or open its Vercel deployment.', true); }
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault(); const button = loginForm.querySelector('button[type="submit"]'); button.disabled = true; say(loginStatus, 'Checking your password…');
    try { await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ password: new FormData(loginForm).get('password') }) }); loginForm.reset(); await openEditor(); }
    catch (error) { say(loginStatus, error.message, true); }
    finally { button.disabled = false; }
  });

  $('#logout-button').addEventListener('click', async () => { try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } catch {} editor.hidden = true; loginCard.hidden = false; say(loginStatus, 'You are signed out.'); });

  $('#add-category-button').addEventListener('click', () => {
    const input = $('#new-category'), label = input.value.trim(), id = slugify(label);
    if (!label) return say(editorStatus, 'Enter a category name first.', true);
    if (!id) return say(editorStatus, 'Use letters or numbers for the category name.', true);
    if (catalog.categories.some(category => category.id === id)) return say(editorStatus, 'That category already exists.', true);
    catalog.categories.push({ id, label: label.toUpperCase().slice(0, 40) }); input.value = ''; render(); markDirty(); say(editorStatus, 'Category added · save gallery to publish it.');
  });

  $('#photo-files').addEventListener('change', async event => {
    const files = [...event.target.files]; event.target.value = '';
    for (const file of files) {
      if (file.size > 4 * 1024 * 1024) { say(editorStatus, `${file.name} is over 4 MB. Resize it and try again.`, true); continue; }
      if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)) { say(editorStatus, `${file.name} is not a supported image format.`, true); continue; }
      say(editorStatus, `Uploading ${file.name}…`);
      const form = new FormData(); form.append('image', file, file.name);
      try {
        const result = await api('/api/admin/upload', { method: 'POST', body: form });
        const title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
        catalog.items.push({ category: uploadCategory.value || catalog.categories[0]?.id, image: result.url, alt: title ? `Photograph: ${title}`.slice(0,180) : 'Photograph', caption: title.toUpperCase().slice(0,100) || 'NEW FRAME', className: 'gallery-item' });
        render(); markDirty(); say(editorStatus, `${file.name} uploaded · choose its caption and category, then save the gallery.`);
      } catch (error) { say(editorStatus, error.message, true); }
    }
  });

  document.querySelectorAll('.save-button').forEach(button => button.addEventListener('click', async () => {
    if (!catalog.categories.length) return say(editorStatus, 'Add at least one category before saving.', true);
    if (catalog.items.some(item => !item.caption.trim() || !catalog.categories.some(category => category.id === item.category))) return say(editorStatus, 'Every photo needs a caption and an existing category.', true);
    button.disabled = true; say(editorStatus, 'Saving your gallery…');
    try { const result = await api('/api/admin/gallery', { method: 'PUT', body: JSON.stringify(catalog) }); dirty = false; say(editorStatus, `Saved · ${result.count} photographs are now on the portfolio.`); }
    catch (error) { say(editorStatus, error.message, true); }
    finally { document.querySelectorAll('.save-button').forEach(item => item.disabled = false); }
  }));

  addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
  checkSession();
})();
