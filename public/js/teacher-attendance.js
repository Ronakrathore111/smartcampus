async function loadAttendanceCourses() {
  const res = await fetch('/teacher/my-courses');
  const courses = await res.json();

  const select = document.getElementById('attendanceCourseSelect');
  select.innerHTML = `<option value="">Select Course</option>`;

  courses.forEach(c => {
    select.innerHTML += `
      <option value="${c.course_id}">
        ${c.course_name}
      </option>
    `;
  });

  select.onchange = loadStudentsForAttendance;
}

async function loadStudentsForAttendance() {
  const courseId = document.getElementById('attendanceCourseSelect').value;
  if (!courseId) return;

  const res = await fetch(`/teacher/course-students/${courseId}`);
  const students = await res.json();

  const table = document.getElementById('attendanceTable');
  table.innerHTML = '';

  students.forEach(s => {
    table.innerHTML += `
      <tr>
        <td>${s.name}</td>
        <td>${s.email}</td>
        <td>
          <select data-student="${s.user_id}">
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
          </select>
        </td>
      </tr>
    `;
  });
}

async function submitAttendance() {
  const course_id =
    document.getElementById('attendanceCourseSelect').value;
  const date =
    document.getElementById('attendanceDate').value;

  if (!course_id || !date) {
    alert('Select course and date');
    return;
  }

  const records = [];

  document.querySelectorAll('#attendanceTable select')
    .forEach(sel => {
      records.push({
        student_id: sel.dataset.student,
        status: sel.value
      });
    });

  const res = await fetch('/teacher/mark-attendance', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ course_id, date, records })
  });

  const data = await res.json();
  alert(data.success ? 'Attendance saved' : 'Error');
}
function exportAttendancePDF() {
  const courseId = document.getElementById('attendanceCourseSelect').value;
  const date = document.getElementById('attendanceDate').value;

  if (!courseId || !date) {
    alert('Select course and date');
    return;
  }

  window.location.href =
    `/teacher/export-attendance/pdf/${courseId}/${date}`;
}
