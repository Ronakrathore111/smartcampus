// ================== LOAD DASHBOARD STATS ==================
async function loadDashboardStats() {
  try {
    const res = await fetch('/admin/stats');
    const data = await res.json();

    document.getElementById('studentCount').innerText = data.students;
    document.getElementById('teacherCount').innerText = data.teachers;
    document.getElementById('courseCount').innerText  = data.courses;
  } catch (err) {
    console.error('Failed to load dashboard stats');
  }
}
// ================== LOAD COURSES ==================
async function loadCourses() {
  const res = await fetch('/admin/courses');
  const courses = await res.json();

  const table = document.getElementById('courseTable');
  table.innerHTML = '';

  courses.forEach(course => {
    table.innerHTML += `
      <tr>
        <td>${course.course_code}</td>
        <td>${course.course_name}</td>
        <td>
          <button class="btn" onclick="deleteCourse(${course.course_id})">
            Delete
          </button>
        </td>
      </tr>
    `;
  });
}

// ================== ADD COURSE ==================
document.addEventListener('DOMContentLoaded', () => {
  loadDashboardStats();

  const form = document.getElementById('courseForm');
  if (!form) return;

  form.addEventListener('submit', async e => {
    e.preventDefault();

    // ✅ FIX: read input values correctly
    const courseCode = document.getElementById('courseCode').value;
    const courseName = document.getElementById('courseName').value;

    await fetch('/admin/add-course', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        course_code: courseCode,
        course_name: courseName
      })
    });

    form.reset();
    loadCourses();
    loadDashboardStats();
  });
});

// ================== DELETE COURSE ==================
async function deleteCourse(id) {
  await fetch(`/admin/delete-course/${id}`, { method: 'DELETE' });
  loadCourses();
  loadDashboardStats();
}
