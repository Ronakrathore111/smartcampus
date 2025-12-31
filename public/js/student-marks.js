// ================= STUDENT MARKS =================
async function loadStudentMarks() {
  const res = await fetch('/student/marks');
  const marks = await res.json();

  const tbody = document.getElementById('studentMarksTable');
  tbody.innerHTML = '';

  if (marks.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4">No marks available</td>
      </tr>
    `;
    return;
  }

  marks.forEach(m => {
    const percent = Math.round((m.marks / m.max_marks) * 100);

    tbody.innerHTML += `
      <tr>
        <td>${m.course_name}</td>
        <td>${m.assessment}</td>
        <td>${m.marks} / ${m.max_marks}</td>
        <td>${percent}%</td>
      </tr>
    `;
  });
}
