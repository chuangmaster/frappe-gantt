import { getTasks, checkCircularDependency } from './store.js';

export function updateStats() {
  const tasks = getTasks();
  const total = tasks.length;
  
  let totalProgress = 0;
  let activeTasksCount = 0;
  const now = new Date();

  tasks.forEach(t => {
    totalProgress += Number(t.progress || 0);
    const start = new Date(t.start);
    const end = new Date(t.end);
    if (now >= start && now <= end && t.progress < 100) {
      activeTasksCount++;
    }
  });

  const averageProgress = total > 0 ? Math.round(totalProgress / total) : 0;

  document.getElementById('stat-total').textContent = total;
  document.getElementById('stat-progress').textContent = `${averageProgress}%`;
  document.getElementById('stat-active').textContent = activeTasksCount;
}

export function populateDependencyDropdown(currentTaskId = null) {
  const select = document.getElementById('task-dependency');
  const tasks = getTasks();
  
  // Clear select, keep only "None"
  select.innerHTML = '<option value="">無</option>';
  
  tasks.forEach(t => {
    // Cannot depend on self
    if (t.id !== currentTaskId) {
      const option = document.createElement('option');
      option.value = t.id;
      option.textContent = t.name;
      select.appendChild(option);
    }
  });
}

const modal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');

export function openModal(task = null) {
  modal.classList.add('show');
  
  const progressRange = document.getElementById('task-progress');
  const progressVal = document.getElementById('progress-val');
  
  if (task) {
    document.getElementById('modal-title').textContent = '編輯任務';
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-name').value = task.name;
    document.getElementById('task-start').value = task.start;
    document.getElementById('task-end').value = task.end;
    progressRange.value = task.progress;
    progressVal.textContent = `${task.progress}%`;
    
    populateDependencyDropdown(task.id);
    document.getElementById('task-dependency').value = task.dependencies || '';
    
    // Select correct color checkbox
    const customClass = task.custom_class || 'gantt-indigo';
    const colorRadio = document.querySelector(`input[name="task-class"][value="${customClass}"]`);
    if (colorRadio) colorRadio.checked = true;

    document.getElementById('btn-delete').classList.remove('hidden');
  } else {
    document.getElementById('modal-title').textContent = '新增專案任務';
    taskForm.reset();
    document.getElementById('task-id').value = '';
    progressVal.textContent = '0%';
    populateDependencyDropdown();
    document.getElementById('btn-delete').classList.add('hidden');
  }
}

export function closeModal() {
  modal.classList.remove('show');
  taskForm.reset();
}

// Hook up event listeners for inputs
document.getElementById('task-progress').addEventListener('input', (e) => {
  document.getElementById('progress-val').textContent = `${e.target.value}%`;
});

document.getElementById('btn-close-modal').addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});
