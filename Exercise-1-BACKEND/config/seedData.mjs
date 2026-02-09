import { createRequire } from 'module';
const require = createRequire(import.meta.url);

const logger = require('./logger').default;
const Student = require('../models/Student.js').default;
const Course = require('../models/Course.js').default;
const { hashPassword } = require('../utils/hash.js').default;

const PROGRAM_CODE = 'SET';
const STUDENT_COUNT = Number(process.env.SEED_STUDENT_COUNT) || 5;
const COURSE_COUNT = Number(process.env.SEED_COURSE_COUNT) || 10;
const DEFAULT_PASSWORD = process.env.SEED_DEFAULT_PASSWORD || 'ChangeMe123!';
const SEMESTER = process.env.SEED_SEMESTER || '2026S';

function makeStudentData(index) {
  const num = String(1000 + index);
  return {
    studentNumber: `${PROGRAM_CODE}${num}`,
    email: `${PROGRAM_CODE.toLowerCase()}${num}@example.com`,
    firstName: `Student${index}`,
    lastName: `Seed`,
    program: PROGRAM_CODE
  };
}

function makeCourseData(index) {
  const code = `${PROGRAM_CODE}${101 + index}`;
  const section = index % 2 === 0 ? 'A' : 'B';
  return {
    courseCode: code,
    courseName: `Intro to ${PROGRAM_CODE} ${101 + index}`,
    section,
    semester: SEMESTER
  };
}

async function ensureStudents() {
  const created = [];
  for (let i = 1; i <= STUDENT_COUNT; i++) {
    const data = makeStudentData(i);
    const exists = await Student.findOne({ $or: [{ studentNumber: data.studentNumber }, { email: data.email }] });
    if (exists) {
      logger.info(`Seed: student exists ${data.studentNumber} / ${data.email}`);
      continue;
    }
    const hashed = await hashPassword(DEFAULT_PASSWORD);
    const toCreate = { ...data, password: hashed, role: 'student' };
    const s = await Student.create(toCreate);
    created.push({ id: s._id, studentNumber: s.studentNumber, email: s.email });
    logger.info(`Seed: created student ${s.studentNumber}`);
  }
  return created;
}

async function ensureCourses() {
  const created = [];
  for (let i = 0; i < COURSE_COUNT; i++) {
    const data = makeCourseData(i);
    const exists = await Course.findOne({ courseCode: data.courseCode, section: data.section, semester: data.semester });
    if (exists) {
      logger.info(`Seed: course exists ${data.courseCode} ${data.section} ${data.semester}`);
      continue;
    }
    const c = await Course.create(data);
    created.push({ id: c._id, courseCode: c.courseCode, section: c.section });
    logger.info(`Seed: created course ${c.courseCode} ${c.section}`);
  }
  return created;
}

const seedProgramSET = async () => {
  try {
    logger.info(`Seed: starting program ${PROGRAM_CODE} seeding`);
    const studentsCreated = await ensureStudents();
    const coursesCreated = await ensureCourses();

    const allStudents = await Student.find({ program: PROGRAM_CODE }).limit(STUDENT_COUNT).select('_id');
    const allCourses = await Course.find({ courseCode: new RegExp(`^${PROGRAM_CODE}`) }).limit(COURSE_COUNT);

    if (allStudents.length && allCourses.length) {
      for (let si = 0; si < Math.min(allStudents.length, STUDENT_COUNT); si++) {
        const studentId = allStudents[si]._id;
        for (let ci = 0; ci < Math.min(2, allCourses.length); ci++) {
          const course = allCourses[ci];
          const already = (course.students || []).map((s) => String(s)).includes(String(studentId));
          if (!already) {
            course.students = course.students || [];
            course.students.push(studentId);
            await course.save();
            logger.info(`Seed: enrolled student ${String(studentId)} into course ${course.courseCode} ${course.section}`);
          }
        }
      }
    }

    logger.info(`Seed: completed program ${PROGRAM_CODE} seeding (studentsCreated=${studentsCreated.length}, coursesCreated=${coursesCreated.length})`);
  } catch (err) {
    logger.error('Seed: error during seeding', err);
  }
};

export default { seedProgramSET }; 
