import { getTasks, checkCircularDependency } from './store.js';

let modal = null;
let taskForm = null;

export function initUI() {
  modal = document.getElementById('task-modal');
  taskForm = document.getElementById('task-form');

  // Hook up event listeners for inputs
  const progressInput = document.getElementById('task-progress');
  if (progressInput) {
    progressInput.addEventListener('input', (e) => {
      const val = document.getElementById('progress-val');
      if (val) val.textContent = `${e.target.value}%`;
    });
  }

  const closeBtn = document.getElementById('btn-close-modal');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }
}


export function updateStats() {
  const tasks = getTasks();
  const total = tasks.length;
  
  let totalProgress = 0;
  let activeTasksCount = 0;
  const now = new Date();

  // YYYY-MM-DD local format
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const date = String(now.getDate()).padStart(2, '0');
  const nowStr = `${year}-${month}-${date}`;

  tasks.forEach(t => {
    const progress = Number(t.progress || 0);
    totalProgress += progress;
    if (nowStr >= t.start && nowStr <= t.end && progress < 100) {
      activeTasksCount++;
    }
  });

  const averageProgress = total > 0 ? Math.round(totalProgress / total) : 0;

  const statTotal = document.getElementById('stat-total');
  const statProgress = document.getElementById('stat-progress');
  const statActive = document.getElementById('stat-active');

  if (statTotal) statTotal.textContent = total;
  if (statProgress) statProgress.textContent = `${averageProgress}%`;
  if (statActive) statActive.textContent = activeTasksCount;
}

export function populateDependencyDropdown(currentTaskId = null) {
  const select = document.getElementById('task-dependency');
  if (!select) return;

  const tasks = getTasks();
  
  // Clear select, keep only "None"
  select.innerHTML = '<option value="">無</option>';
  
  tasks.forEach(t => {
    // Cannot depend on self
    if (t.id !== currentTaskId) {
      const option = document.createElement('option');
      option.value = t.id;
      option.textContent = t.name;

      // Disable selection if it creates a cycle
      if (currentTaskId && checkCircularDependency(tasks, currentTaskId, t.id)) {
        option.disabled = true;
        option.textContent += ' (造成循環相依)';
      }
      select.appendChild(option);
    }
  });
}

export function openModal(task = null) {
  if (!modal) {
    modal = document.getElementById('task-modal');
    taskForm = document.getElementById('task-form');
  }
  if (!modal) return;

  modal.classList.add('active');
  
  const progressRange = document.getElementById('task-progress');
  const progressVal = document.getElementById('progress-val');
  
  if (task) {
    document.getElementById('modal-title').textContent = '編輯任務';
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-name').value = task.name;
    document.getElementById('task-start').value = task.start;
    document.getElementById('task-end').value = task.end;
    
    const progress = task.progress ?? 0;
    if (progressRange) progressRange.value = progress;
    if (progressVal) progressVal.textContent = `${progress}%`;
    
    populateDependencyDropdown(task.id);
    document.getElementById('task-dependency').value = task.dependencies || '';
    
    // Select correct color checkbox
    const customClass = task.custom_class || 'gantt-indigo';
    const colorRadio = document.querySelector(`input[name="task-class"][value="${customClass}"]`);
    if (colorRadio) colorRadio.checked = true;

    const deleteBtn = document.getElementById('btn-delete');
    if (deleteBtn) deleteBtn.classList.remove('hidden');
  } else {
    document.getElementById('modal-title').textContent = '新增專案任務';
    if (taskForm) taskForm.reset();
    document.getElementById('task-id').value = '';
    if (progressVal) progressVal.textContent = '0%';
    populateDependencyDropdown();
    
    const deleteBtn = document.getElementById('btn-delete');
    if (deleteBtn) deleteBtn.classList.add('hidden');
  }
}

export function closeModal() {
  if (modal) modal.classList.remove('active');
  if (taskForm) taskForm.reset();
}
