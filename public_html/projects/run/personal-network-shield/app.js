import { snapshot, savePolicy, resetWorkspace, exportFile } from './workspace.js';
const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const pages = {
  overview: ['Overview', '◈'],
  devices: ['Device profiles', '▣'],
  groups: ['Access groups', '⊞'],
  resources: ['Private resources', '⬡'],
  dns: ['DNS filtering', '≋'],
  deploy: ['Deployments', '⇧'],
  audit: ['Audit log', '≡'],
};
const singular = {
  devices: 'device profile',
  groups: 'access group',
  resources: 'private resource',
};
let state,
  page = 'overview',
  submitAction,
  timer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 5500);
}
function refresh() {
  state = snapshot();
  $('shell').hidden = false;
  render();
}
const button = (label, action, id = '', cls = 'secondary') =>
  '<button class="' +
  cls +
  '" data-action="' +
  action +
  '" data-id="' +
  esc(id) +
  '">' +
  esc(label) +
  '</button>';
const panel = (title, content, extra = '') =>
  '<section class="panel"><div class="panelhead"><h2>' +
  esc(title) +
  '</h2>' +
  extra +
  '</div>' +
  content +
  '</section>';
const pill = (s, off = false) =>
  '<span class="pill' + (off ? ' warn' : '') + '">' + esc(s) + '</span>';
const row = (name, detail, action = '') =>
  '<div class="row"><div><strong>' +
  esc(name) +
  '</strong><small>' +
  esc(detail) +
  '</small></div><div class="bar">' +
  action +
  '</div></div>';
const empty = (msg) => '<p class="empty">' + esc(msg) + '</p>';
function eventList(n) {
  return (
    state.events
      .slice(0, n)
      .map((e) => row(e.message, new Date(e.at).toLocaleString()))
      .join('') || empty('Changes will appear here when policies are saved or published.')
  );
}
function serviceRows() {
  return [
    ['Private access','Headscale access grants'],
    ['DNS filtering','AdGuard Home block rules'],
    ['Device management','Platform-specific profiles'],
  ].map(([name,detail]) => row(name,detail,pill('Export only'))).join('');
}
function overview() {
  const p = state.policy;
  const stats = [
    ['devices', 'Device profiles', p.devices.length],
    ['resources', 'Private resources', p.resources.length],
    ['groups', 'Access groups', p.groups.length],
  ];
  return (
    '<section class="hero"><div><h2>Access policy</h2><p>' +
    (p.devices.length
      ? 'Manage access from devices and workloads to approved resources.'
      : 'Start with a private resource and access group, then assign a device.') +
    '</p></div><div class="path" aria-hidden="true"><span class="node">▣</span><i></i><span class="node middle">◈</span><i></i><span class="node">⬡</span></div></section><div class="stats">' +
    stats
      .map(
        ([key, label, num]) =>
          '<button class="stat" data-action="nav" data-id="' +
          key +
          '"><span>' +
          label +
          '</span><span class="icon">' +
          pages[key][1] +
          '</span><strong>' +
          num +
          '</strong></button>',
      )
      .join('') +
    '</div><div class="split">' +
    panel('Service connections', serviceRows(), button('View exports', 'nav', 'deploy', 'quiet')) +
    panel('Recent activity', eventList(4), button('View log', 'nav', 'audit', 'quiet')) +
    '</div>'
  );
}
function listPage() {
  const p = state.policy;
  const rows = p[page]
    .map((item) => {
      let detail,
        actions =
          button('Edit', 'edit', item.id, 'quiet') + button('Remove', 'remove', item.id, 'quiet');
      if (page === 'devices') {
        detail = [
          state.platforms[item.platform || 'windows'].name,
          state.environments[item.environment || 'local'],
          p.groups.find((g) => g.id === item.group).name,
          item.account,
          item.serial,
        ]
          .filter(Boolean)
          .join(' · ');
        actions =
          pill(
            item.enabled ? 'Access enabled in policy' : 'Access suspended in policy',
            !item.enabled,
          ) + actions;
      }
      if (page === 'groups')
        detail =
          item.resources.map((id) => p.resources.find((r) => r.id === id).name).join(', ') ||
          'No private resource grants';
      if (page === 'resources') detail = item.host + ':' + item.port + ' · tag:app-' + item.id;
      return row(item.name, detail, actions);
    })
    .join('');
  return panel(
    pages[page][0] + ' (' + p[page].length + ')',
    '<div class="list">' +
      (rows || empty('No ' + pages[page][0].toLowerCase() + ' configured.')) +
      '</div>',
  );
}
function dns() {
  return panel(
    'Organization blocklist',
    '<p class="hint">Each domain rule covers its subdomains. AdGuard Home applies these alongside its enabled filter subscriptions.</p><div class="detail">' +
      (state.policy.blocked.map((h) => row(h, 'Block domain and subdomains')).join('') ||
        empty('No custom domains blocked.')) +
      '</div>',
  );
}
function download(label,path) {
  return button(label,'download',path,'quiet');
}
function downloadFile(path) {
  try {
    const file = exportFile(path);
    const url = URL.createObjectURL(new Blob([file.text],{type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  } catch (error) { toast(error.message); }
}
function deploy() {
  const rows = state.policy.devices.filter(d=>d.enabled).map(device=>{
    const spec=state.platforms[device.platform || 'windows'];
    let actions=download('Enrollment guide','guide/'+device.id);
    if (['kiosk','compose'].includes(spec.profile) || (spec.profile==='chrome' && device.sites.length))
      actions+=download('Device profile','profile/'+device.id);
    return row(device.name,spec.name,actions);
  });
  return panel('Export revision '+state.revision,
    '<p class="hint">Download files generated from the policy in this tab. This demo uses sample devices and has no connected services.</p>'+
    row('Private access','Headscale grants',download('Export JSON','access'))+
    row('DNS filtering','AdGuard custom rules',download('Export rules','dns'))+
    rows.join(''));
}
function render() {
  $('nav').innerHTML = Object.entries(pages)
    .map(
      ([key, [name, symbol]]) =>
        (key === 'overview'
          ? '<p class="group-label">WORKSPACE</p>'
          : key === 'devices'
            ? '<p class="group-label">POLICIES</p>'
            : key === 'deploy'
              ? '<p class="group-label">OPERATIONS</p>'
              : '') +
        '<button data-action="nav" data-id="' +
        key +
        '" class="' +
        (page === key ? 'active' : '') +
        '" ' +
        (page === key ? 'aria-current="page"' : '') +
        '><span class="icon" aria-hidden="true">' +
        symbol +
        '</span>' +
        name +
        '</button>',
    )
    .join('');
  $('crumb').textContent = pages[page][0];
  $('title').textContent = page === 'overview' ? 'Workspace overview' : pages[page][0];
  $('eyebrow').textContent = 'POLICY REVISION ' + state.revision;
  const primary = $('primary');
  primary.hidden = false;
  if (singular[page]) {
    primary.textContent = 'Add ' + singular[page];
    primary.onclick = () => edit();
  } else if (page === 'dns') {
    primary.textContent = 'Edit blocklist';
    primary.onclick = () => editDns();
  } else if (page === 'overview') {
    primary.textContent = 'Manage resources';
    primary.onclick = () => navigate('resources');
  } else primary.hidden = true;
  $('content').innerHTML =
    page === 'overview'
      ? overview()
      : page === 'dns'
        ? dns()
        : page === 'deploy'
          ? deploy()
          : page === 'audit'
            ? panel('Change history', eventList(100))
            : listPage();
}
function navigate(next) {
  if (!pages[next]) return;
  page = next;
  history.replaceState(null, '', '#' + page);
  render();
}
function modal(title, fields, callback, submit = 'Save changes') {
  $('formTitle').textContent = title;
  $('fields').innerHTML = fields;
  $('formError').textContent = '';
  $('submit').textContent = submit;
  submitAction = callback;
  $('dialog').showModal();
}
const field = (name, label, value = '', attrs = '') =>
  '<label>' +
  esc(label) +
  '<input name="' +
  name +
  '" value="' +
  esc(value) +
  '" ' +
  attrs +
  ' required></label>';
const area = (name, label, value, req = true) =>
  '<label>' +
  esc(label) +
  '<textarea name="' +
  name +
  '" ' +
  (req ? 'required' : '') +
  '>' +
  esc(value) +
  '</textarea></label>';
const lines = (v) =>
  v
    .split(/[\n,]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
function options(entries, selected) {
  return entries
    .map(
      ([id, label]) =>
        '<option value="' +
        esc(id) +
        '"' +
        (id === selected ? ' selected' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('');
}
function platformFields(platform, current) {
  const spec = state.platforms[platform];
  let fields =
    '<label>Hosting environment<select name="environment">' +
    options(
      spec.hosts.map((id) => [id, state.environments[id]]),
      current.environment || 'local',
    ) +
    '</select></label>';
  if (spec.profile === 'kiosk') {
    fields +=
      field('serial', 'BIOS serial number', current.serial) +
      field('account', 'Employee Entra sign-in', current.account, 'type="email"') +
      area('sites', 'Approved HTTPS hosts, home page first', (current.sites || []).join('\n'));
  }
  if (spec.profile === 'chrome') {
    fields += area(
      'sites',
      'Approved Chrome hosts (optional, one per line)',
      (current.sites || []).join('\n'),
      false,
    );
  }
  return fields;
}
async function save(next, revision) {
  savePolicy(next, revision);
  await refresh();
  toast('Policy saved');
}
function edit(id) {
  const type = page,
    previous = state.policy[type].find((d) => d.id === id),
    current = previous || {},
    revision = state.revision;
  if (type === 'devices' && !state.policy.groups.length) {
    modal(
      'Create an access group first',
      '<p class="hint">Each device needs a group. You can start with an empty group.</p>',
      () => navigate('groups'),
      'Open access groups',
    );
    return;
  }
  let fields =
    field('name', 'Display name', current.name, 'maxlength="80"') +
    field(
      'id',
      'Policy ID',
      current.id,
      'pattern="[a-z][a-z0-9\\-]{0,29}" placeholder="e.g. operations" ' +
        (previous ? 'readonly' : ''),
    );
  if (type === 'resources')
    fields +=
      field('host', 'Resource hostname', current.host, 'placeholder="portal.company.example"') +
      field('port', 'TCP port', current.port || 443, 'type="number" min="1" max="65535"');
  if (type === 'groups')
    fields +=
      '<p class="hint">Granted private resources</p>' +
      state.policy.resources
        .map(
          (r) =>
            '<label class="check"><input name="resources" type="checkbox" value="' +
            esc(r.id) +
            '" ' +
            (current.resources?.includes(r.id) ? 'checked' : '') +
            '>' +
            esc(r.name) +
            '</label>',
        )
        .join('');
  if (type === 'devices')
    fields +=
      '<label>Platform<select name="platform">' +
      options(
        Object.entries(state.platforms).map(([id, spec]) => [id, spec.name]),
        current.platform || 'windows',
      ) +
      '</select></label><div id="platformFields">' +
      platformFields(current.platform || 'windows', current) +
      '</div>' +
      '<label>Access group<select name="group">' +
      state.policy.groups
        .map(
          (g) =>
            '<option value="' +
            esc(g.id) +
            '" ' +
            (current.group === g.id ? 'selected' : '') +
            '>' +
            esc(g.name) +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      '<label class="check"><input type="checkbox" name="enabled" ' +
      (current.enabled !== false ? 'checked' : '') +
      '>Enable private access grants</label>';
  modal((previous ? 'Edit ' : 'Add ') + singular[type], fields, async (form) => {
    const data = new FormData(form),
      item = { id: data.get('id').trim(), name: data.get('name').trim() };
    if (type === 'resources')
      Object.assign(item, {
        host: data.get('host').trim().toLowerCase(),
        port: Number(data.get('port')),
      });
    if (type === 'groups') item.resources = data.getAll('resources');
    if (type === 'devices') {
      Object.assign(item, {
        platform: data.get('platform'),
        environment: data.get('environment'),
        group: data.get('group'),
        enabled: data.has('enabled'),
      });
      if (data.has('sites')) item.sites = lines(data.get('sites'));
      if (item.platform === 'windows') {
        item.serial = data.get('serial').trim().toUpperCase();
        item.account = data.get('account').trim();
      }
    }
    const next = structuredClone(state.policy);
    if (previous) next[type][next[type].findIndex((r) => r.id === id)] = item;
    else next[type].push(item);
    await save(next, revision);
  });
  if (type === 'devices') {
    $('form').elements.platform.onchange = (e) => {
      $('platformFields').innerHTML = platformFields(e.target.value, current);
    };
  }
}
function editDns() {
  const rev = state.revision;
  modal(
    'Edit DNS blocklist',
    area('domains', 'Domains, one per line', state.policy.blocked.join('\n'), false),
    async (form) => {
      const next = structuredClone(state.policy);
      next.blocked = lines(new FormData(form).get('domains'));
      await save(next, rev);
    },
  );
}
function remove(id) {
  const type = page,
    rev = state.revision;
  modal(
    'Remove ' + singular[type],
    '<p>Remove <strong>' +
      esc(state.policy[type].find((r) => r.id === id).name) +
      '</strong> from the saved policy?</p>',
    async () => {
      const next = structuredClone(state.policy);
      next[type] = next[type].filter((r) => r.id !== id);
      await save(next, rev);
    },
    'Remove',
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const { action, id } = b.dataset;
  ({ nav: navigate, edit, remove, download: downloadFile })[action]?.(id);
});
$('form').onsubmit = async (e) => {
  e.preventDefault();
  $('submit').disabled = true;
  try {
    await submitAction(e.target);
    $('dialog').close();
  } catch (error) {
    $('formError').textContent = error.message;
  } finally {
    $('submit').disabled = false;
  }
};
$('cancel').onclick = $('close').onclick = () => $('dialog').close();
$('logout').onclick = () => modal('Reset demo workspace',
  '<p>Replace your edits in this tab with the original sample policy?</p>',() => {
    resetWorkspace();
    page='overview';
    history.replaceState(null,'','#overview');
    refresh();
  },'Reset workspace');
const initialPage = location.hash.slice(1);
if (Object.hasOwn(pages,initialPage)) page=initialPage;
refresh();
