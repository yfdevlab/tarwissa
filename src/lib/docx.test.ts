import { describe, expect, it } from "vite-plus/test";
import { createDocxBlob } from "./docx";

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);

async function readBlobText(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 1) text += String.fromCharCode(bytes[i]);
  return text;
}

describe("Word .docx export", () => {
  it("packages a stored ZIP with the header image at the top of the document", async () => {
    const blob = createDocxBlob(PNG_BYTES, 1700, 520);
    expect(blob.type).toBe(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    const text = await readBlobText(blob);
    expect(text.startsWith("PK\x03\x04")).toBe(true);
    expect(text).toContain("[Content_Types].xml");
    expect(text).toContain("word/document.xml");
    expect(text).toContain("word/styles.xml");
    expect(text).toContain("word/media/header.png");
    expect(text).toContain("media/header.png");
    expect(text).not.toContain("word/header1.xml");
    expect(text).toContain('<w:pgSz w:w="11906" w:h="16838"/>');
    expect(text).toContain("<w:bidi/>");
    expect(text).toContain('r:embed="rId2"');
  });

  it("supports placing the header inside the Word page header", async () => {
    const blob = createDocxBlob(PNG_BYTES, 1700, 520, { inWordHeader: true });
    const text = await readBlobText(blob);
    expect(text).toContain("word/header1.xml");
    expect(text).toContain("word/_rels/header1.xml.rels");
    expect(text).toContain('<w:headerReference w:type="default" r:id="rId2"/>');
    expect(text).toContain('r:embed="rId1"');
    expect(text).toContain("media/header.png");
  });

  it("caps very tall header images to the printable page height", async () => {
    const blob = createDocxBlob(PNG_BYTES, 1000, 3000);
    const text = await readBlobText(blob);
    const extent = text.match(/<wp:extent cx="(\d+)" cy="(\d+)"\/>/);
    expect(extent).not.toBeNull();
    const cy = Number(extent?.[2]);
    expect(cy).toBeLessThanOrEqual(250 * 36000);
  });
});
