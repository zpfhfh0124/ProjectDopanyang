import type { ReactNode } from "react";
import type { LegalBlock } from "@/lib/notion/legal";

function BlockText({ text }: Pick<LegalBlock, "text">) {
  return text.map(({ plain_text, href, annotations }, index) => {
    let content: ReactNode = plain_text;
    if (annotations?.bold) content = <strong>{content}</strong>;
    if (annotations?.italic) content = <em>{content}</em>;
    if (annotations?.strikethrough) content = <s>{content}</s>;
    return href && /^(https?:\/\/|mailto:|tel:)/i.test(href)
      ? <a key={index} href={href} className="underline">{content}</a>
      : <span key={index}>{content}</span>;
  });
}

export default function LegalBlocks({ blocks }: { blocks: LegalBlock[] }) {
  const elements: ReactNode[] = [];
  for (let index = 0; index < blocks.length;) {
    const block = blocks[index];
    const { id, type, text, children } = block;
    if (type === "numbered_list_item" || type === "bulleted_list_item") {
      const List = type === "numbered_list_item" ? "ol" : "ul";
      const items = [];
      while (blocks[index]?.type === type) {
        const item = blocks[index++];
        items.push(<li key={item.id}><BlockText text={item.text} /><LegalBlocks blocks={item.children} /></li>);
      }
      elements.push(<List key={id} className={List === "ol" ? "list-decimal pl-6" : "list-disc pl-6"}>{items}</List>);
      continue;
    }

    const body = <BlockText text={text} />;
    const nested = children.length > 0 && <LegalBlocks blocks={children} />;
    switch (type) {
      case "heading_1":
      case "heading_2":
      case "heading_3": {
        const Heading = type === "heading_3" ? "h3" : "h2";
        elements.push(<div key={id}><Heading className="text-base font-bold">{body}</Heading>{nested}</div>);
        break;
      }
      case "quote":
      case "callout":
        elements.push(<blockquote key={id} className="border-l-2 border-[var(--border)] pl-3">{body}{nested}</blockquote>);
        break;
      case "divider":
        elements.push(<hr key={id} className="border-[var(--border)]" />);
        break;
      case "toggle":
        elements.push(<details key={id} open><summary>{body}</summary>{nested}</details>);
        break;
      default:
        elements.push(<div key={id}><p>{body}</p>{nested}</div>);
    }
    index++;
  }

  return blocks.length > 0 && <div className="space-y-3 whitespace-pre-line">{elements}</div>;
}
