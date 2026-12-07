// src/components/Layout.jsx
import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { toast } from "react-toastify";
import Navbar from "./Navbar";
import UserSidebar from "../components/Sidebar";
import TaskModal from "./TaskModal";

const Layout = ({ user, onLogout, tasks, refreshTasks }) => {
  const [showModal, setShowModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleEditTask = (task) => {
    setEditTask(task);
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setEditTask(null);
    setShowModal(false);
  };

  const handleSave = async (taskData) => {
    try {
      const token = localStorage.getItem("token");
      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      const url = taskData._id
        ? `https://taskly-1i5r.onrender.com/api/tasks/${taskData._id}/gp`
        : `https://taskly-1i5r.onrender.com/api/tasks/gp`;
      const method = taskData._id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(taskData),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.message || "Failed to save task");
        return;
      }

      toast.success(taskData._id ? "Task updated!" : "Task added!");
      handleCloseModal();
      refreshTasks();
    } catch (err) {
      console.error("Failed to save task", err);
      toast.error("Network error while saving task");
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/20 transition-opacity md:hidden ${
          sidebarOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Sidebar */}
      <UserSidebar
        user={user}
        tasks={tasks}
        onNavigate={() => setSidebarOpen(false)}
        className={`fixed z-50 top-0 left-0 h-full w-64 bg-white shadow-lg transform transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col md:pl-64">
        <Navbar
          user={user}
          onLogout={onLogout}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        />

        <main className="p-6 flex-1 overflow-y-auto relative">
          <Outlet
            context={{
              tasks,
              refreshTasks,
              handleEditTask,
              setShowModal,
              sidebarOpen,
              setSidebarOpen,
            }}
          />
        </main>
      </div>

      {/* Global Modal for Add/Edit Task */}
      {showModal && (
        <TaskModal
          isOpen={showModal}
          onClose={handleCloseModal}
          taskToEdit={editTask}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

export default Layout;
