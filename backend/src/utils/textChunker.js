
const splitTextIntoChunks = (
  text,
  chunkSize = 1000,
  overlap = 150
) => {
  if (!text || typeof text !== "string") {
    return [];
  }

  if (overlap >= chunkSize) {
    throw new Error("Overlap must be smaller than chunk size");
  }

  // Clean unnecessary spaces and line breaks
  const cleanText = text
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!cleanText) {
    return [];
  }

  const chunks = [];
  let start = 0;

  while (start < cleanText.length) {
    let end = Math.min(start + chunkSize, cleanText.length);

    // Try to end at a word boundary
    if (end < cleanText.length) {
      const lastSpace = cleanText.lastIndexOf(" ", end);

      if (lastSpace > start + chunkSize * 0.7) {
        end = lastSpace;
      }
    }

    const chunk = cleanText.slice(start, end).trim();

    if (chunk) {
      chunks.push(chunk);
    }

    if (end >= cleanText.length) {
      break;
    }

    start = end - overlap;
  }

  return chunks;
};

module.exports = {
  splitTextIntoChunks,
};
