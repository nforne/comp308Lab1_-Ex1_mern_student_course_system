import { Schema, model } from "mongoose";
import { genSalt, hash, compare } from "bcryptjs";

const StudentSchema = new Schema(
  {
    studentNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email"],
    },
    program: {
      type: String,
      trim: true,
    },
    favoriteTopic: {
      type: String,
      trim: true,
    },
    strongestSkill: {
      type: String,
      trim: true,
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        return ret;
      },
    },
  },
);

// Hash password before save if modified
StudentSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  try {
    const salt = await genSalt(10);
    this.password = hash(this.password, salt);
  } catch (err) {
    return err;
  }
});

// Instance method to compare password
StudentSchema.methods.comparePassword = async function (candidatePassword) {
  return compare(candidatePassword, this.password);
};

export default model("Student", StudentSchema);


/*

// Hash password before save if modified
// StudentSchema.pre('save', async function (next) {
//   if (!this.isModified('password')) return next();
//   try {
//     const salt = await genSalt(10);
//     this.password = await hash(this.password, salt);
//     return next();
//   } catch (err) {
//     return next(err);
//   }
// });

// Hash password before save if modified
// StudentSchema.pre("save", async function () {
//   if (!this.isModified("password")) return;
//   try {
//     const salt = await genSalt(10);
//     this.password = hash(this.password, salt);
//   } catch (err) {
//     return err;
//   }
// });

// StudentSchema.pre("save", function (next) {
//   if (!this.isModified("password")) return next();

//   genSalt(10)
//     .then((salt) => hash(this.password, salt))
//     .then((hashed) => {
//       this.password = hashed;
//       next();
//     })
//     .catch(next);
// });


*/