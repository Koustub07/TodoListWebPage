const input = document.getElementById('todo-input');
const addBtn = document.getElementById('add-btn');
const list = document.getElementById('todo-list');
const taskCount = document.getElementById('task-count');
const greeting = document.getElementById('greeting');
const progressLabel = document.getElementById('progress-label');
const progressTrack = document.getElementById('progress-track');
const progressFill = document.getElementById('progress-fill');
const emptyState = document.getElementById('empty-state');
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));

let todos = [];
let currentFilter = 'all';

try {
    const saved = localStorage.getItem('todos');
    if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
            todos = parsed
                .filter((todo) => todo && typeof todo.text === 'string')
                .map((todo) => ({text: todo.text, completed: Boolean(todo.completed)}));
        } else {
            console.error('Saved tasks could not be loaded: expected a task list.');
        }
    }
} catch (error) {
    console.error('Saved tasks could not be loaded.', error);
}

const hour = new Date().getHours();
if (greeting) {
    greeting.textContent = hour < 12
        ? 'Good morning.'
        : hour < 18
            ? 'Good afternoon.'
            : 'Good evening.';
}

function saveTodos() {
    localStorage.setItem('todos', JSON.stringify(todos));
}

function updateSummary() {
    const completedCount = todos.filter((todo) => todo.completed).length;
    const totalCount = todos.length;

    taskCount.textContent = String(totalCount);
    progressLabel.textContent = `${completedCount} of ${totalCount} completed`;
    progressTrack.setAttribute('aria-valuemax', String(totalCount || 1));
    progressTrack.setAttribute('aria-valuenow', String(completedCount));
    progressFill.style.width = totalCount
        ? `${(completedCount / totalCount) * 100}%`
        : '0%';
}

function createTodoNode(todo, index) {
    const li = document.createElement('li');
    li.className = 'todo-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-check';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `Mark ${todo.text} complete`);
    checkbox.addEventListener('change', () => {
        todo.completed = checkbox.checked;
        saveTodos();
        render();
    });

    const content = document.createElement('div');
    content.className = 'todo-content';

    const textButton = document.createElement('button');
    textButton.type = 'button';
    textButton.className = 'todo-text';
    textButton.textContent = todo.text;
    textButton.setAttribute('aria-label', `Task: ${todo.text}. Double-click to edit.`);
    if (todo.completed) {
        textButton.classList.add('completed');
    }

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-btn';
    deleteButton.textContent = '×';
    deleteButton.setAttribute('aria-label', `Remove ${todo.text}`);
    deleteButton.addEventListener('click', () => {
        todos.splice(index, 1);
        saveTodos();
        render();
    });

    function beginEditing() {
        const editForm = document.createElement('form');
        editForm.className = 'edit-form';
        editForm.addEventListener('submit', (event) => {
            event.preventDefault();
            const updatedText = editInput.value.trim();
            if (!updatedText) {
                editInput.setAttribute('aria-invalid', 'true');
                editInput.focus();
                return;
            }
            todo.text = updatedText;
            saveTodos();
            render();
        });

        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'edit-input';
        editInput.value = todo.text;
        editInput.setAttribute('aria-label', `Edit task: ${todo.text}`);

        const editActions = document.createElement('div');
        editActions.className = 'edit-actions';

        const saveButton = document.createElement('button');
        saveButton.type = 'submit';
        saveButton.className = 'save-btn';
        saveButton.textContent = 'Save';

        const cancelButton = document.createElement('button');
        cancelButton.type = 'button';
        cancelButton.className = 'cancel-btn';
        cancelButton.textContent = 'Cancel';
        cancelButton.addEventListener('click', render);

        editInput.addEventListener('input', () => {
            if (editInput.value.trim()) {
                editInput.removeAttribute('aria-invalid');
            }
        });
        editInput.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                render();
            }
        });

        editActions.append(saveButton, cancelButton);
        editForm.append(editInput, editActions);
        content.replaceChildren(editForm);
        editInput.focus();
        editInput.select();
    }

    textButton.addEventListener('dblclick', beginEditing);

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'edit-btn';
    editButton.textContent = 'Edit';
    editButton.setAttribute('aria-label', `Edit ${todo.text}`);
    editButton.addEventListener('click', beginEditing);

    content.appendChild(textButton);
    actions.append(editButton, deleteButton);
    li.append(checkbox, content, actions);
    return li;
}

function render() {
    const filteredTodos = todos
        .map((todo, index) => ({todo, index}))
        .filter(({todo}) => {
            if (currentFilter === 'active') return !todo.completed;
            if (currentFilter === 'completed') return todo.completed;
            return true;
        });

    list.replaceChildren();
    filteredTodos.forEach(({todo, index}) => {
        list.appendChild(createTodoNode(todo, index));
    });

    if (filteredTodos.length) {
        emptyState.hidden = true;
    } else {
        emptyState.textContent = currentFilter === 'all'
            ? 'All clear. Enjoy your day!'
            : currentFilter === 'active'
                ? 'No active tasks. You’re all caught up!'
                : 'No completed tasks yet.';
        emptyState.hidden = false;
    }

    updateSummary();
}

function addTodo() {
    const text = input.value.trim();
    if (!text) {
        input.focus();
        return;
    }
    todos.push({text, completed: false});
    input.value = '';
    saveTodos();
    render();
    input.focus();
}

addBtn.addEventListener('click', addTodo);
input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault();
        addTodo();
    }
});

filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
        currentFilter = button.dataset.filter;
        filterButtons.forEach((filterButton) => {
            const selected = filterButton === button;
            filterButton.classList.toggle('is-selected', selected);
            filterButton.setAttribute('aria-pressed', String(selected));
        });
        render();
    });
});

render();
