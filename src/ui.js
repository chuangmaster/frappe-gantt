import {
  getTasks, checkCircularDependency,
  getCategories, addCategory, updateCategory, deleteCategory
} from './store.js';

let modal = null;
let taskForm = null;
let categoryModal = null;

// Called after any category add/rename/recolor/delete so the gantt bars and
// stats stay in sync. Wired up by main.js, which owns the gantt lifecycle.
let onCategoriesChanged = () => {};

export function initUI(onCategoriesChangedCallback) {
  if (onCategoriesChangedCallback) onCategoriesChanged = onCategoriesChangedCallback;

  modal = document.getElementById('task-modal');
  taskForm = document.getElementById('task-form');
  categoryModal = document.getElementById('category-modal');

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

  renderLegend();
  renderCategoryPicker();
  initCategoryManager();
}

// --- Legend (dynamically reflects the user's own category names/colors) ---

export function renderLegend() {
  const legend = document.getElementById('gantt-legend');
  if (!legend) return;

  legend.innerHTML = '';
  getCategories().forEach(cat => {
    const item = document.createElement('span');
    item.className = 'legend-item';

    const dot = document.createElement('span');
    dot.className = 'legend-color';
    dot.style.backgroundColor = cat.color;

    item.appendChild(dot);
    item.append(` ${cat.name}`);
    legend.appendChild(item);
  });
}

// --- Category picker inside the task modal ---

function renderCategoryPicker(selectedId = null) {
  const picker = document.getElementById('category-picker');
  if (!picker) return;

  const categories = getCategories();
  const activeId = selectedId || categories[0]?.id;

  picker.innerHTML = '';
  categories.forEach(cat => {
    const label = document.createElement('label');
    label.className = 'color-option';
    label.title = cat.name;

    const input = document.createElement('input');
    input.type = 'radio';
    input.name = 'task-category';
    input.value = cat.id;
    input.className = 'color-radio sr-only';
    if (cat.id === activeId) input.checked = true;

    const preview = document.createElement('span');
    preview.className = 'color-preview';
    preview.style.backgroundColor = cat.color;

    label.appendChild(input);
    label.appendChild(preview);
    picker.appendChild(label);
  });
}

export function getSelectedCategoryId() {
  const checked = document.querySelector('input[name="task-category"]:checked');
  return checked ? checked.value : (getCategories()[0]?.id || '');
}

// --- Category Manager modal (add / rename / recolor / delete categories) ---

function initCategoryManager() {
  const openBtn = document.getElementById('btn-manage-categories');
  const openBtnModal = document.getElementById('btn-manage-categories-modal');
  const closeBtn = document.getElementById('btn-close-category-modal');
  const addForm = document.getElementById('category-add-form');

  [openBtn, openBtnModal].forEach(btn => {
    if (btn) btn.addEventListener('click', openCategoryManager);
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', closeCategoryManager);
  }

  if (categoryModal) {
    categoryModal.addEventListener('click', (e) => {
      if (e.target === categoryModal) closeCategoryManager();
    });
  }

  if (addForm) {
    addForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameInput = document.getElementById('category-name-input');
      const colorInput = document.getElementById('category-color-input');
      const name = nameInput.value.trim();
      if (!name) return;

      addCategory({
        id: `cat-${Date.now()}`,
        name,
        color: colorInput.value
      });

      nameInput.value = '';
      colorInput.value = '#4f46e5';
      renderCategoryList();
      renderLegend();
      renderCategoryPicker();
      onCategoriesChanged();
    });
  }

  renderCategoryList();
}

function renderCategoryList() {
  const list = document.getElementById('category-list');
  if (!list) return;

  const categories = getCategories();
  list.innerHTML = '';

  categories.forEach(cat => {
    const row = document.createElement('div');
    row.className = 'category-row';

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.className = 'category-color-input';
    colorInput.value = cat.color;
    colorInput.addEventListener('input', () => {
      updateCategory(cat.id, { color: colorInput.value });
      renderLegend();
      renderCategoryPicker(getSelectedCategoryId());
      onCategoriesChanged();
    });

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'form-input category-name-input';
    nameInput.value = cat.name;
    nameInput.addEventListener('change', () => {
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.value = cat.name;
        return;
      }
      updateCategory(cat.id, { name });
      renderLegend();
      renderCategoryPicker(getSelectedCategoryId());
      onCategoriesChanged();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn-icon-delete';
    deleteBtn.title = '刪除類別';
    deleteBtn.textContent = '×';
    deleteBtn.disabled = categories.length <= 1;
    deleteBtn.addEventListener('click', () => {
      if (categories.length <= 1) return;
      if (!confirm(`確定要刪除類別「${cat.name}」嗎？使用此類別的任務將改為其他類別。`)) return;
      deleteCategory(cat.id);
      renderCategoryList();
      renderLegend();
      renderCategoryPicker();
      onCategoriesChanged();
    });

    row.appendChild(colorInput);
    row.appendChild(nameInput);
    row.appendChild(deleteBtn);
    list.appendChild(row);
  });
}

export function openCategoryManager() {
  if (!categoryModal) categoryModal = document.getElementById('category-modal');
  if (!categoryModal) return;
  renderCategoryList();
  categoryModal.classList.add('active');
}

export function closeCategoryManager() {
  if (categoryModal) categoryModal.classList.remove('active');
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

    // Select correct category
    renderCategoryPicker(task.category);

    const deleteBtn = document.getElementById('btn-delete');
    if (deleteBtn) deleteBtn.classList.remove('hidden');
  } else {
    document.getElementById('modal-title').textContent = '新增專案任務';
    if (taskForm) taskForm.reset();
    document.getElementById('task-id').value = '';
    if (progressVal) progressVal.textContent = '0%';
    populateDependencyDropdown();
    renderCategoryPicker();

    const deleteBtn = document.getElementById('btn-delete');
    if (deleteBtn) deleteBtn.classList.add('hidden');
  }
}

export function closeModal() {
  if (modal) modal.classList.remove('active');
  if (taskForm) taskForm.reset();
}
