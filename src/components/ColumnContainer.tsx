import { SortableContext, useSortable } from "@dnd-kit/sortable";
import { Trash2, PlusCircle } from "lucide-react";
import type { Column, Id, Task } from "../types";
import { CSS } from "@dnd-kit/utilities";
import { useMemo, useState } from "react";
import TaskCard from "./TaskCard";

interface Props {
  column: Column;
  deleteColumn: (id: Id) => void;
  updateColumn: (id: Id, title: string) => void;

  createTask: (columnId: Id) => void;
  updateTask: (id: Id, content: string) => void;
  deleteTask: (id: Id) => void;
  tasks: Task[];
}

function ColumnContainer({
  column,
  deleteColumn,
  updateColumn,
  createTask,
  tasks,
  deleteTask,
  updateTask,
}: Props) {
  const [editMode, setEditMode] = useState(false);

  const tasksIds = useMemo(() => {
    return tasks.map((task) => task.id);
  }, [tasks]);

  const {
    setNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: column.id,
    data: {
      type: "Column",
      column,
    },
    disabled: editMode,
  });

  const style = {
    transition,
    transform: CSS.Translate.toString(transform),
  };

  const isProtectedColumn = ["backlog", "fazendo", "feito"].includes(
    column.title.toLowerCase()
  );

  if (isDragging) {
    return (
      <div
        ref={setNodeRef}
        style={style}
        className="bg-dark-surface opacity-40 border-2 border-spotify-green w-[350px] h-[500px] max-h-[500px] rounded-lg flex flex-col"
      ></div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-dark-surface w-[350px] h-[500px] max-h-[500px] rounded-lg flex flex-col shadow-[0_8px_8px_rgba(0,0,0,0.3)]"
    >
      {/* Column title */}
      <div
        {...attributes}
        {...listeners}
        onClick={() => {
          if (!isProtectedColumn) setEditMode(true);
        }}
        className={`text-md h-[60px] p-4 font-bold flex items-center justify-between ${
          !isProtectedColumn ? "cursor-grab" : ""
        }`}
      >
        <div className="flex gap-2 items-center">
          <div className="flex justify-center items-center bg-mid-dark text-silver px-2 py-0.5 text-xs font-semibold rounded-full min-w-[24px]">
            {tasks.length}
          </div>
          {!editMode && (
            <span className="text-white text-lg tracking-tight font-bold">
              {column.title}
            </span>
          )}
          {editMode && (
            <input
              className="bg-mid-dark text-white border-none rounded-md outline-none px-2 py-1 w-full ring-1 ring-silver focus:ring-spotify-green"
              value={column.title}
              onChange={(e) => updateColumn(column.id, e.target.value)}
              autoFocus
              onBlur={() => {
                setEditMode(false);
              }}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                setEditMode(false);
              }}
            />
          )}
        </div>
        {!isProtectedColumn && (
          <button
            onClick={() => {
              deleteColumn(column.id);
            }}
            className="text-silver hover:text-white transition-colors p-2 rounded-full hover:bg-mid-dark"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>

      {/* Column task container */}
      <div className="flex flex-grow flex-col gap-3 p-3 overflow-x-hidden overflow-y-auto">
        <SortableContext items={tasksIds}>
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              deleteTask={deleteTask}
              updateTask={updateTask}
            />
          ))}
        </SortableContext>
      </div>
      {/* Column footer */}
      <div className="p-3">
        <button
          className="w-full flex gap-2 items-center justify-center rounded-full py-2 text-silver font-bold hover:text-white hover:bg-mid-dark transition-all duration-200 uppercase tracking-widest text-[11px]"
          onClick={() => {
            createTask(column.id);
          }}
        >
          <PlusCircle size={16} />
          Add task
        </button>
      </div>
    </div>
  );
}

export default ColumnContainer;
