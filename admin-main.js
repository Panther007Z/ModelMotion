/* Extracted from admin.html; original inline script preserved verbatim. */

import { supabase } from './auth.js';

function applyTheme(theme) {
  if (!theme) return;
  document.documentElement.style.setProperty('--accent', theme);
}

window.addEventListener('storage', (event) => {
  if (event.key === 'mm_global_theme' && event.newValue) applyTheme(event.newValue);
});

const $ = id => document.getElementById(id);
const number = value => new Intl.NumberFormat().format(Number(value || 0));
const modelLabel = id => id === 'mclaren-mp4-4' ? 'McLaren MP4/4' : id === 'custom-upload' ? 'Custom GLB upload' : (id || 'Unknown model');
const featureLabel = value => ({
  isolate:'Isolate component',show_all:'Show all components',return:'Return component',
  reassemble:'Reassemble model',measurement:'Point-to-point measurement',
  fullscreen:'Fullscreen view',fit_view:'Fit model to view',part_lock:'Part Lock',part_snap:'Part Snap',
  favorite:'Save favourite',mobile_controls:'Mobile controls',mobile_inspector:'Mobile inspector',
  display_exterior:'Exterior display',display_xray:'X-Ray display',display_framework:'Framework display',
  explosion_slider:'Exploded view',clipping_x:'X-axis clipping',clipping_y:'Y-axis clipping',
  clipping_z:'Z-axis clipping',xray_opacity:'X-Ray opacity',camera_front:'Front camera',
  camera_side:'Side camera',camera_top:'Top camera',camera_isometric:'Isometric camera',
  save_layout:'Save layout',load_layout:'Load layout',export_model:'Export model',
  component_selection:'Component selection',assembly_filter:'Assembly filter'
}[value] || String(value || 'Other activity').replaceAll('_',' '));

function showStatus(message) {
  $('statusBox').textContent = message;
  $('statusBox').classList.add('visible');
}
function hideStatus() {
  $('statusBox').textContent = '';
  $('statusBox').classList.remove('visible');
}
function durationLabel(seconds) {
  const value = Number(seconds || 0);
  if (value < 60) return Math.round(value) + ' sec';
  const minutes = Math.floor(value / 60);
  const remaining = Math.round(value % 60);
  return minutes + 'm ' + remaining + 's';
}
function timeLabel(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
}
function renderRankings(target, rows, key, valueKey, formatter) {
  const container = $(target);
  container.replaceChildren();
  if (!rows?.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'No data recorded yet.';
    container.appendChild(empty);
    return;
  }
  const max = Math.max(1, ...rows.map(row => Number(row[valueKey] || 0)));
  rows.forEach((row, index) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'rank-row-wrap';
    wrapper.style.setProperty('--rank-delay', Math.min(index, 9) * 55 + 'ms');
    const rowEl = document.createElement('div');
    rowEl.className = 'rank-row';
    const name = document.createElement('div');
    name.className = 'rank-name';
    name.textContent = formatter(row[key]);
    const value = document.createElement('div');
    value.className = 'rank-value';
    value.textContent = number(row[valueKey]);
    rowEl.append(name, value);
    const track = document.createElement('div');
    track.className = 'rank-track';
    const fill = document.createElement('div');
    fill.className = 'rank-fill';
    fill.style.width = (Number(row[valueKey] || 0) / max * 100) + '%';
    track.appendChild(fill);
    wrapper.append(rowEl, track);
    container.appendChild(wrapper);
  });
}
function renderDaily(rows) {
  const chart = $('dailyChart');
  chart.replaceChildren();
  if (!rows?.length) {
    const empty = document.createElement('div');
    empty.className = 'chart-empty';
    empty.textContent = 'No analytics recorded yet.';
    chart.appendChild(empty);
    return;
  }
  const recent = rows.slice(-30);
  const max = Math.max(1, ...recent.flatMap(row => [Number(row.viewer_opens || 0), Number(row.registrations || 0)]));
  recent.forEach((row, index) => {
    const column = document.createElement('div');
    column.className = 'chart-column';
    column.style.setProperty('--chart-delay', Math.min(index, 22) * 18 + 'ms');
    const bars = document.createElement('div');
    bars.className = 'chart-bars';
    const signups = document.createElement('div');
    signups.className = 'chart-bar';
    signups.style.height = Math.max(2, Number(row.registrations || 0) / max * 100) + '%';
    const views = document.createElement('div');
    views.className = 'chart-bar views';
    views.style.height = Math.max(2, Number(row.viewer_opens || 0) / max * 100) + '%';
    bars.append(signups, views);
    const label = document.createElement('span');
    label.className = 'chart-label';
    const date = new Date(row.date + 'T12:00:00');
    label.textContent = index === 0 || index === recent.length - 1 || index % Math.ceil(recent.length / 7) === 0
      ? date.toLocaleDateString([], {month:'numeric',day:'numeric'})
      : '';
    column.append(bars, label);
    column.title = date.toLocaleDateString() + ': ' + number(row.visitors) + ' visitors, ' + number(row.viewer_opens) + ' viewer opens, ' + number(row.registrations) + ' registrations';
    chart.appendChild(column);
  });
}
let recentActivityRows = [];
function activityDescription(item) {
  const activity = ({
    page_view:'Page visit',viewer_open:'Viewer opened',viewer_exit:'Viewer session ended',
    viewer_feature:'Viewer feature',signup_completed:'New registration',session_start:'New session',
    session_end:'Session ended'
  })[item.event_name] || item.event_name || 'Activity';
  const details = item.model_id ? modelLabel(item.model_id) : item.feature ? featureLabel(item.feature) : item.page || '—';
  return {activity, details, time:timeLabel(item.created_at)};
}
function activityGroup(item) {
  const name = String(item.event_name || '');
  if (name.startsWith('viewer_')) return 'viewer';
  if (name.startsWith('session_')) return 'sessions';
  if (name === 'signup_completed') return 'accounts';
  return 'pages';
}
function renderActivity(rows) {
  recentActivityRows = Array.isArray(rows) ? rows : [];
  const body = $('activityRows');
  body.replaceChildren();
  const query = ($('activitySearch')?.value || '').trim().toLowerCase();
  const type = $('activityType')?.value || 'all';
  const visible = recentActivityRows.filter(item => {
    if (type !== 'all' && activityGroup(item) !== type) return false;
    const desc = activityDescription(item);
    return !query || [desc.activity, desc.details, desc.time].some(value => String(value).toLowerCase().includes(query));
  });
  $('activityCount').textContent = visible.length + ' of ' + recentActivityRows.length + ' recent events';
  $('exportActivityBtn').disabled = visible.length === 0;
  if (!visible.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 3;
    td.className = 'empty';
    td.textContent = recentActivityRows.length ? 'No recent events match these filters.' : 'No recent activity.';
    tr.appendChild(td);
    body.appendChild(tr);
    return;
  }
  visible.forEach(item => {
    const desc = activityDescription(item);
    const tr = document.createElement('tr');
    const activity = document.createElement('td');
    activity.textContent = desc.activity;
    const details = document.createElement('td');
    details.textContent = desc.details;
    const time = document.createElement('td');
    time.textContent = desc.time;
    tr.append(activity, details, time);
    body.appendChild(tr);
  });
}
function csvCell(value) {
  let text = String(value ?? '');
  if (/^[=+@]/.test(text) || text.startsWith('\t') || text.startsWith('\r')) text = "'" + text;
  return '"' + text.replaceAll('"','""') + '"';
}
function exportVisibleActivity() {
  const query = ($('activitySearch')?.value || '').trim().toLowerCase();
  const type = $('activityType')?.value || 'all';
  const rows = recentActivityRows.filter(item => {
    if (type !== 'all' && activityGroup(item) !== type) return false;
    const desc = activityDescription(item);
    return !query || [desc.activity, desc.details, desc.time].some(value => String(value).toLowerCase().includes(query));
  });
  if (!rows.length) return;
  const lines = [['Activity','Details','Time'], ...rows.map(item => {
    const desc = activityDescription(item);
    return [desc.activity, desc.details, desc.time];
  })].map(row => row.map(csvCell).join(','));
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'modelmotion-recent-activity.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('activitySearch').addEventListener('input', () => renderActivity(recentActivityRows));
$('activityType').addEventListener('change', () => renderActivity(recentActivityRows));
$('exportActivityBtn').addEventListener('click', exportVisibleActivity);
async function loadAnalytics() {
  $('loading').hidden = false;
  $('dashboard').hidden = true;
  hideStatus();

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData?.user) {
    window.location.href = 'account.html';
    return;
  }

  const days = Number($('periodSelect').value || 30);
  const { data, error } = await supabase.rpc('mm_admin_analytics_summary', { p_days: days });
  $('loading').hidden = true;

  if (error) {
    showStatus('Analytics could not be loaded. Check that your account has admin access and that the Supabase analytics setup has been completed. Details: ' + error.message);
    return;
  }

  const metrics = data?.metrics || {};
  $('totalAccounts').textContent = number(metrics.total_accounts);
  $('exploreVisitors').textContent = number(metrics.explore_visitors);
  $('viewerOpens').textContent = number(metrics.viewer_opens);
  $('registrations').textContent = number(metrics.registrations);
  $('avgViewerTime').textContent = durationLabel(metrics.avg_viewer_seconds);
  $('unregisteredSessions').textContent = number(metrics.unregistered_sessions);

  renderDaily(data.daily || []);
  renderRankings('modelRanking', data.top_models || [], 'model_id', 'views', modelLabel);
  renderRankings('featureRanking', data.feature_usage || [], 'feature', 'uses', featureLabel);
  renderActivity(data.recent_activity || []);

  $('dashboard').hidden = false;
  $('lastUpdated').textContent = 'LAST UPDATED · ' + new Date().toLocaleString([], {dateStyle:'medium',timeStyle:'short'});
}
function syncPeriodChoice() {
  document.querySelectorAll('input[name="periodChoice"]').forEach(input => {
    input.checked = input.value === $('periodSelect').value;
  });
}
document.querySelectorAll('input[name="periodChoice"]').forEach(input => {
  input.addEventListener('change', () => {
    if (!input.checked) return;
    $('periodSelect').value = input.value;
    loadAnalytics();
  });
});
$('periodSelect').addEventListener('change', () => {
  syncPeriodChoice();
  loadAnalytics();
});
syncPeriodChoice();
$('refreshBtn').addEventListener('click', async () => {
  const button = $('refreshBtn');
  button.disabled = true;
  button.textContent = 'Refreshing…';
  try { await loadAnalytics(); }
  finally { button.disabled = false; button.textContent = 'Refresh data ↻'; }
});
loadAnalytics().catch(error => {
  $('loading').hidden = true;
  showStatus('Could not load analytics: ' + (error?.message || error));
});
