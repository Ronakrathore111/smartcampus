// ================= LOAD STUDENTS =================
async function loadStudents() {
  const res = await fetch('/admin/students');
  const students = await res.json();

  const select = document.getElementById('studentSelect');
  if (!select) return;

  select.innerHTML = `<option value="">Select Student</option>`;

  students.forEach(s => {
    select.innerHTML += `
      <option value="${s.user_id}">
        ${s.name} (${s.email})
      </option>
    `;
  });
}

// ================= LOAD COURSES =================
async function loadEnrollCourses() {
  const res = await fetch('/admin/courses');
  const courses = await res.json();

  const select = document.getElementById('courseEnrollSelect');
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

// ================= ENROLL STUDENT =================
async function enrollStudent() {
  const student_id = document.getElementById('studentSelect').value;
  const course_id = document.getElementById('courseEnrollSelect').value;

  if (!student_id || !course_id) {
    alert('Please select both student and course');
    return;
  }

  const res = await fetch('/admin/enroll-student', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student_id, course_id })
  });

  const data = await res.json();

  if (data.success) {
    alert('Student enrolled successfully');
  } else {
    alert('Enrollment failed');
  }
}
