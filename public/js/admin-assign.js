// ================= LOAD ASSIGN PAGE DATA =================
async function loadAssignData() {
  await loadTeachers();
  await loadCoursesForAssign();
}

// ================= LOAD TEACHERS =================
async function loadTeachers() {
  const res = await fetch('/admin/teachers');
  const teachers = await res.json();

  const select = document.getElementById('teacherSelect');
  if (!select) return;

  select.innerHTML = `<option value="">Select Teacher</option>`;

  teachers.forEach(t => {
    select.innerHTML += `
      <option value="${t.user_id}">
        ${t.name} (${t.email})
      </option>
    `;
  });
}

// ================= LOAD COURSES (FOR ASSIGN ONLY) =================
async function loadCoursesForAssign() {
  const res = await fetch('/admin/courses');
  const courses = await res.json();

  const select = document.getElementById('courseSelect');
  if (!select) return;

  select.innerHTML = `<option value="">Select Course</option>`;

  courses.forEach(c => {
    select.innerHTML += `
      <option value="${c.course_id}">
        ${c.course_code} - ${c.course_name}
      </option>
    `;
  });
}

// ================= ASSIGN COURSE =================
async function assignCourse() {
  const teacher_id = document.getElementById('teacherSelect').value;
  const course_id = document.getElementById('courseSelect').value;

  if (!teacher_id || !course_id) {
    alert('Please select both teacher and course');
    return;
  }

  const res = await fetch('/admin/assign-course', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teacher_id, course_id })
  });

  const data = await res.json();

  if (data.success) {
    alert('Course assigned successfully');
  } else {
    alert('Assignment failed');
  }
}
