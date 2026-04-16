import { useMemo, useState, useEffect } from "react";
import type { Column, Id, Task } from "../types";
import ColumnContainer from "./ColumnContainer";
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
} from "@dnd-kit/core";
import type {
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove } from "@dnd-kit/sortable";
import { createPortal } from "react-dom";
import TaskCard from "./TaskCard";
import { PlusIcon } from "lucide-react";
import { v4 as uuidv4 } from 'uuid';
import { supabase } from "../supabaseClient";

function Board() {
  const [columns, setColumns] = useState<Column[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const { data: cols, error: colsError } = await supabase
      .from("columns")
      .select("*")
      .order("position");
    
    const { data: tks, error: tksError } = await supabase
      .from("tasks")
      .select("*")
      .order("position");

    if (colsError || tksError) {
      console.error("Error fetching data:", colsError || tksError);
      return;
    }

    if (cols) setColumns(cols);
    if (tks) {
      // Map column_id from DB to columnId in our Task type
      setTasks(tks.map(t => ({ ...t, columnId: t.column_id })));
    }
  }

  const columnsId = useMemo(() => columns.map((col) => col.id), [columns]);

  const [activeColumn, setActiveColumn] = useState<Column | null>(null);
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 10,
      },
    })
  );

  return (
    <div className="m-auto flex min-h-screen w-full items-center overflow-x-auto overflow-y-hidden px-[40px]">
      <DndContext
        sensors={sensors}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onDragOver={onDragOver}
      >
        <div className="m-auto flex gap-4">
          <div className="flex gap-4">
            <SortableContext items={columnsId}>
              {columns.map((col) => (
                <ColumnContainer
                  key={col.id}
                  column={col}
                  deleteColumn={deleteColumn}
                  updateColumn={updateColumn}
                  createTask={createTask}
                  deleteTask={deleteTask}
                  updateTask={updateTask}
                  tasks={tasks.filter((task) => task.columnId === col.id)}
                />
              ))}
            </SortableContext>
          </div>
          <button
            onClick={() => {
              createNewColumn();
            }}
            className="h-[50px] w-[350px] min-w-[350px] cursor-pointer rounded-full bg-spotify-green text-black font-bold p-4 hover:scale-105 transition-transform duration-200 flex gap-2 items-center justify-center uppercase tracking-[1.4px] text-sm shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
          >
            <PlusIcon size={20} />
            Add Column
          </button>
        </div>

        {createPortal(
          <DragOverlay>
            {activeColumn && (
              <ColumnContainer
                column={activeColumn}
                deleteColumn={deleteColumn}
                updateColumn={updateColumn}
                createTask={createTask}
                deleteTask={deleteTask}
                updateTask={updateTask}
                tasks={tasks.filter((task) => task.columnId === activeColumn.id)}
              />
            )}
            {activeTask && (
              <TaskCard
                task={activeTask}
                deleteTask={deleteTask}
                updateTask={updateTask}
              />
            )}
          </DragOverlay>,
          document.body
        )}
      </DndContext>
    </div>
  );

  async function createTask(columnId: Id) {
    const newTask: Task = {
      id: uuidv4(),
      columnId,
      content: `Task ${tasks.length + 1}`,
      position: tasks.filter(t => t.columnId === columnId).length,
    };

    // Optimistic update
    setTasks([...tasks, newTask]);

    const { error } = await supabase.from("tasks").insert({
      id: newTask.id,
      column_id: newTask.columnId,
      content: newTask.content,
      position: newTask.position,
    });

    if (error) {
      console.error("Error creating task:", error);
      fetchData(); // Rollback
    }
  }

  async function deleteTask(id: Id) {
    // Optimistic update
    const newTasks = tasks.filter((task) => task.id !== id);
    setTasks(newTasks);

    const { error } = await supabase.from("tasks").delete().eq("id", id);

    if (error) {
      console.error("Error deleting task:", error);
      fetchData(); // Rollback
    }
  }

  async function updateTask(id: Id, content: string) {
    // Optimistic update
    const newTasks = tasks.map((task) => {
      if (task.id !== id) return task;
      return { ...task, content };
    });
    setTasks(newTasks);

    const { error } = await supabase.from("tasks").update({ content }).eq("id", id);

    if (error) {
      console.error("Error updating task:", error);
      fetchData(); // Rollback
    }
  }

  async function createNewColumn() {
    const columnToAdd: Column = {
      id: uuidv4(),
      title: `Column ${columns.length + 1}`,
      position: columns.length,
    };

    // Optimistic update
    setColumns([...columns, columnToAdd]);

    const { error } = await supabase.from("columns").insert({
      id: columnToAdd.id,
      title: columnToAdd.title,
      position: columnToAdd.position,
    });

    if (error) {
      console.error("Error creating column:", error);
      fetchData(); // Rollback
    }
  }

  async function deleteColumn(id: Id) {
    const columnToDelete = columns.find((col) => col.id === id);
    if (
      columnToDelete &&
      ["backlog", "fazendo", "feito"].includes(columnToDelete.title.toLowerCase())
    ) {
      return;
    }

    // Optimistic update
    const filteredColumns = columns.filter((col) => col.id !== id);
    setColumns(filteredColumns);
    const newTasks = tasks.filter((t) => t.columnId !== id);
    setTasks(newTasks);

    const { error } = await supabase.from("columns").delete().eq("id", id);

    if (error) {
      console.error("Error deleting column:", error);
      fetchData(); // Rollback
    }
  }

  async function updateColumn(id: Id, title: string) {
    // Optimistic update
    const newColumns = columns.map((col) => {
      if (col.id !== id) return col;
      return { ...col, title };
    });
    setColumns(newColumns);

    const { error } = await supabase.from("columns").update({ title }).eq("id", id);

    if (error) {
      console.error("Error updating column:", error);
      fetchData(); // Rollback
    }
  }

  function onDragStart(event: DragStartEvent) {
    if (event.active.data.current?.type === "Column") {
      setActiveColumn(event.active.data.current.column);
      return;
    }

    if (event.active.data.current?.type === "Task") {
      setActiveTask(event.active.data.current.task);
      return;
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    setActiveColumn(null);
    setActiveTask(null);

    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveAColumn = active.data.current?.type === "Column";
    if (!isActiveAColumn) return;

    const activeColumnIndex = columns.findIndex((col) => col.id === activeId);
    const overColumnIndex = columns.findIndex((col) => col.id === overId);

    const newColumns = arrayMove(columns, activeColumnIndex, overColumnIndex);
    
    // Update local state
    setColumns(newColumns);

    // Update positions in DB
    const updates = newColumns.map((col, index) => ({
      id: col.id,
      title: col.title,
      position: index,
    }));

    const { error } = await supabase.from("columns").upsert(updates);

    if (error) {
      console.error("Error updating columns order:", error);
      fetchData();
    }
  }

  async function onDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeId = active.id;
    const overId = over.id;

    if (activeId === overId) return;

    const isActiveATask = active.data.current?.type === "Task";
    const isOverATask = over.data.current?.type === "Task";

    if (!isActiveATask) return;

    // Im dropping a Task over another Task
    if (isActiveATask && isOverATask) {
      setTasks((tasks) => {
        const activeIndex = tasks.findIndex((t) => t.id === activeId);
        const overIndex = tasks.findIndex((t) => t.id === overId);

        let newTasks = [...tasks];
        if (tasks[activeIndex].columnId != tasks[overIndex].columnId) {
          newTasks[activeIndex].columnId = tasks[overIndex].columnId;
          newTasks = arrayMove(newTasks, activeIndex, overIndex - 1);
        } else {
          newTasks = arrayMove(newTasks, activeIndex, overIndex);
        }

        // Trigger DB update
        syncTasksOrder(newTasks);
        return newTasks;
      });
    }

    const isOverAColumn = over.data.current?.type === "Column";

    // Im dropping a Task over a column
    if (isActiveATask && isOverAColumn) {
      setTasks((tasks) => {
        const activeIndex = tasks.findIndex((t) => t.id === activeId);
        const newTasks = [...tasks];
        newTasks[activeIndex].columnId = overId;
        
        const finalTasks = arrayMove(newTasks, activeIndex, activeIndex);
        syncTasksOrder(finalTasks);
        return finalTasks;
      });
    }
  }

  async function syncTasksOrder(newTasks: Task[]) {
    const updates = newTasks.map((task, index) => ({
      id: task.id,
      column_id: task.columnId,
      content: task.content,
      position: index,
    }));

    const { error } = await supabase.from("tasks").upsert(updates);
    if (error) {
      console.error("Error syncing tasks order:", error);
    }
  }
}

export default Board;
