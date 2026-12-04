"use client";
// SA-GATHER-EDITOR-TOOLBAR
// Keep formatting controls separate so the editor coordinator stays focused on document behaviour.
import type { ChangeEvent, RefObject } from "react";
import type { Editor } from "@tiptap/react";
import { Bold, Code2, Heading1, Heading2, ImagePlus, Italic, Link2, List, ListChecks, ListOrdered, Minus, Quote, Redo2, Strikethrough, Table2, Underline as UnderlineIcon, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
type Props = { editor: Editor; appearance: "default"|"minimal"; imageInputRef: RefObject<HTMLInputElement|null>; onAddLink:()=>void; onImageFileChange:(event:ChangeEvent<HTMLInputElement>)=>void; onAddImage:()=>void };
export function EditorToolbar({editor,appearance,imageInputRef,onAddLink,onImageFileChange,onAddImage}:Props) {
 const tools = [
  {label:"Bold",icon:Bold,active:editor.isActive("bold"),run:()=>editor.chain().focus().toggleBold().run()},
  {label:"Italic",icon:Italic,active:editor.isActive("italic"),run:()=>editor.chain().focus().toggleItalic().run()},
  {label:"Underline",icon:UnderlineIcon,active:editor.isActive("underline"),run:()=>editor.chain().focus().toggleUnderline().run()},
  {label:"Strike-through",icon:Strikethrough,active:editor.isActive("strike"),run:()=>editor.chain().focus().toggleStrike().run()},
  {label:"Heading 1",icon:Heading1,active:editor.isActive("heading",{level:1}),run:()=>editor.chain().focus().toggleHeading({level:1}).run()},
  {label:"Heading 2",icon:Heading2,active:editor.isActive("heading",{level:2}),run:()=>editor.chain().focus().toggleHeading({level:2}).run()},
  {label:"Bulleted list",icon:List,active:editor.isActive("bulletList"),run:()=>editor.chain().focus().toggleBulletList().run()},
  {label:"Numbered list",icon:ListOrdered,active:editor.isActive("orderedList"),run:()=>editor.chain().focus().toggleOrderedList().run()},
  {label:"Checklist",icon:ListChecks,active:editor.isActive("taskList"),run:()=>editor.chain().focus().toggleTaskList().run()},
  {label:"Quote",icon:Quote,active:editor.isActive("blockquote"),run:()=>editor.chain().focus().toggleBlockquote().run()},
  {label:"Code block",icon:Code2,active:editor.isActive("codeBlock"),run:()=>editor.chain().focus().toggleCodeBlock().run()},
  {label:"Divider",icon:Minus,active:false,run:()=>editor.chain().focus().setHorizontalRule().run()},
  {label:"Table",icon:Table2,active:editor.isActive("table"),run:()=>editor.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run()},
 ];
 return <div className={appearance==="minimal"?"sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-border bg-background/90 p-2 backdrop-blur":"flex flex-wrap items-center gap-1 border-b bg-muted/60 p-2"}>
  {tools.map(({label,icon:Icon,active,run})=><Button key={label} type="button" size="icon" variant={active?"secondary":"ghost"} aria-label={label} aria-pressed={active} title={label} onMouseDown={e=>e.preventDefault()} onClick={run} className="size-8"><Icon className="size-4"/></Button>)}
  <span className="mx-1 h-6 w-px bg-border"/>
  <Button type="button" size="icon" variant="ghost" aria-label="Insert link" title="Insert link" onMouseDown={e=>e.preventDefault()} onClick={onAddLink} className="size-8"><Link2 className="size-4"/></Button>
  <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={onImageFileChange}/>
  <Button type="button" size="icon" variant="ghost" aria-label="Upload image" title="Upload image" onMouseDown={e=>e.preventDefault()} onClick={onAddImage} className="size-8"><ImagePlus className="size-4"/></Button>
  <span className="ml-auto flex items-center gap-1"><Button type="button" size="icon" variant="ghost" aria-label="Undo" title="Undo" disabled={!editor.can().undo()} onClick={()=>editor.chain().focus().undo().run()} className="size-8"><Undo2 className="size-4"/></Button><Button type="button" size="icon" variant="ghost" aria-label="Redo" title="Redo" disabled={!editor.can().redo()} onClick={()=>editor.chain().focus().redo().run()} className="size-8"><Redo2 className="size-4"/></Button></span>
 </div>;
}
