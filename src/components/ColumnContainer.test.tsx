import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ColumnContainer from "./ColumnContainer";
import type { Column, Task } from "../types";

// Mock dnd-kit hooks
vi.mock("@dnd-kit/sortable", () => ({
  useSortable: () => ({
    setNodeRef: vi.fn(),
    attributes: {},
    listeners: {},
    transform: null,
    transition: null,
    isDragging: false,
  }),
  SortableContext: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@dnd-kit/utilities", () => ({
  CSS: {
    Translate: {
      toString: () => "",
    },
  },
}));

describe("ColumnContainer", () => {
  const mockColumn: Column = {
    id: "col-1",
    title: "To Do",
    position: 0,
  };

  const mockTasks: Task[] = [
    { id: "task-1", columnId: "col-1", content: "Task 1", position: 0 },
    { id: "task-2", columnId: "col-1", content: "Task 2", position: 1 },
  ];

  const mockDeleteColumn = vi.fn();
  const mockUpdateColumn = vi.fn();
  const mockCreateTask = vi.fn();
  const mockDeleteTask = vi.fn();
  const mockUpdateTask = vi.fn();

  it("renders column title and task count", () => {
    render(
      <ColumnContainer
        column={mockColumn}
        deleteColumn={mockDeleteColumn}
        updateColumn={mockUpdateColumn}
        createTask={mockCreateTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
        tasks={mockTasks}
      />
    );

    expect(screen.getByText("To Do")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("Task 1")).toBeInTheDocument();
    expect(screen.getByText("Task 2")).toBeInTheDocument();
  });

  it("calls createTask when 'Add task' is clicked", () => {
    render(
      <ColumnContainer
        column={mockColumn}
        deleteColumn={mockDeleteColumn}
        updateColumn={mockUpdateColumn}
        createTask={mockCreateTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
        tasks={mockTasks}
      />
    );

    const addButton = screen.getByText(/Add task/i);
    fireEvent.click(addButton);

    expect(mockCreateTask).toHaveBeenCalledWith("col-1");
  });

  it("enters edit mode for title on click if not protected", () => {
    render(
      <ColumnContainer
        column={mockColumn}
        deleteColumn={mockDeleteColumn}
        updateColumn={mockUpdateColumn}
        createTask={mockCreateTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
        tasks={mockTasks}
      />
    );

    const title = screen.getByText("To Do");
    fireEvent.click(title);

    const input = screen.getByDisplayValue("To Do");
    expect(input).toBeInTheDocument();

    fireEvent.change(input, { target: { value: "New Title" } });
    expect(mockUpdateColumn).toHaveBeenCalledWith("col-1", "New Title");
  });

  it("does not enter edit mode for protected columns", () => {
    const protectedColumn: Column = { id: "backlog", title: "Backlog", position: 0 };
    render(
      <ColumnContainer
        column={protectedColumn}
        deleteColumn={mockDeleteColumn}
        updateColumn={mockUpdateColumn}
        createTask={mockCreateTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
        tasks={[]}
      />
    );

    const title = screen.getByText("Backlog");
    fireEvent.click(title);

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });
});
