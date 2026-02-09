import { Schema, model } from 'mongoose';

const CourseSchema = new Schema(
  {
    courseCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true
    },
    courseName: {
      type: String,
      required: true,
      trim: true
    },
    section: {
      type: String,
      required: true,
      trim: true
    },
    semester: {
      type: String,
      required: true,
      trim: true
    },
    students: [
      {
        type: Schema.Types.ObjectId,
        ref: 'Student'
      }
    ]
  },
  {
    timestamps: true
  }
);

// Compound index to prevent duplicate course entries for same code/section/semester
CourseSchema.index({ courseCode: 1, section: 1, semester: 1 }, { unique: true });

// Instance method to enroll a student (adds if not already present)
CourseSchema.methods.enrollStudent = function (studentId) {
  const idStr = String(studentId);
  if (!this.students.map(s => String(s)).includes(idStr)) {
    this.students.push(studentId);
  }
  return this.save();
};

// Instance method to drop a student (removes if present)
CourseSchema.methods.dropStudent = function (studentId) {
  const idStr = String(studentId);
  this.students = this.students.filter(s => String(s) !== idStr);
  return this.save();
};

// Static helper to list students for a course by id (populates student fields)
CourseSchema.statics.getWithStudents = function (courseId) {
  return this.findById(courseId).populate({
    path: 'students',
    select: '-password -__v'
  });
};

export default model('Course', CourseSchema);
