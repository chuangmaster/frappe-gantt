import Gantt from 'frappe-gantt';
import 'frappe-gantt/dist/frappe-gantt.css';
import { getTasks, updateTask, getCategories } from './store.js';
import { openModal, updateStats } from './ui.js';

let ganttInstance = null;

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

// Bar colors come from user-defined categories, applied as a CSS variable per
// bar so style.css can render them without a fixed class per color.
function applyCategoryColors(tasks) {
  const categoryMap = new Map(getCategories().map(c => [c.id, c]));
  const ganttElement = document.getElementById('gantt-target');
  if (!ganttElement) return;

  tasks.forEach(t => {
    const category = categoryMap.get(t.category);
    const wrapper = ganttElement.querySelector(`.bar-wrapper[data-id="${t.id}"]`);
    if (wrapper && category) {
      wrapper.style.setProperty('--cat-color', category.color);
    }
  });
}

// Frappe-gantt only draws its built-in "today" highlight in Day view. This
// draws a line + date label across the chart in every view mode, so today is
// always visible on the chart itself, not just in the axis ticks.
function renderTodayMarker(gantt) {
  if (!gantt || !gantt.gantt_start || !gantt.$svg) return;

  const { options, tasks, dates } = gantt;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const hoursFromStart = (today - gantt.gantt_start) / (1000 * 60 * 60);
  const x = (hoursFromStart / options.step) * options.column_width;
  const gridWidth = dates.length * options.column_width;

  if (x < 0 || x > gridWidth) return;

  const height = options.header_height + options.padding +
    (options.bar_height + options.padding) * tasks.length;

  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');

  const group = createSvgEl('g', { class: 'today-marker' });
  group.style.pointerEvents = 'none';

  group.appendChild(createSvgEl('line', {
    class: 'today-marker-line',
    x1: x, x2: x, y1: 0, y2: height
  }));

  const label = createSvgEl('text', {
    class: 'today-marker-label',
    x, y: options.header_height - 8,
    'text-anchor': 'middle'
  });
  label.textContent = `今天 ${month}/${day}`;
  group.appendChild(label);

  gantt.$svg.appendChild(group);
}

export function initGantt(viewMode = 'Day') {
  const ganttElement = document.getElementById('gantt-target');
  if (!ganttElement) return;

  const tasks = getTasks();

  // Map tasks to frappe-gantt requirement format
  const formattedTasks = tasks.map(t => ({
    id: t.id,
    name: t.name,
    start: t.start,
    end: t.end,
    progress: Number(t.progress),
    dependencies: t.dependencies || '',
    category: t.category
  }));

  // If no tasks, clear target HTML
  if (formattedTasks.length === 0) {
    ganttInstance = null;
    ganttElement.innerHTML = '<text x="20" y="40" fill="#94a3b8">目前沒有任務，請點擊右上角新增。</text>';
    return;
  }

  // Reuse ganttInstance to prevent listener memory leaks
  if (ganttInstance) {
    try {
      if (ganttInstance.options.view_mode !== viewMode) {
        ganttInstance.change_view_mode(viewMode);
      }
      ganttInstance.refresh(formattedTasks);
      applyCategoryColors(formattedTasks);
      renderTodayMarker(ganttInstance);
      return;
    } catch (e) {
      console.warn("Gantt refresh failed, attempting recreation:", e);
      ganttInstance = null;
    }
  }

  try {
    ganttInstance = new Gantt('#gantt-target', formattedTasks, {
      header_height: 50,
      column_width: 30,
      step: 24,
      view_modes: ['Day', 'Week', 'Month'],
      bar_height: 25,
      bar_corner_radius: 6,
      view_mode: viewMode,
      date_format: 'YYYY-MM-DD',
      language: 'zh',
      on_click: (task) => {
        // Open edit modal
        openModal(task);
      },
      on_date_change: (task, start, end) => {
        const startStr = formatDateString(start);
        const endStr = formatDateString(end);
        updateTask(task.id, { start: startStr, end: endStr });
        updateStats();
      },
      on_progress_change: (task, progress) => {
        updateTask(task.id, { progress: Math.round(progress) });
        updateStats();
      }
    });
    applyCategoryColors(formattedTasks);
    renderTodayMarker(ganttInstance);
  } catch (e) {
    console.error("Gantt error init", e);
  }
}

export function changeGanttView(mode) {
  if (ganttInstance) {
    ganttInstance.change_view_mode(mode);
  }
}

function formatDateString(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
