// ================= STUDENT: MY COURSES =================

async function loadStudentCourses() {
  const container = document.getElementById('studentCoursesList');
  if (!container) return;

  container.innerHTML = '<p>Loading courses...</p>';

  const res = await fetch('/student/my-courses');
  const courses = await res.json();

  if (courses.length === 0) {
    container.innerHTML = '<p>No courses enrolled yet.</p>';
    return;
  }

  container.innerHTML = '';

  courses.forEach(course => {
    container.innerHTML += `
  <div class="student-course-card">
    <h3 class="course-title">${course.course_name}</h3>
    <p class="course-code">Course Code: ${course.course_code}</p>
  </div>
`;

  });
}
