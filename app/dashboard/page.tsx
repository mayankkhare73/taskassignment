"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Task } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();

  const [tasks, setTasks] = useState<Task[]>([]);

  // Add task states
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  // Edit modal states
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchUserAndTasks();
  }, []);

  const fetchUserAndTasks = async () => {
    setError(null);

    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      router.push("/login");
      return;
    }

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError("Failed to load tasks");
    } else {
      setTasks(data || []);
    }

    setInitialLoading(false);
  };

  // Add task
  const addTask = async () => {
    if (!title.trim() || !description.trim()) return;

    setLoading(true);
    setError(null);

    const { data: userData } = await supabase.auth.getUser();

    const { error } = await supabase.from("tasks").insert({
      title,
      description,
      user_id: userData.user?.id,
    });

    if (error) {
      setError("Failed to add task");
    } else {
      setTitle("");
      setDescription("");
      fetchUserAndTasks();
    }

    setLoading(false);
  };

  // Open edit modal
  const openEditModal = (task: Task) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description ?? "");
    setIsEditOpen(true);
  };

  // Save edited task
  const saveEditedTask = async () => {
    if (!editingTaskId || !editTitle.trim()) return;

    setLoading(true);

    const { error } = await supabase
      .from("tasks")
      .update({
        title: editTitle,
        description: editDescription,
      })
      .eq("id", editingTaskId);

    if (error) {
      setError("Failed to update task");
    }

    setIsEditOpen(false);
    setEditingTaskId(null);
    setLoading(false);
    fetchUserAndTasks();
  };

  // Delete task with confirmation
  const deleteTask = async (id: string) => {
    if (!confirm("Are you sure you want to delete this task?")) return;

    const { error } = await supabase.from("tasks").delete().eq("id", id);

    if (error) setError("Failed to delete task");
    fetchUserAndTasks();
  };

  if (initialLoading) {
    return <p className="p-4">Loading tasks...</p>;
  }

  return (
    <div className="mx-auto w-full max-w-xl p-4">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">My Tasks</h1>
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            router.push("/login");
          }}
          className="text-red-500"
        >
          Logout
        </button>
      </div>

      {/* Error */}
      {error && (
        <p className="mb-2 rounded bg-red-100 p-2 text-red-600">{error}</p>
      )}

      {/* Add Task */}
      <div className="mb-6 space-y-2">
        <input
          className="w-full rounded border p-2"
          placeholder="Task Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="w-full rounded border p-2"
          placeholder="Task Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <button
          onClick={addTask}
          disabled={loading}
          className="w-full rounded bg-black p-2 text-white disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add Task"}
        </button>
      </div>

      {/* Task List */}
      {tasks.length === 0 ? (
        <p className="text-gray-500">No tasks yet.</p>
      ) : (
        <ul className="space-y-2">
          {tasks.map((task) => (
            <li
              key={task.id}
              className="flex flex-col justify-between rounded border p-3 sm:flex-row sm:items-center"
            >
              <div>
                <h3 className="font-medium">{task.title}</h3>
                <p className="text-sm text-gray-700">{task.description}</p>
              </div>

              <div className="mt-2 flex gap-2 sm:mt-0">
                <button
                  onClick={() => openEditModal(task)}
                  className="rounded bg-blue-500 px-3 py-1 text-white"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="rounded bg-red-500 px-3 py-1 text-white"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* EDIT MODAL */}
      {isEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-md rounded bg-white p-4">
            <h2 className="mb-3 text-lg font-bold">Edit Task</h2>

            <input
              className="mb-2 w-full rounded border p-2"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />

            <textarea
              className="mb-4 w-full rounded border p-2"
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setIsEditOpen(false)}
                className="rounded border px-4 py-1"
              >
                Cancel
              </button>
              <button
                onClick={saveEditedTask}
                disabled={loading}
                className="rounded bg-black px-4 py-1 text-white disabled:opacity-50"
              >
                {loading ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
