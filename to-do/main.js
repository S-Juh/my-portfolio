function initApp() {
  const input = document.getElementById('todo-input');
  const addBtn = document.getElementById('add-btn');
  const list = document.getElementById('todo-list');
  const alertEl = document.getElementById('alert-msg');
  const countEl = document.getElementById('todo-count');
  const filterBtns = document.querySelectorAll('.filter-btn');
  const clearBtn = document.getElementById('clear-btn');

  const STORAGE_KEY = 'todos';
  let todos = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  let nextId = todos.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  let alertTimer = null;
  let currentFilter = 'active';

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  // 알림 메시지 표시/숨김
  function showAlert(msg) {
    if (alertTimer) {
      clearTimeout(alertTimer);
      alertTimer = null;
    }
    alertEl.textContent = msg;
    if (msg) {
      alertEl.classList.add('visible');
      alertTimer = setTimeout(() => {
        alertEl.classList.remove('visible');
        alertEl.textContent = '';
        alertTimer = null;
      }, 5000);
    } else {
      alertEl.classList.remove('visible');
    }
  }

  // 할 일 항목 DOM 생성
  function createItem(todo) {
    const li = document.createElement('li');

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = todo.done;
    checkbox.addEventListener('change', () => toggleDone(todo.id));

    const span = document.createElement('span');
    span.className = 'todo-text' + (todo.done ? ' done-text' : '');
    span.textContent = todo.text;

    const delBtn = document.createElement('button');
    delBtn.className = 'delete-btn';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', '삭제');
    delBtn.addEventListener('click', () => deleteTodo(todo.id));

    li.appendChild(checkbox);
    li.appendChild(span);
    li.appendChild(delBtn);
    return li;
  }

  // 카운트 업데이트
  function renderCount() {
    const total = todos.length;
    const done = todos.filter(t => t.done).length;
    countEl.innerHTML = `전체 <strong>${total}</strong>개, 완료 <strong>${done}</strong>개`;
  }

  // 목록 전체 다시 그리기
  function renderList() {
    renderCount();
    list.innerHTML = '';

    let displayed;
    if (currentFilter === 'active') {
      displayed = todos.filter(t => !t.done).sort((a, b) => b.id - a.id);
    } else if (currentFilter === 'done') {
      displayed = todos.filter(t => t.done).sort((a, b) => b.id - a.id);
    } else {
      displayed = [
        ...todos.filter(t => !t.done).sort((a, b) => b.id - a.id),
        ...todos.filter(t =>  t.done).sort((a, b) => b.id - a.id),
      ];
    }

    if (displayed.length === 0) {
      const msg = document.createElement('p');
      msg.className = 'empty-msg';
      msg.textContent = todos.length === 0 ? '할 일을 추가해 보세요!' : '해당하는 할 일이 없습니다.';
      list.appendChild(msg);
      return;
    }
    displayed.forEach(todo => list.appendChild(createItem(todo)));
  }

  // 할 일 추가
  function addTodo() {
    const text = input.value.trim();
    if (!text) {
      showAlert('내용이 입력되지 않았습니다.');
      return;
    }
    todos.unshift({ id: nextId++, text, done: false });
    save();
    showAlert('');
    renderList();
    input.value = '';
    input.focus();
  }

  // 완료/미완료 토글
  function toggleDone(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) todo.done = !todo.done;
    save();
    renderList();
  }

  // 삭제
  function deleteTodo(id) {
    todos = todos.filter(t => t.id !== id);
    save();
    renderList();
  }

  // 완료된 항목 전체 삭제
  function clearDone() {
    todos = todos.filter(t => !t.done);
    save();
    renderList();
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.remove('filter-btn--active'));
      btn.classList.add('filter-btn--active');
      renderList();
    });
  });

  clearBtn.addEventListener('click', clearDone);
  addBtn.addEventListener('click', addTodo);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') addTodo();
  });

  renderList();
}

initApp();
