const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    rollNumber: { type: String, required: true, trim: true },
    department: {
      type: String,
      enum: ["CS", "IT", "AI"],
      default: "CS",
      trim: true,
    },
    year: {
      type: Number,
      enum: [1, 2, 3, 4],
      default: 1,
    },
    status: { type: String, enum: ["Present", "Absent"], default: "Absent" },
    loginId: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

studentSchema.set("toJSON", {
  virtuals: true,
  versionKey: false,
  transform: (_, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.password;
  },
});

module.exports = mongoose.model("Student", studentSchema);