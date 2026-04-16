import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import TaskCard from "./TaskCard";
import type { Task } from "../types";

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

describe("TaskCard", () => {
  const mockTask: Task = {
    id: "1",
    columnId: "col-1",
    content: "Test Task Content",
    position: 0,
  };

  const mockDeleteTask = vi.fn();
  const mockUpdateTask = vi.fn();

  it("renders task content", () => {
    render(
      <TaskCard
        task={mockTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
      />
    );

    expect(screen.getByText("Test Task Content")).toBeInTheDocument();
  });

  it("enters edit mode on click and allows editing", () => {
    render(
      <TaskCard
        task={mockTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
      />
    );

    const card = screen.getByText("Test Task Content");
    fireEvent.click(card);

    const textarea = screen.getByPlaceholderText("Task content here");
    expect(textarea).toBeInTheDocument();
    expect(textarea).toHaveValue("Test Task Content");

    fireEvent.change(textarea, { target: { value: "Updated Content" } });
    expect(mockUpdateTask).toHaveBeenCalledWith("1", "Updated Content");
  });

  it("calls deleteTask when delete button is clicked", () => {
    render(
      <TaskCard
        task={mockTask}
        deleteTask={mockDeleteTask}
        updateTask={mockUpdateTask}
      />
    );

    // Trigger mouse enter to show delete button
    const card = screen.getByText("Test Task Content").closest('div');
    if (card) fireEvent.mouseEnter(card);

    const deleteButton = screen.getByRole("button");
    fireEvent.click(deleteButton);

    expect(mockDeleteTask).toHaveBeenCalledWith("1");
  });
});
