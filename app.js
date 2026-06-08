// --- State ---
let tasks = [];
let currentFilter = 'all';
let nextId = 1;

// --- DOM refs ---
const taskInput = document.getElementById('task-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const taskCount = document.getElementById('task-count');
const clearCompletedBtn = document.getElementById('clear-completed-btn');
const filterBtns = document.querySelectorAll('.filter-btn');

// --- Core operations ---

function addTask(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  tasks.push({ id: nextId++, text: trimmed, completed: false });
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  render();
}

function toggleComplete(id) {
  const task = tasks.find(t => t.id === id);
  if (task) task.completed = !task.completed;
  render();
}

function saveEdit(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) return;
  const task = tasks.find(t => t.id === id);
  if (task) task.text = trimmed;
  render();
}

function clearCompleted() {
  tasks = tasks.filter(t => !t.completed);
  render();
}

function setFilter(filter) {
  currentFilter = filter;
  filterBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

// --- Render ---

function getFilteredTasks() {
  switch (currentFilter) {
    case 'active':    return tasks.filter(t => !t.completed);
    case 'completed': return tasks.filter(t => t.completed);
    default:          return tasks;
  }
}

function render() {
  const filtered = getFilteredTasks();

  // Empty state
  const isEmpty = filtered.length === 0;
  emptyState.classList.toggle('hidden', !isEmpty);

  // Build task items
  taskList.innerHTML = '';
  filtered.forEach(task => {
    const li = document.createElement('li');
    li.className = 'task-item' + (task.completed ? ' completed' : '');
    li.dataset.id = task.id;

    li.innerHTML = `
      <input
        type="checkbox"
        class="task-checkbox"
        ${task.completed ? 'checked' : ''}
        aria-label="Mark task complete"
      />
      <span class="task-text">${escapeHtml(task.text)}</span>
      <div class="task-actions">
        <button class="btn-icon edit" aria-label="Edit task">Edit</button>
        <button class="btn-icon delete" aria-label="Delete task">Delete</button>
      </div>
    `;

    taskList.appendChild(li);
  });

  updateFooter();
}

function updateFooter() {
  const activeCount = tasks.filter(t => !t.completed).length;
  const hasCompleted = tasks.some(t => t.completed);

  taskCount.textContent = `${activeCount} task${activeCount !== 1 ? 's' : ''} left`;
  clearCompletedBtn.classList.toggle('hidden', !hasCompleted);
}

// --- Inline editing ---

function startEdit(li, id) {
  const textSpan = li.querySelector('.task-text');
  const actions = li.querySelector('.task-actions');
  const currentText = tasks.find(t => t.id === id)?.text ?? '';

  // Replace span with input
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'task-edit-input';
  input.value = currentText;
  li.replaceChild(input, textSpan);
  input.focus();
  input.select();

  // Replace buttons with Save/Cancel
  actions.innerHTML = `
    <button class="btn-icon save" data-action="save">Save</button>
    <button class="btn-icon delete" data-action="cancel">Cancel</button>
  `;

  // Save on Enter, cancel on Escape
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      saveEdit(id, input.value);
    } else if (e.key === 'Escape') {
      render();
    }
  });
}

// --- Event helpers ---

function getTaskId(el) {
  const li = el.closest('.task-item');
  return li ? Number(li.dataset.id) : null;
}

// --- Event listeners ---

// Add task
addBtn.addEventListener('click', () => {
  addTask(taskInput.value);
  taskInput.value = '';
  taskInput.focus();
});

taskInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    addTask(taskInput.value);
    taskInput.value = '';
  }
});

// Task list delegation
taskList.addEventListener('change', e => {
  if (e.target.classList.contains('task-checkbox')) {
    const id = getTaskId(e.target);
    if (id !== null) toggleComplete(id);
  }
});

taskList.addEventListener('click', e => {
  const btn = e.target.closest('.btn-icon');
  if (!btn) return;

  const id = getTaskId(btn);
  if (id === null) return;

  const action = btn.dataset.action;

  if (btn.classList.contains('edit')) {
    const li = btn.closest('.task-item');
    startEdit(li, id);
  } else if (action === 'save') {
    const input = btn.closest('.task-item').querySelector('.task-edit-input');
    if (input) saveEdit(id, input.value);
  } else if (action === 'cancel') {
    render();
  } else if (action === 'confirm-delete') {
    deleteTask(id);
  } else if (action === 'cancel-delete') {
    render();
  } else if (btn.classList.contains('delete')) {
    // Show inline confirmation
    const li = btn.closest('.task-item');
    const actions = li.querySelector('.task-actions');
    actions.classList.add('confirming');
    actions.innerHTML = `
      <span class="delete-confirm-label">Delete?</span>
      <button class="btn-icon confirm-delete" data-action="confirm-delete">Yes</button>
      <button class="btn-icon cancel-delete" data-action="cancel-delete">No</button>
    `;
  }
});

// Filters
filterBtns.forEach(btn => {
  btn.addEventListener('click', () => setFilter(btn.dataset.filter));
});

// Clear completed
clearCompletedBtn.addEventListener('click', clearCompleted);

// --- Utility ---

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// --- Init ---
render();
