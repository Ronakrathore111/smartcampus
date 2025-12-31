// ================== IMPORTS ==================
const express = require('express');
const path = require('path');
const db = require('./db');

// ================== APP SETUP ==================
const app = express();
const PORT = 3000;
const session = require('express-session');

app.use(session({
  secret: 'smartcampus_secret',
  resave: false,
  saveUninitialized: true
}));


// IMPORTANT: parse JSON + form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ================== STATIC FILES ==================
app.use('/css', express.static(path.join(__dirname, 'css')));
app.use(express.static(path.join(__dirname, 'public')));

// ================== ROUTES ==================

// INDEX
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// LOGIN
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// SIGNUP
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

app.post('/signup', (req, res) => {
  const { name, email, password, role } = req.body;

  if (role === 'admin') {
    return res.send('Admin signup not allowed');
  }

  const sql = `
    INSERT INTO users (name, email, password, role)
    VALUES (?, ?, ?, ?)
  `;

  db.query(sql, [name, email, password, role], err => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.send('Email already exists');
      }
      return res.send('Database Error');
    }

    // ✅ Redirect to login page
    res.send(`
  <!DOCTYPE html>
  <html>
  <head>
    <title>Signup Successful</title>
    <style>
      body {
        font-family: Arial, sans-serif;
        display: flex;
        justify-content: center;
        align-items: center;
        height: 100vh;
        background: #f5f7fb;
      }
      .box {
        background: white;
        padding: 40px;
        border-radius: 12px;
        text-align: center;
        box-shadow: 0 10px 30px rgba(0,0,0,0.1);
      }
      a {
        display: inline-block;
        margin-top: 20px;
        padding: 12px 24px;
        background: #4f46e5;
        color: white;
        text-decoration: none;
        border-radius: 8px;
      }
      a:hover {
        background: #4338ca;
      }
    </style>
  </head>
  <body>
    <div class="box">
      <h2>🎉 Signup Successful</h2>
      <p>Your account has been created successfully.</p>
      <a href="/">Go back to Home</a>
    </div>
  </body>
  </html>
`);
  });
});


// ================== LOGIN HANDLER ==================
// ================== LOGIN HANDLER ==================
app.post('/login', (req, res) => {
  const { email, password, role } = req.body;

  const sql = `
    SELECT * FROM users
    WHERE email = ? AND password = ? AND role = ? AND is_active = 1
  `;

  db.query(sql, [email, password, role], (err, results) => {
    if (err) return res.send('Database Error');

    if (results.length === 0) {
      const checkSql = `
        SELECT * FROM users
        WHERE email = ? AND password = ? AND role = ?
      `;

      db.query(checkSql, [email, password, role], (err, blockedCheck) => {
        if (blockedCheck.length > 0 && blockedCheck[0].is_active === 0) {
          return res.send('<h3>Your account has been blocked by admin</h3>');
        }

        return res.send('<h3>Invalid credentials</h3>');
      });

      return;
    }

    // ✅ ADD THIS (SESSION STORE)
    const user = results[0];
    req.session.user_id = user.user_id;
    req.session.role = user.role;
    req.session.name = user.name;

    // ❌ DO NOT CHANGE BELOW
    if (role === 'admin') {
      res.sendFile(path.join(__dirname, 'public', 'admin.html'));
    } else if (role === 'teacher') {
      res.sendFile(path.join(__dirname, 'public', 'teacher.html'));
    } else {
      res.sendFile(path.join(__dirname, 'public', 'student.html'));
    }
  });
});


// ================== ADMIN: DASHBOARD STATS ==================
app.get('/admin/stats', (req, res) => {
  const stats = {};

  const studentQuery = "SELECT COUNT(*) AS count FROM users WHERE role = 'student'";
  const teacherQuery = "SELECT COUNT(*) AS count FROM users WHERE role = 'teacher'";
  const courseQuery  = "SELECT COUNT(*) AS count FROM courses";

  db.query(studentQuery, (err, studentResult) => {
    if (err) return res.json({ success: false });

    stats.students = studentResult[0].count;

    db.query(teacherQuery, (err, teacherResult) => {
      if (err) return res.json({ success: false });

      stats.teachers = teacherResult[0].count;

      db.query(courseQuery, (err, courseResult) => {
        if (err) return res.json({ success: false });

        stats.courses = courseResult[0].count;

        res.json(stats);
      });
    });
  });
});
// ================== ADMIN: GET USERS ==================
app.get('/admin/users', (req, res) => {
  const role = req.query.role;

  let sql = `
    SELECT user_id, name, email, role, is_active
    FROM users
    WHERE role != 'admin'
  `;

  const params = [];

  if (role && role !== '') {
    sql += ' AND role = ?';
    params.push(role);
  }

  db.query(sql, params, (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});

// ================== ADMIN: BLOCK / UNBLOCK USER ==================
app.post('/admin/block-user/:id', (req, res) => {
  const { id } = req.params;

  const sql = `
    UPDATE users
    SET is_active = IF(is_active = 1, 0, 1)
    WHERE user_id = ?
  `;

  db.query(sql, [id], err => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }

    res.json({ success: true });
  });
});
// ================== ADMIN: DELETE USER ==================
app.delete('/admin/delete-user/:id', (req, res) => {
  const userId = req.params.id;

  // 1️⃣ Remove teacher-course mappings (safe even if student)
  const deleteMappings = `
    DELETE FROM teacher_courses
    WHERE teacher_id = ?
  `;

  db.query(deleteMappings, [userId], err => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }

    // 2️⃣ Delete user
    const deleteUser = `
      DELETE FROM users
      WHERE user_id = ?
    `;

    db.query(deleteUser, [userId], err2 => {
      if (err2) {
        console.error(err2);
        return res.json({ success: false });
      }

      res.json({ success: true });
    });
  });
});

// ================== ADMIN: COURSES ==================

// ADD COURSE
app.post('/admin/add-course', (req, res) => {
  const { course_code, course_name } = req.body;

  const sql = `
    INSERT INTO courses (course_code, course_name)
    VALUES (?, ?)
  `;

  db.query(sql, [course_code, course_name], err => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }
    res.json({ success: true });
  });
});

// GET COURSES
app.get('/admin/courses', (req, res) => {
  db.query('SELECT * FROM courses ORDER BY created_at DESC', (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});

// DELETE COURSE
app.delete('/admin/delete-course/:id', (req, res) => {
  const { id } = req.params;

  db.query(
    'DELETE FROM courses WHERE course_id = ?',
    [id],
    err => {
      if (err) {
        console.error(err);
        return res.json({ success: false });
      }
      res.json({ success: true });
    }
  );
});

// ================== LOGOUT ==================
app.get('/logout', (req, res) => {
  res.redirect('/');
});
// ================== ADMIN: GET STUDENTS ==================
app.get('/admin/students', (req, res) => {
  const sql = `
    SELECT user_id, name, email
    FROM users
    WHERE role = 'student' AND is_active = 1
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});
// ================== ADMIN: ENROLL STUDENT ==================
app.post('/admin/enroll-student', (req, res) => {
  const { student_id, course_id } = req.body;

  if (!student_id || !course_id) {
    return res.json({ success: false, message: 'Missing data' });
  }

  const sql = `
    INSERT INTO student_courses (student_id, course_id)
    VALUES (?, ?)
  `;

  db.query(sql, [student_id, course_id], err => {
    if (err) {
      console.error('ENROLL ERROR:', err);
      return res.json({ success: false });
    }

    res.json({ success: true });
  });
});

// ================== ADMIN: GET TEACHERS ==================
app.get('/admin/teachers', (req, res) => {
  const sql = `
    SELECT user_id, name, email
    FROM users
    WHERE role = 'teacher' AND is_active = 1
  `;

  db.query(sql, (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});
// ================== ADMIN: ASSIGN COURSE TO TEACHER ==================
app.post('/admin/assign-course', (req, res) => {
  const { teacher_id, course_id } = req.body;

  if (!teacher_id || !course_id) {
    return res.json({ success: false, message: 'Missing data' });
  }

  const sql = `
    INSERT INTO teacher_courses (teacher_id, course_id)
    VALUES (?, ?)
  `;

  db.query(sql, [teacher_id, course_id], (err) => {
  if (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.json({
        success: false,
        message: 'Course already assigned to this teacher'
      });
    }
    return res.json({ success: false });
  }

  res.json({ success: true });
});

});
// ================== TEACHER: MY COURSES ==================
app.get('/teacher/my-courses', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'teacher') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const teacherId = req.session.user_id;

  const sql = `
    SELECT c.course_id, c.course_code, c.course_name
    FROM teacher_courses tc
    JOIN courses c ON tc.course_id = c.course_id
    WHERE tc.teacher_id = ?
  `;

  db.query(sql, [teacherId], (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});

// ================== TEACHER: TOTAL STUDENTS ==================
app.get('/teacher/total-students', (req, res) => {
  const teacherId = req.session.user_id;

  const sql = `
    SELECT COUNT(DISTINCT sc.student_id) AS total
    FROM teacher_courses tc
    JOIN student_courses sc ON tc.course_id = sc.course_id
    WHERE tc.teacher_id = ?
  `;

  db.query(sql, [teacherId], (err, results) => {
    if (err) return res.json({ total: 0 });
    res.json({ total: results[0].total });
  });
});
// ================== TEACHER: STUDENTS PER COURSE ==================
app.get('/teacher/course-students/:courseId', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'teacher') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const teacherId = req.session.user_id;
  const courseId = req.params.courseId;

  const sql = `
    SELECT u.user_id, u.name, u.email
    FROM teacher_courses tc
    JOIN student_courses sc ON tc.course_id = sc.course_id
    JOIN users u ON sc.student_id = u.user_id
    WHERE tc.teacher_id = ? AND tc.course_id = ?
  `;

  db.query(sql, [teacherId, courseId], (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});
app.get('/teacher/attendance/:courseId/:date', (req, res) => {
  const { courseId, date } = req.params;

  const sql = `
    SELECT u.user_id, u.name, u.email,
           IFNULL(a.status, '') AS status
    FROM student_courses sc
    JOIN users u ON sc.student_id = u.user_id
    LEFT JOIN attendance a
      ON a.student_id = u.user_id
      AND a.course_id = sc.course_id
      AND a.date = ?
    WHERE sc.course_id = ?
  `;

  db.query(sql, [date, courseId], (err, results) => {
    if (err) return res.json([]);
    res.json(results);
  });
});
app.post('/teacher/mark-attendance', (req, res) => {
  const { course_id, date, records } = req.body;

  const values = records.map(r => [
    course_id,
    r.student_id,
    date,
    r.status
  ]);

  const sql = `
    INSERT INTO attendance (course_id, student_id, date, status)
    VALUES ?
    ON DUPLICATE KEY UPDATE status = VALUES(status)
  `;

  db.query(sql, [values], err => {
    if (err) return res.json({ success: false });
    res.json({ success: true });
  });
});
const PDFDocument = require('pdfkit');

app.get('/teacher/export-attendance/pdf/:courseId/:date', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'teacher') {
    return res.status(401).send('Unauthorized');
  }

  const { courseId, date } = req.params;

  const sql = `
  SELECT u.name, u.email, a.status
  FROM attendance a
  JOIN users u ON a.student_id = u.user_id
  WHERE a.course_id = ?
    AND a.date = ?
  ORDER BY u.name
`;


  db.query(sql, [courseId, date], (err, results) => {
    if (err || results.length === 0) {
      return res.send('No data found');
    }

    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=attendance_${courseId}_${date}.pdf`
    );

    doc.pipe(res);

    // Title
    doc.fontSize(18).text('Attendance Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Course ID: ${courseId}`);
    doc.text(`Date: ${date}`);
    doc.moveDown();

    // Table Header
    doc.font('Helvetica-Bold');
    doc.text('Name', 50, doc.y, { continued: true });
    doc.text('Email', 200, doc.y, { continued: true });
    doc.text('Status', 400, doc.y);
    doc.moveDown();

    doc.font('Helvetica');

    results.forEach(r => {
      doc.text(r.name, 50, doc.y, { continued: true });
      doc.text(r.email, 200, doc.y, { continued: true });
      doc.text(r.status, 400, doc.y);
    });

    doc.end();
  });
});

// ================== TEACHER: SUBMIT MARKS ==================
app.post('/teacher/submit-marks', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'teacher') {
    return res.status(401).json({ success: false });
  }

  const { course_id, assessment, max_marks, records } = req.body;

  if (!course_id || !assessment || !max_marks || !records || records.length === 0) {
    return res.json({ success: false });
  }

  const values = records.map(r => [
    course_id,
    r.student_id,
    assessment,
    r.marks,
    max_marks
  ]);

  const sql = `
  INSERT INTO marks (course_id, student_id, assessment, marks, max_marks)
  VALUES ?
  ON DUPLICATE KEY UPDATE
    marks = VALUES(marks),
    max_marks = VALUES(max_marks)
`;


  db.query(sql, [values], err => {
    if (err) {
      console.error('MARKS ERROR:', err);
      return res.json({ success: false });
    }
    res.json({ success: true });
  });
});


// ================== STUDENT: BASIC INFO ==================
app.get('/student/info', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'student') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const sql = `
    SELECT name
    FROM users
    WHERE user_id = ?
  `;

  db.query(sql, [req.session.user_id], (err, rows) => {
    if (err || rows.length === 0) return res.json({});
    res.json(rows[0]);
  });
});
// ================== STUDENT: OVERALL ATTENDANCE ==================
app.get('/student/overall-attendance', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'student') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const studentId = req.session.user_id;

  const sql = `
    SELECT 
      COUNT(*) AS total,
      SUM(status = 'Present') AS present
    FROM attendance
    WHERE student_id = ?
  `;

  db.query(sql, [studentId], (err, rows) => {
    if (err || rows.length === 0 || rows[0].total === 0) {
      return res.json({ percentage: 0 });
    }

    const percent = Math.round(
      (rows[0].present / rows[0].total) * 100
    );

    res.json({ percentage: percent });
  });
});
// ================== STUDENT: AVERAGE MARKS ==================
app.get('/student/average-marks', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'student') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const studentId = req.session.user_id;

  const sql = `
    SELECT 
      ROUND(AVG((marks / max_marks) * 100)) AS average
    FROM marks
    WHERE student_id = ?
  `;

  db.query(sql, [studentId], (err, rows) => {
    if (err || rows.length === 0 || rows[0].average === null) {
      return res.json({ average: 0 });
    }

    res.json({ average: rows[0].average });
  });
});
// ================== STUDENT: MY COURSES ==================
app.get('/student/my-courses', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'student') {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const studentId = req.session.user_id;

  const sql = `
    SELECT c.course_id, c.course_code, c.course_name
    FROM student_courses sc
    JOIN courses c ON sc.course_id = c.course_id
    WHERE sc.student_id = ?
  `;

  db.query(sql, [studentId], (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});
// ================== STUDENT: COURSE-WISE ATTENDANCE ==================
app.get('/student/attendance-summary', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'student') {
    return res.status(401).json([]);
  }

  const studentId = req.session.user_id;

  const sql = `
    SELECT 
      c.course_name,
      COUNT(a.attendance_id) AS total_classes,
      SUM(CASE WHEN a.status = 'Present' THEN 1 ELSE 0 END) AS present_count
    FROM student_courses sc
    JOIN courses c ON sc.course_id = c.course_id
    LEFT JOIN attendance a 
      ON a.course_id = sc.course_id 
      AND a.student_id = sc.student_id
    WHERE sc.student_id = ?
    GROUP BY c.course_id
  `;

  db.query(sql, [studentId], (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }

    const data = results.map(r => ({
      course_name: r.course_name,
      percentage: r.total_classes === 0
        ? 0
        : Math.round((r.present_count / r.total_classes) * 100)
    }));

    res.json(data);
  });
});
// ================== STUDENT: GET MARKS ==================
// ================== STUDENT: GET MARKS ==================
app.get('/student/marks', (req, res) => {
  if (!req.session.user_id || req.session.role !== 'student') {
    return res.status(401).json([]);
  }

  const studentId = req.session.user_id;

  const sql = `
    SELECT 
      c.course_name,
      m.assessment,
      m.marks,
      m.max_marks
    FROM marks m
    JOIN courses c ON m.course_id = c.course_id
    WHERE m.student_id = ?
    ORDER BY c.course_name
  `;

  db.query(sql, [studentId], (err, results) => {
    if (err) {
      console.error(err);
      return res.json([]);
    }
    res.json(results);
  });
});







// ================== START SERVER ==================
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
