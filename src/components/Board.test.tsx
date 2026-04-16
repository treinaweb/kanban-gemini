/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import Board from "./Board";
import { supabase } from "../supabaseClient";

// Mock uuid
vi.mock("uuid", () => ({
  v4: () => "mocked-uuid",
}));

// Mock Supabase
vi.mock("../supabaseClient", () => {
  const mockFrom = vi.fn();
  const mockSelect = vi.fn();
  const mockOrder = vi.fn();
  const mockInsert = vi.fn();
  const mockDelete = vi.fn();
  const mockUpdate = vi.fn();
  const mockEq = vi.fn();
  const mockUpsert = vi.fn();

  mockFrom.mockReturnValue({
    select: mockSelect,
    insert: mockInsert,
    delete: mockDelete,
    update: mockUpdate,
    upsert: mockUpsert,
  });

  mockSelect.mockReturnValue({
    order: mockOrder,
  });

  mockOrder.mockResolvedValue({ data: [], error: null });
  mockInsert.mockResolvedValue({ error: null });
  mockDelete.mockReturnValue({ eq: mockEq });
  mockUpdate.mockReturnValue({ eq: mockEq });
  mockEq.mockResolvedValue({ error: null });
  mockUpsert.mockResolvedValue({ error: null });

  return {
    supabase: {
      from: mockFrom,
    },
  };
});

// Mock dnd-kit
vi.mock("@dnd-kit/core", () => ({
  DndContext: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PointerSensor: vi.fn(),
  useSensor: vi.fn(),
  useSensors: vi.fn(),
  DragOverlay: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  arrayMove: <T,>(array: T[]) => array,
  useSortable: () => ({
    setNodeRef: vi.fn(),
    attributes: {},
    listeners: {},
    transform: null,
    transition: null,
    isDragging: false,
  }),
}));

// Mock createPortal
vi.mock("react-dom", async (importOriginal) => {
  const actual = await importOriginal() as Record<string, unknown>;
  return {
    ...actual,
    createPortal: (node: React.ReactNode) => node,
  };
});

describe("Board", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches data on mount", async () => {
    const mockColumns = [
      { id: "col-1", title: "To Do", position: 0 },
    ];
    const mockTasks = [
      { id: "task-1", column_id: "col-1", content: "Task 1", position: 0 },
    ];

    const fromMock = vi.mocked(supabase.from);
    
    // Setup fetch mocks
    fromMock.mockReturnValueOnce({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: mockColumns, error: null })
      })
    } as any).mockReturnValueOnce({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: mockTasks, error: null })
      })
    } as any);

    render(<Board />);

    await waitFor(() => {
      expect(screen.getByText("To Do")).toBeInTheDocument();
      expect(screen.getByText("Task 1")).toBeInTheDocument();
    });
  });

  it("adds a new column when 'Add Column' is clicked", async () => {
    render(<Board />);

    const addColumnButton = screen.getByText(/Add Column/i);
    fireEvent.click(addColumnButton);

    await waitFor(() => {
      expect(screen.getByText("Column 1")).toBeInTheDocument();
    });

    expect(supabase.from).toHaveBeenCalledWith("columns");
  });

  it("adds a task when 'Add task' in a column is clicked", async () => {
    const mockColumns = [{ id: "col-1", title: "To Do", position: 0 }];
    const fromMock = vi.mocked(supabase.from);
    
    fromMock.mockReturnValueOnce({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: mockColumns, error: null })
      })
    } as any).mockReturnValueOnce({
      select: vi.fn().mockReturnValue({
        order: vi.fn().mockResolvedValue({ data: [], error: null })
      })
    } as any);

    render(<Board />);

    await waitFor(() => screen.getByText("To Do"));

    const addTaskButton = screen.getByText(/Add task/i);
    fireEvent.click(addTaskButton);

    await waitFor(() => {
      expect(screen.getByText("Task 1")).toBeInTheDocument();
    });

    expect(supabase.from).toHaveBeenCalledWith("tasks");
  });
});
