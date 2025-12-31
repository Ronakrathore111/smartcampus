// ================== MARKS MODULE ==================

document.addEventListener('DOMContentLoaded', () => {
  const courseSelect = document.getElementById('marksCourseSelect');

  if (courseSelect) {
    courseSelect.addEventListener('change', loadStudentsForMarks);
  }
});

// ================== LOAD COURSES ==================
async function loadMarksCourses() {
  const select = document.getElementById('marksCourseSelect');
  select.innerHTML = '<option value="">Select Course</option>';

  const res = await fetch('/teacher/my-courses');
  const courses = await res.json();

  courses.forEach(course => {
    const opt = document.createElement('option');
    opt.value = course.course_id;
    opt.textContent = `${course.course_name} (${course.course_code})`;
    select.appendChild(opt);
  });
}

// ================== LOAD STUDENTS ==================
async function loadStudentsForMarks() {
  const courseId = document.getElementById('marksCourseSelect').value;
  if (!courseId) return;

  const res = await fetch(`/teacher/course-students/${courseId}`);
  const students = await res.json();

  const tbody = document.getElementById('marksTable');
  tbody.innerHTML = '';

  if (students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="3">No students enrolled</td></tr>`;
    return;
  }

  students.forEach(s => {
  tbody.innerHTML += `
    <tr>
      <td>${s.name}</td>
      <td>${s.email}</td>
      <td>
        <input
          type="number"
          min="0"
          data-student="${s.user_id}"
          value="${s.marks ?? ''}"
          placeholder="Enter marks"
        />
      </td>
    </tr>
  `;
});

}

// ================== SUBMIT MARKS ==================
// ================== SUBMIT MARKS ==================
async function submitMarks() {
  const courseId = document.getElementById('marksCourseSelect').value;
  const maxMarks = document.getElementById('maxMarks').value;
  const assessment = document.getElementById('assessmentName').value.trim();

  if (!courseId || !maxMarks || !assessment) {
    alert('Please select course, enter assessment name and max marks');
    return;
  }

  const records = [];

  document.querySelectorAll('#marksTable input').forEach(input => {
    if (input.value !== '') {
      records.push({
        student_id: input.dataset.student,
        marks: input.value
      });
    }
  });

  if (records.length === 0) {
    alert('No marks entered');
    return;
  }

  const res = await fetch('/teacher/submit-marks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      course_id: courseId,
      assessment,        // ✅ FIX
      max_marks: maxMarks,
      records
    })
  });

  const data = await res.json();

  if (data.success) {
    alert('Marks saved successfully');
  } else {
    alert('Failed to save marks');
  }
}
