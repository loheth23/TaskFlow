const express = require("express");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const requireAuth = require("../middleware/auth");

const router = express.Router();
router.use(requireAuth);

const priorities = ["low", "medium", "high"];
const statuses = ["pending", "progress", "completed"];
const categories = ["Personal", "Work", "Study", "Other"];

function validateTask(body, partial = false) {
  const data = {};
  if (!partial || body.title !== undefined) {
    const title = String(body.title || "").trim();
    if (!title || title.length > 100) throw new Error("Task title is required and must be under 100 characters.");
    data.title = title;
  }
  if (body.description !== undefined) {
    data.description = String(body.description).trim();
    if (data.description.length > 500) throw new Error("Description must be under 500 characters.");
  }
  if (body.priority !== undefined) {
    if (!priorities.includes(body.priority)) throw new Error("Invalid priority.");
    data.priority = body.priority;
  }
  if (body.status !== undefined) {
    if (!statuses.includes(body.status)) throw new Error("Invalid status.");
    data.status = body.status;
  }
  if (body.category !== undefined) {
    if (!categories.includes(body.category)) throw new Error("Invalid category.");
    data.category = body.category;
  }
  if (body.dueDate !== undefined) {
    const value = String(body.dueDate);
    if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Due date must use YYYY-MM-DD format.");
    data.dueDate = value;
  }
  if (body.important !== undefined) {
    if (typeof body.important !== "boolean") throw new Error("Important must be true or false.");
    data.important = body.important;
  }
  if (body.steps !== undefined) {
    if (!Array.isArray(body.steps) || body.steps.length > 30) throw new Error("A task can have up to 30 steps.");
    data.steps = body.steps.map(step => {
      const text = String(step.text || "").trim();
      if (!text || text.length > 120) throw new Error("Each step must contain 1 to 120 characters.");
      if (step.completed !== undefined && typeof step.completed !== "boolean") throw new Error("Step completion must be true or false.");
      return { text, completed: Boolean(step.completed) };
    });
  }
  return data;
}

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

router.get("/", asyncRoute(async (req, res) => {
  const tasks = await Task.find({ user: req.userId }).sort({ createdAt: -1 }).lean();
  res.json({ tasks });
}));

router.post("/", asyncRoute(async (req, res) => {
  let data;
  try { data = validateTask(req.body); }
  catch (error) { return res.status(400).json({ message: error.message }); }

  if (data.steps?.length) {
    const done = data.steps.filter(step => step.completed).length;
    data.status = done === data.steps.length ? "completed" : done ? "progress" : "pending";
  }
  if (data.status === "completed") data.completedAt = new Date();
  const task = await Task.create({ ...data, user: req.userId });
  res.status(201).json({ task });
}));

router.patch("/:id", asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task identifier." });

  let data;
  try { data = validateTask(req.body, true); }
  catch (error) { return res.status(400).json({ message: error.message }); }

  if (data.steps !== undefined) {
    const done = data.steps.filter(step => step.completed).length;
    data.status = data.steps.length && done === data.steps.length ? "completed" : done ? "progress" : "pending";
  }
  if (data.status === "completed") data.completedAt = new Date();
  if (data.status && data.status !== "completed") data.completedAt = null;

  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { $set: data },
    { new: true, runValidators: true }
  );

  if (!task) return res.status(404).json({ message: "Task not found." });
  res.json({ task });
}));

router.patch("/:id/steps/:stepIndex", asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task identifier." });
  const index = Number(req.params.stepIndex);
  if (!Number.isInteger(index) || index < 0 || typeof req.body.completed !== "boolean") return res.status(400).json({ message: "Invalid step update." });
  const task = await Task.findOne({ _id: req.params.id, user: req.userId });
  if (!task) return res.status(404).json({ message: "Task not found." });
  if (!task.steps[index]) return res.status(404).json({ message: "Step not found." });
  task.steps[index].completed = req.body.completed;
  const done = task.steps.filter(step => step.completed).length;
  task.status = task.steps.length && done === task.steps.length ? "completed" : done ? "progress" : "pending";
  task.completedAt = task.status === "completed" ? new Date() : null;
  await task.save();
  res.json({ task });
}));

router.delete("/:id", asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task identifier." });

  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!task) return res.status(404).json({ message: "Task not found." });
  res.json({ message: "Task deleted." });
}));

module.exports = router;
