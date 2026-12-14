import { render, screen } from "@testing-library/react";
import { Library } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { highlightPhrases } from "@/components/content/example-card";
import { Formula } from "@/components/content/formula";
import { MistakeBox } from "@/components/content/mistake-box";
import { RichText } from "@/components/content/rich-text";
import { StatTile } from "@/components/dashboard/stat-tile";
import { TagBreakdown } from "@/components/exam/exam-parts";
import { ComingSoon } from "@/components/states/coming-soon";

describe("RichText", () => {
  it("renders bold and italic without injecting HTML", () => {
    const { container } = render(<RichText text={"Use **does** with *she*. <script>alert(1)</script>"} />);
    expect(container.querySelector("strong")?.textContent).toBe("does");
    expect(container.querySelector("em")?.textContent).toBe("she");
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("<script>alert(1)</script>");
  });
});

describe("highlightPhrases", () => {
  it("wraps each phrase in a mark element", () => {
    const { container } = render(
      <p>{highlightPhrases("He usually walks, but today he is taking the bus.", ["usually walks", "is taking"])}</p>,
    );
    const marks = Array.from(container.querySelectorAll("mark")).map((m) => m.textContent);
    expect(marks).toEqual(["usually walks", "is taking"]);
  });
  it("escapes regex characters in phrases", () => {
    const { container } = render(<p>{highlightPhrases("Is it (really) true?", ["(really)"])}</p>);
    expect(container.querySelector("mark")?.textContent).toBe("(really)");
  });
});

describe("Formula", () => {
  it("joins parts with plus signs and exposes the pattern to screen readers", () => {
    render(<Formula rows={[{ label: "Khẳng định (+)", parts: ["S", "V-s/es", "O"] }]} />);
    expect(screen.getByLabelText("S + V-s/es + O")).toBeInTheDocument();
  });
});

describe("MistakeBox", () => {
  it("labels the wrong and the right sentence", () => {
    render(<MistakeBox wrong="She don't like it." right="She doesn't like it." explanation="Ngôi thứ ba số ít." />);
    expect(screen.getByText("Sai:")).toBeInTheDocument();
    expect(screen.getByText("Đúng:")).toBeInTheDocument();
  });
});

describe("StatTile", () => {
  it("says there is no data instead of showing a number", () => {
    render(<StatTile icon={Library} label="Từ vựng đã học" value={null} />);
    expect(screen.getByText("Chưa có dữ liệu")).toBeInTheDocument();
  });
  it("shows the value and unit when present", () => {
    render(<StatTile icon={Library} label="Thời gian" value={42} unit="phút" />);
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("phút")).toBeInTheDocument();
  });
});

describe("ComingSoon", () => {
  it("names the phase and the planned features", () => {
    render(<ComingSoon phase={5} features={["Đề giữa kì 1"]} />);
    expect(screen.getByText(/Phase 5: Test Center/)).toBeInTheDocument();
    expect(screen.getByText("Đề giữa kì 1")).toBeInTheDocument();
  });
});

describe("TagBreakdown", () => {
  it("merges tags with the same meaning and lists the weakest first", () => {
    const { container } = render(
      <TagBreakdown
        tags={{
          "grammar.possessive": { correct: 1, total: 2 },
          "grammar.possessives": { correct: 0, total: 2 },
          "vocab.signs": { correct: 0, total: 2 },
        }}
      />,
    );
    const rows = [...container.querySelectorAll("li")].map((li) => li.textContent);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatch(/0\/2/);
    expect(rows[1]).toMatch(/1\/4/);
  });
});
