import { MinimalPairsView, SoundsBlockView } from "@/components/audio/sound-blocks";
import type { Block } from "@/lib/content/schema";

import { Callout } from "./callout";
import { DataTable } from "./data-table";
import { ExampleCard } from "./example-card";
import { Formula } from "./formula";
import { MistakeBox } from "./mistake-box";
import { RichText } from "./rich-text";
import { VideoEmbed } from "./video-embed";

/** Renders one validated content block. Adding a block type means adding a case here. */
export function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case "heading":
      return block.level === 2 ? (
        <h2 className="pt-4 text-2xl font-semibold">{block.text}</h2>
      ) : (
        <h3 className="pt-2 text-xl font-semibold">{block.text}</h3>
      );
    case "paragraph":
      return (
        <p className="leading-[1.75]">
          <RichText text={block.text} />
        </p>
      );
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      return (
        <List
          className={
            block.ordered ? "list-decimal space-y-1.5 pl-6" : "list-disc space-y-1.5 pl-6 marker:text-blush-ink"
          }
        >
          {block.items.map((item) => (
            <li key={item} className="leading-[1.75]">
              <RichText text={item} />
            </li>
          ))}
        </List>
      );
    }
    case "callout":
      return (
        <Callout tone={block.tone} title={block.title}>
          <RichText text={block.text} />
        </Callout>
      );
    case "formula":
      return <Formula title={block.title} rows={block.rows} />;
    case "example":
      return <ExampleCard {...block} />;
    case "mistake":
      return <MistakeBox wrong={block.wrong} right={block.right} explanation={block.explanation} />;
    case "table":
      return <DataTable caption={block.caption} headers={block.headers} rows={block.rows} />;
    case "sounds":
      return <SoundsBlockView block={block} />;
    case "minimal_pairs":
      return <MinimalPairsView block={block} />;
    case "video":
      return <VideoEmbed videoId={block.videoId} title={block.title} channel={block.channel} />;
  }
}

export function BlockRenderer({ blocks }: { blocks: Block[] }) {
  return (
    <div className="prose-lesson space-y-4">
      {blocks.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
    </div>
  );
}
