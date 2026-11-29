const form = document.getElementById('task-form');
const input = document.getElementById('task-title');
const list = document.getElementById('task-list');
const message = document.getElementById('message');
const submitButton = form.querySelector('button');

async function loadTasks() {
  const response = await fetch('/api/tasks');

  if (!response.ok) {
    throw new Error('Could not load tasks');
  }

  const tasks = await response.json();
  list.replaceChildren();

  for (const task of tasks) {
    const item = document.createElement('li');
    item.textContent =
      `${task.title} — ${task.completed ? 'Completed' : 'Pending'}`;
    list.appendChild(item);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const title = input.value.trim();

  if (!title) return;

  submitButton.disabled = true;
  message.textContent = 'Adding task...';

  try {
    const response = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title })
    });

    if (!response.ok) {
      throw new Error('Could not add task');
    }

    input.value = '';
    await loadTasks();
    message.textContent = 'Task added successfully.';
  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitButton.disabled = false;
  }
});

loadTasks().catch(() => {
  message.textContent =
    'Unable to load tasks. Check that the API and database are running.';
});
