import React from "react";
import { useOutletContext } from "react-router-dom";
import TaskItem from "../components/TaskItem";
import { isTaskCompleted } from "../utils/taskUtils";

const CompletePage = () => {
  const {
    tasks = [],
    refreshTasks = () => {},
    handleEditTask,
    setShowModal,
  } = useOutletContext();

  const completedTasks = tasks.filter((t) => isTaskCompleted(t.completed));

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-gray-800">Completed Tasks</h1>
        <button
          type="button"
          onClick={() => {
            handleEditTask?.(null);
            setShowModal?.(true);
          }}
          className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-all cursor-pointer"
        >
          + Add Task
        </button>
      </div>

      {completedTasks.length === 0 ? (
        <div className="text-gray-500 text-center py-10">
          No completed tasks yet.
        </div>
      ) : (
        completedTasks.map((task) => (
          <TaskItem
            key={task._id || task.id}
            task={task}
            onRefresh={refreshTasks}
            onEdit={handleEditTask}
          />
        ))
      )}
    </div>
  );
};

export default CompletePage;
