document.addEventListener('DOMContentLoaded', () => {
  loadMyCoursesCount();
  loadTotalStudents();
});

async function loadMyCoursesCount() {
  const res = await fetch('/teacher/my-courses');
  const data = await res.json();
  document.getElementById('myCoursesCount').innerText = data.length;
}

async function loadTotalStudents() {
  const res = await fetch('/teacher/total-students');
  const data = await res.json();
  document.getElementById('totalStudents').innerText = data.total;
}
