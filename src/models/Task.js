const mongoose = require("mongoose");

const stepSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: 120 },
  completed: { type: Boolean, default: false }
}, { _id: false });

const taskSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 1, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: "" },
  steps: { type: [stepSchema], default: [] },
  priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
  status: { type: String, enum: ["pending", "progress", "completed"], default: "pending" },
  category: { type: String, enum: ["Personal", "Work", "Study", "Other"], default: "Personal" },
  dueDate: { type: String, default: "" },
  important: { type: Boolean, default: false },
  completedAt: { type: Date, default: null }
}, { timestamps: true });

taskSchema.index({ user: 1, dueDate: 1, status: 1 });
module.exports = mongoose.model("Task", taskSchema);
