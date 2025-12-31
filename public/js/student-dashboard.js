document.addEventListener('DOMContentLoaded', () => {
  loadStudentInfo();
  loadOverallAttendance();
  loadAverageMarks();
});

// ================= STUDENT NAME =================
async function loadStudentInfo() {
  const res = await fetch('/student/info');
  const data = await res.json();

  if (data.name) {
    document.getElementById('studentName').innerText = data.name;
  }
}

// ================= OVERALL ATTENDANCE =================
async function loadOverallAttendance() {
  const res = await fetch('/student/overall-attendance');
  const data = await res.json();

  document.getElementById('overallAttendance').innerText =
    data.percentage + '%';
}

// ================= AVERAGE MARKS =================
async function loadAverageMarks() {
  const res = await fetch('/student/average-marks');
  const data = await res.json();

  document.getElementById('averageMarks').innerText =
    data.average + '%';
}
