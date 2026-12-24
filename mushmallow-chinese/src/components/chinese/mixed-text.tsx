/** Vietnamese text with Chinese inside it, each part marked with its own language. */
export function MixedText({ children }: { children: string }) {
  return children.split(/(\p{Script=Han}[\p{Script=Han}，、。？！…]*)/u).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="zh-CN">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
