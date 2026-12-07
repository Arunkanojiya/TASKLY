import React, { useState, useEffect, useRef } from "react";
import { Calendar, CheckCircle2, Clock, MoreVertical } from "lucide-react";
import { format, isToday } from "date-fns";
import axios from "axios";
import { toast } from "react-toastify";
import { isTaskCompleted } from "../utils/taskUtils";

const API_URL = "https://taskly-1i5r.onrender.com/api/tasks";

const getPriorityBadgeColor = (priority) => {
  switch (priority?.toLowerCase()) {
    case "low":
      return "bg-green-100 text-green-700";
    case "medium":
      return "bg-yellow-100 text-yellow-700";
    case "high":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
};

const TaskItem = ({ task, onRefresh, onEdit }) => {
  const [showMenu, setShowMenu] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(() => isTaskCompleted(task.completed));
  const menuRef = useRef(null);

  useEffect(() => {
    setIsCompleted(isTaskCompleted(task.completed));
  }, [task.completed]);

  useEffect(() => {
    if (!showMenu) return;
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setShowMenu(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showMenu]);

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const handleToggleComplete = async () => {
    const previousStatus = isCompleted;
    const newStatus = !previousStatus;
    setIsCompleted(newStatus);
    try {
      await axios.put(
        `${API_URL}/${task._id}/gp`,
        { completed: newStatus },
        { headers: getAuthHeaders() }
      );
      onRefresh?.();
    } catch (err) {
      // Roll back optimistic state if the server update fails
      setIsCompleted(previousStatus);
      toast.error(err.response?.data?.message || "Could not update task status");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await axios.delete(`${API_URL}/${task._id}/gp`, {
        headers: getAuthHeaders(),
      });
      setShowMenu(false);
      toast.success("Task deleted");
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete task");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-md flex justify-between items-start gap-4 hover:shadow-lg transition">
      <div className="flex gap-3 flex-1 items-start min-w-0">
        <button
          type="button"
          onClick={handleToggleComplete}
          aria-label={isCompleted ? "Mark as in progress" : "Mark as completed"}
          className={`p-1 cursor-pointer transition-transform active:scale-90 ${
            isCompleted ? "text-green-500" : "text-gray-300 hover:text-purple-400"
          }`}
        >
          <CheckCircle2 size={20} className={`${isCompleted ? "fill-green-500 text-white" : ""}`} />
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-center gap-2">
            <h3
              className={`font-semibold text-lg truncate ${
                isCompleted ? "text-gray-400 line-through" : "text-gray-800"
              }`}
            >
              {task.title}
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium shrink-0 ${getPriorityBadgeColor(
                task.priority
              )}`}
            >
              {task.priority}
            </span>
          </div>

          {task.description && <p className="text-gray-500 mt-1 text-sm">{task.description}</p>}

          {/* Status Badge */}
          <div className="flex items-center gap-2 mt-2">
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                isCompleted ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
              }`}
            >
              {isCompleted ? "Completed" : "In Progress"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 items-end shrink-0">
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setShowMenu((prev) => !prev)}
            aria-label="Task actions"
            className="p-1 rounded hover:bg-purple-50 transition cursor-pointer"
          >
            <MoreVertical size={18} />
          </button>
          {showMenu && (
            <div className="absolute right-0 mt-1 w-36 bg-white rounded-xl shadow-lg border border-purple-100 z-50 overflow-hidden">
              <button
                type="button"
                onClick={() => {
                  onEdit?.(task);
                  setShowMenu(false);
                }}
                className="w-full text-left px-3 py-2 hover:bg-purple-50 text-sm cursor-pointer"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="w-full text-left px-3 py-2 hover:bg-red-50 text-sm text-red-600 disabled:opacity-50 cursor-pointer"
              >
                {deleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          )}
        </div>

        <div className="text-gray-500 text-xs flex flex-col gap-1 items-end">
          <div className="flex items-center gap-1">
            <Calendar size={12} />{" "}
            {task.dueDate
              ? isToday(new Date(task.dueDate))
                ? "Today"
                : format(new Date(task.dueDate), "MMM dd")
              : "-"}
          </div>
          <div className="flex items-center gap-1">
            <Clock size={12} />{" "}
            {task.createdAt ? format(new Date(task.createdAt), "MMM dd") : "-"}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskItem;
