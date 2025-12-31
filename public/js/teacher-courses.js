async function loadMyCourses() {
  const res = await fetch('/teacher/my-courses');
  const courses = await res.json();

  const container = document.getElementById('coursesList');
  container.innerHTML = '';

  courses.forEach(c => {
    container.innerHTML += `
      <div class="course-card">
        <h3>${c.course_name}</h3>
        <p><b>Code:</b> ${c.course_code}</p>
      </div>
    `;
  });
}
