import { useEffect, type ReactNode } from "react";
import { Button, Tooltip, theme as antdTheme } from "antd";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Heading02Icon,
  Link01Icon,
  LeftToRightBlockQuoteIcon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Redo02Icon,
  TextAlignCenterIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
  TextUnderlineIcon,
  Undo02Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { Icon } from "@/components/common/Icon";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  editable?: boolean;
  placeholder?: string;
  minHeight?: number;
}

/**
 * Профессиональный редактор писем на TipTap (ProseMirror).
 * Тулбар в стиле приложения: спокойный, минималистичный, без визуального шума.
 * Загружается лениво – движок не попадает в стартовый бандл.
 */
export default function RichTextEditor({
  value,
  onChange,
  editable = true,
  placeholder,
  minHeight = 220,
}: RichTextEditorProps) {
  const { token } = antdTheme.useToken();

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: placeholder ?? "Текст ответа…" }),
    ],
    content: value,
    editable,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  useEffect(() => {
    editor?.setEditable(editable);
  }, [editable, editor]);

  if (!editor) return null;

  const tool = (
    icon: IconSvgElement,
    title: string,
    active: boolean,
    onClick: () => void,
    disabled = false,
  ): ReactNode => (
    <Tooltip title={title} key={title}>
      <Button
        type="text"
        size="small"
        disabled={disabled}
        onClick={onClick}
        className={active ? "rte-btn rte-btn-active" : "rte-btn"}
        icon={<Icon icon={icon} size={16} />}
      />
    </Tooltip>
  );

  const divider = (key: string) => <span className="rte-divider" key={key} />;

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Ссылка (URL)", prev ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div
      className="rte"
      style={{
        border: `1px solid ${token.colorBorder}`,
        borderRadius: 12,
        overflow: "hidden",
        background: token.colorBgContainer,
      }}
    >
      {editable && (
        <div
          className="rte-toolbar"
          style={{
            borderBottom: `1px solid ${token.colorBorderSecondary}`,
            background: token.colorFillQuaternary,
          }}
        >
          {tool(TextBoldIcon, "Жирный", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run())}
          {tool(TextItalicIcon, "Курсив", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run())}
          {tool(TextUnderlineIcon, "Подчёркнутый", editor.isActive("underline"), () => editor.chain().focus().toggleUnderline().run())}
          {tool(TextStrikethroughIcon, "Зачёркнутый", editor.isActive("strike"), () => editor.chain().focus().toggleStrike().run())}
          {divider("d1")}
          {tool(Heading02Icon, "Заголовок", editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run())}
          {tool(LeftToRightListBulletIcon, "Маркированный список", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run())}
          {tool(LeftToRightListNumberIcon, "Нумерованный список", editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run())}
          {tool(LeftToRightBlockQuoteIcon, "Цитата", editor.isActive("blockquote"), () => editor.chain().focus().toggleBlockquote().run())}
          {divider("d2")}
          {tool(TextAlignLeftIcon, "По левому краю", editor.isActive({ textAlign: "left" }), () => editor.chain().focus().setTextAlign("left").run())}
          {tool(TextAlignCenterIcon, "По центру", editor.isActive({ textAlign: "center" }), () => editor.chain().focus().setTextAlign("center").run())}
          {tool(TextAlignRightIcon, "По правому краю", editor.isActive({ textAlign: "right" }), () => editor.chain().focus().setTextAlign("right").run())}
          {divider("d3")}
          {tool(Link01Icon, "Ссылка", editor.isActive("link"), setLink)}
          {divider("d4")}
          {tool(Undo02Icon, "Отменить", false, () => editor.chain().focus().undo().run(), !editor.can().undo())}
          {tool(Redo02Icon, "Повторить", false, () => editor.chain().focus().redo().run(), !editor.can().redo())}
        </div>
      )}
      <EditorContent editor={editor} className="rte-content" style={{ minHeight }} />
    </div>
  );
}
