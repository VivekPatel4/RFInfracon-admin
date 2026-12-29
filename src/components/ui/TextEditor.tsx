"use client";

import { createPortal } from "react-dom";
import { useEditor, EditorContent } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import { Extension } from "@tiptap/core";
import { TextAlign } from "@tiptap/extension-text-align";
import { Link } from "@tiptap/extension-link";
import { Underline } from "@tiptap/extension-underline";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import { Placeholder } from "@tiptap/extension-placeholder";
import {
  FiBold,
  FiItalic,
  FiUnderline,
  FiList,
  FiHash,
  FiAlignLeft,
  FiAlignCenter,
  FiAlignRight,
  FiLink,
  FiGrid,
  FiPlus,
  FiTrash2,
  FiRotateCcw,
  FiRotateCw,
  FiChevronDown,
  FiMousePointer,
  FiEdit,
} from "react-icons/fi";
import { useEffect, useState, useRef } from "react";

// Custom Cell Extensions to handle Row Resizing correctly
const CustomTableCell = TableCell.extend({
  renderHTML({ HTMLAttributes }) {
    return [
      "td",
      HTMLAttributes,
      ["div", { class: "row-resizer-handle", contenteditable: "false" }],
      ["div", { class: "cell-content" }, 0],
    ];
  },
});

const CustomTableHeader = TableHeader.extend({
  renderHTML({ HTMLAttributes }) {
    return [
      "th",
      HTMLAttributes,
      ["div", { class: "row-resizer-handle", contenteditable: "false" }],
      ["div", { class: "cell-content" }, 0],
    ];
  },
});

// Custom Row extension to allow height persistence
const CustomTableRow = TableRow.extend({
  addAttributes() {
    return {
      style: {
        default: null,
        parseHTML: (element) => element.getAttribute("style"),
        renderHTML: (attributes) => {
          if (!attributes.style) return {};
          return { style: attributes.style };
        },
      },
    };
  },
});

// Custom Table extension to allow total width persistence
const CustomTable = Table.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: null,
        parseHTML: (element) => element.getAttribute("style"),
        renderHTML: (attributes) => {
          if (!attributes.style) return {};
          return { style: attributes.style };
        },
      },
    };
  },
});

// Custom Link extension to allow custom styling and classes for buttons
const CustomLink = Link.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      class: {
        default: "text-primary no-underline cursor-pointer",
        parseHTML: (element) => element.getAttribute("class"),
        renderHTML: (attributes) => {
          if (!attributes.class) return {};
          return { class: attributes.class };
        },
      },
      style: {
        default: null,
        parseHTML: (element) => element.getAttribute("style"),
        renderHTML: (attributes) => {
          if (!attributes.style) return {};
          return { style: attributes.style };
        },
      },
    };
  },
  renderHTML({ HTMLAttributes }) {
    // If it's a custom button, render it exactly with its attributes, no overrides!
    if (HTMLAttributes.class?.includes("editor-custom-button")) {
      return ["a", HTMLAttributes, 0];
    }
    // For normal links, ensure we render it correctly with standard classes
    return [
      "a",
      {
        ...HTMLAttributes,
        class:
          HTMLAttributes.class || "text-primary no-underline cursor-pointer",
      },
      0,
    ];
  },
});

// Custom extension to map Enter key to insert <br /> (HardBreak) inside standard paragraphs
const CustomEnterKeymap = Extension.create({
  name: "customEnterKeymap",
  addKeyboardShortcuts() {
    return {
      Enter: () => {
        if (
          this.editor.isActive("bulletList") ||
          this.editor.isActive("orderedList") ||
          this.editor.isActive("heading") ||
          this.editor.isActive("table")
        ) {
          return false; // Fallback to default behavior
        }
        return this.editor.commands.setHardBreak();
      },
    };
  },
});

export default function TextEditor({
  value = "",
  placeholder = "Write something...",
  className = "",
  minHeight = "min-h-[350px]",
  onChange = (content: string) => {},
}: {
  value?: string;
  placeholder?: string;
  className?: string;
  minHeight?: string;
  onChange?: (content: string) => void;
}) {
  const [showTableGrid, setShowTableGrid] = useState(false);
  const [gridSize, setGridSize] = useState({ rows: 0, cols: 0 });
  const [, setSelectionUpdate] = useState(0);
  const tableBtnRef = useRef<HTMLDivElement>(null);

  // Customize Button Tool states
  const [showButtonModal, setShowButtonModal] = useState(false);
  const [btnText, setBtnText] = useState("");
  const [btnUrl, setBtnUrl] = useState("");
  const [btnStyle, setBtnStyle] = useState("primary-red");
  const [btnAlign, setBtnAlign] = useState("center");
  const [mounted, setMounted] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        bulletList: {
          HTMLAttributes: { class: "list-disc ml-5" },
        },
        orderedList: {
          HTMLAttributes: { class: "list-decimal ml-5" },
        },
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
          HTMLAttributes: { class: "font-bold" },
        },
      }),
      Underline,
      TextAlign.configure({
        types: ["heading", "paragraph", "table"],
        alignments: ["left", "center", "right"],
        defaultAlignment: "left",
      }),
      CustomLink.configure({
        openOnClick: false,
      }),
      CustomTable.configure({
        resizable: true,
        allowTableNodeSelection: true,
        lastColumnResizable: true,
      }),
      CustomTableRow,
      CustomTableHeader,
      CustomTableCell,
      Placeholder.configure({
        placeholder: placeholder,
      }),
      CustomEnterKeymap,
    ],
    content: value,
    immediatelyRender: false,
    onUpdate({ editor }) {
      const html = editor.getHTML();
      onChange(html);
    },
    onSelectionUpdate: () => {
      setSelectionUpdate((s) => s + 1);
    },
  });

  // ACTIVE ROW RESIZING LOGIC
  useEffect(() => {
    if (!editor) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.classList.contains("row-resizer-handle")) {
        e.preventDefault();
        const tr = target.closest("tr");
        if (!tr) return;

        const startY = e.pageY;
        const startHeight = tr.offsetHeight;
        tr.classList.add("is-resizing");

        const onMouseMove = (moveEvent: MouseEvent) => {
          const delta = moveEvent.pageY - startY;
          const newHeight = Math.max(40, startHeight + delta);
          tr.style.height = `${newHeight}px`;

          const cells = tr.querySelectorAll("td, th");
          cells.forEach((cell) => {
            (cell as HTMLElement).style.height = `${newHeight}px`;
          });
        };

        const onMouseUp = () => {
          tr.classList.remove("is-resizing");
          document.removeEventListener("mousemove", onMouseMove);
          document.removeEventListener("mouseup", onMouseUp);

          if (editor) {
            const html = editor.getHTML();
            onChange(html);
          }
        };

        document.addEventListener("mousemove", onMouseMove);
        document.addEventListener("mouseup", onMouseUp);
      }
    };

    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [editor, onChange]);

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value);
    }
  }, [editor, value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        tableBtnRef.current &&
        !tableBtnRef.current.contains(event.target as Node)
      ) {
        setShowTableGrid(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!editor) return null;

  const setLink = () => {
    const previousUrl = editor.getAttributes("link").href;
    const url = window.prompt("Enter URL", previousUrl);
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const openEditButtonModal = () => {
    const attrs = editor.getAttributes("link");
    if (!attrs || !attrs.class?.includes("editor-custom-button")) return;

    setIsEditing(true);

    // Get URL
    setBtnUrl(attrs.href || "");

    // Parse Style
    const styleStr = attrs.style || "";
    if (styleStr.includes("#ba2028") && !styleStr.includes("transparent")) {
      setBtnStyle("primary-red");
    } else if (
      styleStr.includes("#333333") &&
      !styleStr.includes("transparent")
    ) {
      setBtnStyle("secondary-black");
    } else if (
      styleStr.includes("#ba2028") &&
      styleStr.includes("transparent")
    ) {
      setBtnStyle("outline-red");
    } else if (
      styleStr.includes("#333333") &&
      styleStr.includes("transparent")
    ) {
      setBtnStyle("outline-black");
    }

    // Parse Alignment
    const parentParagraph = editor.state.selection.$from.node(-1);
    if (parentParagraph && parentParagraph.type.name === "paragraph") {
      setBtnAlign(parentParagraph.attrs.textAlign || "center");
    } else {
      setBtnAlign("center");
    }

    // Get Text content of the link
    const { from, to } = editor.state.selection;
    let text = "";
    if (from === to) {
      const $pos = editor.state.selection.$from;
      const linkMarkType = editor.state.schema.marks.link;
      const mark = $pos.marks().find((m) => m.type === linkMarkType);
      if (mark) {
        let start = $pos.pos;
        while (
          start > 0 &&
          $pos.doc
            .resolve(start - 1)
            .marks()
            .includes(mark)
        ) {
          start--;
        }
        let end = $pos.pos;
        while (
          end < $pos.doc.nodeSize &&
          $pos.doc
            .resolve(end + 1)
            .marks()
            .includes(mark)
        ) {
          end++;
        }
        text = $pos.doc.textBetween(start, end);
      }
    } else {
      text = editor.state.doc.textBetween(from, to, " ");
    }

    setBtnText(text || "Submit");
    setShowButtonModal(true);
  };

  const handleInsertButton = () => {
    if (!btnText.trim()) {
      alert("Please enter button text");
      return;
    }
    if (!btnUrl.trim()) {
      alert("Please enter button URL");
      return;
    }

    let bgColor = "#ba2028";
    let textColor = "#ffffff";
    let border = "none";

    if (btnStyle === "secondary-black") {
      bgColor = "#333333";
      textColor = "#ffffff";
      border = "none";
    } else if (btnStyle === "outline-red") {
      bgColor = "transparent";
      textColor = "#ba2028";
      border = "2px solid #ba2028";
    } else if (btnStyle === "outline-black") {
      bgColor = "transparent";
      textColor = "#333333";
      border = "2px solid #333333";
    }

    const buttonHtml = `<p class="editor-button-wrapper" style="text-align: ${btnAlign}; margin: 16px 0; clear: both;"><a href="${btnUrl}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background-color: ${bgColor}; color: ${textColor}; padding: 12px 28px; font-weight: 600; font-family: sans-serif; border-radius: 6px; text-decoration: none; border: ${border}; transition: all 0.2s;" class="editor-custom-button font-bold text-center">${btnText}</a></p>`;

    if (isEditing) {
      // Expand selection to entire link mark and replace
      const $pos = editor.state.selection.$from;
      const linkMarkType = editor.state.schema.marks.link;
      const mark = $pos.marks().find((m) => m.type === linkMarkType);
      if (mark) {
        let start = $pos.pos;
        while (
          start > 0 &&
          $pos.doc
            .resolve(start - 1)
            .marks()
            .includes(mark)
        ) {
          start--;
        }
        let end = $pos.pos;
        while (
          end < $pos.doc.nodeSize &&
          $pos.doc
            .resolve(end + 1)
            .marks()
            .includes(mark)
        ) {
          end++;
        }
        editor
          .chain()
          .focus()
          .setTextSelection({ from: start, to: end })
          .insertContent(buttonHtml)
          .run();
      } else {
        editor.chain().focus().insertContent(buttonHtml).run();
      }
    } else {
      editor.chain().focus().insertContent(buttonHtml).run();
    }

    // Reset state & close modal
    setBtnText("");
    setBtnUrl("");
    setBtnStyle("primary-red");
    setBtnAlign("center");
    setShowButtonModal(false);
    setIsEditing(false);
  };

  const handleHeadingChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const level = parseInt(e.target.value);
    if (level === 0) {
      editor.chain().focus().setParagraph().run();
    } else {
      editor
        .chain()
        .focus()
        .toggleHeading({ level: level as any })
        .run();
    }
  };

  const insertTable = (rows: number, cols: number) => {
    editor
      .chain()
      .focus(null, { scrollIntoView: false })
      .insertTable({ rows, cols, withHeaderRow: true })
      .run();
    setShowTableGrid(false);
  };

  const getBtnClass = (
    isActive: boolean,
    type: "danger" | "success" | "normal" = "normal",
  ) => {
    const base = "p-1.5 rounded transition-all duration-200 ";
    if (isActive) {
      return (
        base +
        "bg-primary/10 dark:bg-primary/20 text-primary shadow-inner is-active ring-1 ring-primary/30"
      );
    }
    if (type === "danger") return base + "text-red hover:bg-red/10";
    if (type === "success") return base + "text-green hover:bg-green/10";
    return (
      base + "text-dark-5 dark:text-dark-6 hover:bg-gray-2 dark:hover:bg-dark-3"
    );
  };

  return (
    <div
      className={`overflow-hidden rounded border border-stroke bg-white dark:border-stroke-dark dark:bg-gray-dark ${className}`}
    >
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-stroke bg-gray-1 p-1.5 dark:border-stroke-dark dark:bg-dark-2">
        {/* Undo / Redo */}
        <div className="flex items-center gap-1 border-r border-stroke pr-1.5 dark:border-stroke-dark">
          <button
            type="button"
            onClick={() =>
              editor.chain().focus(null, { scrollIntoView: false }).undo().run()
            }
            disabled={!editor.can().undo()}
            className={
              getBtnClass(false) +
              (editor.can().undo() ? "" : " cursor-not-allowed opacity-30")
            }
            title="Undo"
          >
            <FiRotateCcw size={16} />
          </button>
          <button
            type="button"
            onClick={() =>
              editor.chain().focus(null, { scrollIntoView: false }).redo().run()
            }
            disabled={!editor.can().redo()}
            className={
              getBtnClass(false) +
              (editor.can().redo() ? "" : " cursor-not-allowed opacity-30")
            }
            title="Redo"
          >
            <FiRotateCw size={16} />
          </button>
        </div>

        {/* Headings */}
        <div className="flex items-center gap-1 border-r border-stroke px-1.5 dark:border-stroke-dark">
          <select
            value={
              [1, 2, 3, 4, 5, 6].find((l) =>
                editor.isActive("heading", { level: l as any }),
              ) || "0"
            }
            onChange={handleHeadingChange}
            className="rounded border border-stroke bg-white px-2 py-1 text-xs text-dark outline-none transition-colors focus:border-primary dark:border-stroke-dark dark:bg-dark-2 dark:text-white"
          >
            <option value="0">Normal Text</option>
            {[1, 2, 3, 4, 5, 6].map((l) => (
              <option key={l} value={l}>
                Heading {l}
              </option>
            ))}
          </select>
        </div>

        {/* Basic Formatting */}
        <div className="flex items-center gap-1 border-r border-stroke px-1.5 dark:border-stroke-dark">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={getBtnClass(editor.isActive("bold"))}
            title="Bold"
          >
            <FiBold size={16} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={getBtnClass(editor.isActive("italic"))}
            title="Italic"
          >
            <FiItalic size={16} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            className={getBtnClass(editor.isActive("underline"))}
            title="Underline"
          >
            <FiUnderline size={16} />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center gap-1 border-r border-stroke px-1.5 dark:border-stroke-dark">
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign("left").run()}
            className={getBtnClass(
              editor.isActive({ textAlign: "left" }) ||
                (!editor.isActive({ textAlign: "center" }) &&
                  !editor.isActive({ textAlign: "right" })),
            )}
            title="Align Left / Float Left"
          >
            <FiAlignLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign("center").run()}
            className={getBtnClass(editor.isActive({ textAlign: "center" }))}
            title="Align Center"
          >
            <FiAlignCenter size={16} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().setTextAlign("right").run()}
            className={getBtnClass(editor.isActive({ textAlign: "right" }))}
            title="Align Right / Float Right"
          >
            <FiAlignRight size={16} />
          </button>
        </div>

        {/* Lists */}
        <div className="flex items-center gap-1 border-r border-stroke px-1.5 dark:border-stroke-dark">
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={getBtnClass(editor.isActive("bulletList"))}
            title="Bullet List"
          >
            <FiList size={16} />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={getBtnClass(editor.isActive("orderedList"))}
            title="Ordered List"
          >
            <FiHash size={16} />
          </button>
        </div>

        {/* Links */}
        <div className="flex items-center gap-1 border-r border-stroke px-1.5 dark:border-stroke-dark">
          <button
            type="button"
            onClick={setLink}
            className={getBtnClass(editor.isActive("link"))}
            title="Link"
          >
            <FiLink size={16} />
          </button>
          <button
            type="button"
            onClick={() => {
              setIsEditing(false);
              setBtnText("");
              setBtnUrl("");
              setBtnStyle("primary-red");
              setBtnAlign("center");
              setShowButtonModal(true);
            }}
            className={getBtnClass(false)}
            title="Insert Customize Button"
          >
            <FiMousePointer size={16} />
          </button>
          {editor.isActive("link") &&
            editor
              .getAttributes("link")
              .class?.includes("editor-custom-button") && (
              <button
                type="button"
                onClick={openEditButtonModal}
                className={getBtnClass(true)}
                title="Edit Button"
              >
                <FiEdit size={16} />
              </button>
            )}
        </div>

        {/* Table Tool */}
        <div
          className="relative flex items-center gap-1 pl-1.5"
          ref={tableBtnRef}
        >
          <button
            type="button"
            onClick={() => setShowTableGrid(!showTableGrid)}
            className={
              getBtnClass(showTableGrid || editor.isActive("table")) +
              " flex items-center gap-0.5"
            }
            title="Table Tools"
          >
            <FiGrid size={16} />
            <FiChevronDown size={10} />
          </button>

          {showTableGrid && (
            <div className="absolute left-0 top-full z-50 mt-1 min-w-[220px] rounded-lg border border-stroke bg-white p-3 shadow-xl dark:border-stroke-dark dark:bg-dark-2">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-dark-5 dark:text-dark-6">
                Insert Table{" "}
                {gridSize.rows > 0 ? `(${gridSize.rows}x${gridSize.cols})` : ""}
              </p>
              <div className="grid grid-cols-10 gap-1">
                {Array.from({ length: 100 }).map((_, i) => {
                  const r = Math.floor(i / 10) + 1;
                  const c = (i % 10) + 1;
                  const active = r <= gridSize.rows && c <= gridSize.cols;
                  return (
                    <div
                      key={i}
                      onMouseEnter={() => setGridSize({ rows: r, cols: c })}
                      onClick={() => insertTable(r, c)}
                      className={`h-4 w-4 cursor-pointer rounded-sm border transition-all duration-100 ${
                        active
                          ? "scale-110 border-primary bg-primary shadow-sm"
                          : "border-gray-2 hover:border-primary/50 dark:border-dark-3"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {editor.isActive("table") && !showTableGrid && (
            <div className="animate-fadeIn ml-1.5 flex items-center gap-1 border-l border-stroke pl-1.5 dark:border-stroke-dark">
              <button
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus(null, { scrollIntoView: false })
                    .addRowAfter()
                    .run()
                }
                className="rounded px-1.5 py-0.5 text-[10px] font-bold text-green hover:bg-gray-2"
              >
                + Row
              </button>
              <button
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus(null, { scrollIntoView: false })
                    .addColumnAfter()
                    .run()
                }
                className="rounded px-1.5 py-0.5 text-[10px] font-bold text-green hover:bg-gray-2"
              >
                + Col
              </button>
              <button
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus(null, { scrollIntoView: false })
                    .deleteRow()
                    .run()
                }
                className="rounded px-1.5 py-0.5 text-[10px] font-bold text-red hover:bg-gray-2"
              >
                - Row
              </button>
              <button
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus(null, { scrollIntoView: false })
                    .deleteColumn()
                    .run()
                }
                className="rounded px-1.5 py-0.5 text-[10px] font-bold text-red hover:bg-gray-2"
              >
                - Col
              </button>
              <button
                type="button"
                onClick={() =>
                  editor
                    .chain()
                    .focus(null, { scrollIntoView: false })
                    .deleteTable()
                    .run()
                }
                className="rounded p-1 text-red hover:bg-red/10"
              >
                <FiTrash2 size={16} />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="scrollbar-hide relative overflow-x-auto">
        <EditorContent
          editor={editor}
          className={`prose-editor max-h-[65dvh] ${minHeight} cursor-text overflow-y-auto bg-white p-5 dark:bg-dark dark:text-white ${className}`}
          onClick={() => {
            if (!editor.isFocused) {
              editor.chain().focus(null, { scrollIntoView: false }).run();
            }
          }}
        />
      </div>

      <style jsx global>{`
        .prose-editor .tiptap {
          outline: none !important;
        }
        .prose-editor .tiptap h1 {
          font-size: 2.25rem !important;
          font-weight: bold !important;
          margin-top: 1.5rem !important;
          margin-bottom: 0.75rem !important;
          line-height: 1.25 !important;
          display: block !important;
        }
        .prose-editor .tiptap h2 {
          font-size: 1.875rem !important;
          font-weight: bold !important;
          margin-top: 1.5rem !important;
          margin-bottom: 0.75rem !important;
          line-height: 1.3 !important;
          display: block !important;
        }
        .prose-editor .tiptap h3 {
          font-size: 1.5rem !important;
          font-weight: bold !important;
          margin-top: 1.5rem !important;
          margin-bottom: 0.75rem !important;
          line-height: 1.35 !important;
          display: block !important;
        }
        .prose-editor .tiptap h4 {
          font-size: 1.25rem !important;
          font-weight: bold !important;
          margin-top: 1rem !important;
          margin-bottom: 0.5rem !important;
          line-height: 1.4 !important;
          display: block !important;
        }
        .prose-editor .tiptap h5 {
          font-size: 1.125rem !important;
          font-weight: bold !important;
          margin-top: 1rem !important;
          margin-bottom: 0.5rem !important;
          line-height: 1.4 !important;
          display: block !important;
        }
        .prose-editor .tiptap h6 {
          font-size: 1rem !important;
          font-weight: bold !important;
          margin-top: 1rem !important;
          margin-bottom: 0.5rem !important;
          line-height: 1.4 !important;
          display: block !important;
        }
        .prose-editor .tiptap .editor-custom-button {
          display: inline-block !important;
          transition: all 0.2s ease-in-out !important;
          cursor: pointer !important;
        }
        .prose-editor .tiptap .editor-custom-button:hover {
          opacity: 0.9 !important;
          transform: translateY(-1px) !important;
        }
        .prose-editor .tiptap a {
          text-decoration: none !important;
        }
        .prose-editor .tiptap a u {
          text-decoration: underline !important;
        }
        .prose-editor .tiptap a strong,
        .prose-editor .tiptap a b {
          font-weight: bold !important;
        }
        .prose-editor .tiptap p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #adb5bd;
          pointer-events: none;
          height: 0;
          font-style: italic;
        }

        /* RESPONSIVE TABLE WRAPPING */
        .prose-editor table {
          border-collapse: collapse;
          table-layout: fixed;
          width: 100%;
          margin: 1.5rem 0;
          border: 1.5px solid #a1a1aa !important;
          box-sizing: border-box;
          position: relative;
          min-width: 100%; /* Ensure it fills at least the width */
        }

        /* Mobile specific min-width to trigger scroll */
        @media (max-width: 768px) {
          .prose-editor table {
            min-width: 600px !important; /* Force a minimum width on mobile to ensure it's readable and scrolls */
          }
          .prose-editor {
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
          }
        }

        .prose-editor table[style*="text-align: left"],
        .prose-editor table[style*="text-align: right"] {
          width: auto;
          max-width: 100%;
        }

        .prose-editor table[style*="text-align: left"] {
          float: left;
          margin-right: 2rem;
          margin-bottom: 1rem;
          clear: left;
        }
        .prose-editor table[style*="text-align: right"] {
          float: right;
          margin-left: 2rem;
          margin-bottom: 1rem;
          clear: right;
        }
        .prose-editor table[style*="text-align: center"] {
          margin-left: auto;
          margin-right: auto;
          float: none;
          clear: both;
          display: table;
        }

        .prose-editor .tiptap table.ProseMirror-selectednode {
          outline: 2px solid #5750f1;
        }

        .prose-editor .tiptap table.ProseMirror-selectednode::after {
          content: "";
          position: absolute;
          width: 12px;
          height: 12px;
          background: #5750f1;
          border: 2px solid white;
          bottom: -6px;
          right: -6px;
          cursor: nwse-resize;
          z-index: 100;
          border-radius: 2px;
        }

        .dark .prose-editor table {
          border-color: #52525b !important;
        }

        .prose-editor td,
        .prose-editor th {
          min-width: 80px; /* Minimum cell width to prevent squashing */
          border: 1px solid #a1a1aa !important;
          padding: 12px;
          vertical-align: top;
          box-sizing: border-box;
          position: relative;
          height: auto;
        }

        .row-resizer-handle {
          position: absolute;
          left: 0;
          right: 0;
          bottom: -5px;
          height: 10px;
          cursor: row-resize;
          z-index: 50;
          background: transparent;
        }

        .prose-editor tr:hover .row-resizer-handle {
          background: rgba(87, 80, 241, 0.15);
        }

        .prose-editor tr.is-resizing {
          background-color: rgba(87, 80, 241, 0.05);
        }

        .prose-editor .column-resize-handle {
          position: absolute;
          right: -2px;
          top: 0;
          bottom: -2px;
          width: 6px;
          background-color: #5750f1;
          pointer-events: none;
          z-index: 20;
        }

        .prose-editor th {
          font-weight: bold;
          text-align: left;
          background-color: #f4f4f5;
        }
        .dark .prose-editor th {
          background-color: #27272a;
        }

        .prose-editor .selectedCell:after {
          z-index: 2;
          content: "";
          position: absolute;
          left: 0;
          right: 0;
          top: 0;
          bottom: 0;
          background: rgba(87, 80, 241, 0.08);
          pointer-events: none;
        }

        .animate-fadeIn {
          animation: fadeIn 0.15s ease-out;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-3px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {mounted &&
        showButtonModal &&
        createPortal(
          <div className="animate-fadeIn fixed inset-0 z-[99999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-gray-900">
              <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">
                {isEditing
                  ? "Edit Customize Button"
                  : "Insert Customize Button"}
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Button Text
                  </label>
                  <input
                    type="text"
                    value={btnText}
                    onChange={(e) => setBtnText(e.target.value)}
                    placeholder="e.g. Contact Us"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Button URL / Link
                  </label>
                  <input
                    type="text"
                    value={btnUrl}
                    onChange={(e) => setBtnUrl(e.target.value)}
                    placeholder="e.g. /contact or https://example.com"
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Button Style
                    </label>
                    <select
                      value={btnStyle}
                      onChange={(e) => setBtnStyle(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    >
                      <option value="primary-red">Primary Red</option>
                      <option value="secondary-black">Secondary Black</option>
                      <option value="outline-red">Outline Red</option>
                      <option value="outline-black">Outline Black</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      Alignment
                    </label>
                    <select
                      value={btnAlign}
                      onChange={(e) => setBtnAlign(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                </div>

                {/* Preview */}
                <div className="mt-4 rounded-lg border border-dashed border-gray-300 p-4 dark:border-gray-700">
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Preview
                  </span>
                  <div style={{ textAlign: btnAlign as any }}>
                    <span
                      style={{
                        display: "inline-block",
                        backgroundColor:
                          btnStyle === "primary-red"
                            ? "#ba2028"
                            : btnStyle === "secondary-black"
                              ? "#333333"
                              : "transparent",
                        color:
                          btnStyle === "primary-red" ||
                          btnStyle === "secondary-black"
                            ? "#ffffff"
                            : btnStyle === "outline-red"
                              ? "#ba2028"
                              : "#333333",
                        padding: "10px 24px",
                        fontWeight: 600,
                        borderRadius: "6px",
                        border:
                          btnStyle === "outline-red"
                            ? "2px solid #ba2028"
                            : btnStyle === "outline-black"
                              ? "2px solid #333333"
                              : "none",
                      }}
                    >
                      {btnText || "Button Text"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowButtonModal(false)}
                  className="rounded-lg bg-gray-100 px-4 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInsertButton}
                  className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white transition-colors hover:bg-blue-700"
                >
                  {isEditing ? "Update Button" : "Insert Button"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
