// ================= LOAD USERS =================
async function loadUsers(role = '') {
  let url = '/admin/users';
  if (role && role !== 'all') {
    url += `?role=${role}`;
  }

  const res = await fetch(url);
  const users = await res.json();

  const table = document.getElementById('userTable');
  table.innerHTML = '';

  users.forEach(user => {
    const isActive = user.is_active === 1;
    const statusText = isActive ? 'Active' : 'Blocked';
    const btnText = isActive ? 'Block' : 'Unblock';

    table.innerHTML += `
      <tr>
        <td>${user.name}</td>
        <td>${user.email}</td>
        <td>
          <span class="role-badge role-${user.role}">
            ${user.role}
          </span>
        </td>
        <td>${statusText}</td>
        <td>
          <button class="btn"
            onclick="toggleUser(${user.user_id})">
            ${btnText}
          </button>

          <button class="btn danger"
            onclick="deleteUser(${user.user_id})"
            style="margin-left:8px;background:#dc2626">
            Delete
          </button>
        </td>
      </tr>
    `;
  });
}

// ================= TOGGLE USER =================
async function toggleUser(id) {
  await fetch(`/admin/block-user/${id}`, {
    method: 'POST'
  });

  const filter = document.getElementById('userRoleFilter');
  loadUsers(filter ? filter.value : '');
}

// ================= DELETE USER =================
async function deleteUser(id) {
  const confirmDelete = confirm(
    'Are you sure you want to permanently delete this user?'
  );

  if (!confirmDelete) return;

  const res = await fetch(`/admin/delete-user/${id}`, {
    method: 'DELETE'
  });

  const data = await res.json();

  if (data.success) {
    alert('User deleted successfully');
    loadUsers(document.getElementById('userRoleFilter').value);
  } else {
    alert('Failed to delete user');
  }
}

// ================= FILTER =================
document.addEventListener('DOMContentLoaded', () => {
  const filter = document.getElementById('userRoleFilter');

  loadUsers();

  if (!filter) return;

  filter.addEventListener('change', () => {
    loadUsers(filter.value);
  });
});
