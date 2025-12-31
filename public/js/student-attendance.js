async function loadStudentAttendance() {
  const container = document.querySelector('.attendance-list');
  if (!container) return;

  container.innerHTML = '<p>Loading attendance...</p>';

  const res = await fetch('/student/attendance-summary');
  const data = await res.json();

  if (data.length === 0) {
    container.innerHTML = '<p>No attendance data found.</p>';
    return;
  }

  container.innerHTML = '';

  data.forEach(course => {
    let barClass = 'progress-bar';
    if (course.percentage < 75) barClass += ' low';
    else if (course.percentage >= 90) barClass += ' high';

    container.innerHTML += `
      <div class="attendance-item">
        <span class="course-name">${course.course_name}</span>
        <div class="progress-bar-container">
          <div class="${barClass}" style="width:${course.percentage}%">
            ${course.percentage}%
          </div>
        </div>
      </div>
    `;
  });
}
