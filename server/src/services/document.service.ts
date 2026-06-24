import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import type { ParsedDocument } from '../types/document.js';

const MAX_DOCUMENT_CHARS = 60_000;

export async function parseDocument(file: {
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<ParsedDocument> {
  const extension = getExtension(file.fileName);
  const content = await extractText(extension, file.buffer);
  const normalizedContent = normalizeText(content).slice(0, MAX_DOCUMENT_CHARS);

  if (!normalizedContent) {
    throw new Error('未能从文件中提取到有效文本。');
  }

  return {
    fileName: file.fileName,
    mimeType: file.mimeType,
    size: file.buffer.byteLength,
    content: normalizedContent,
    characterCount: normalizedContent.length,
  };
}

async function extractText(extension: string, buffer: Buffer) {
  if (extension === 'txt' || extension === 'md' || extension === 'markdown') {
    return buffer.toString('utf8');
  }

  if (extension === 'docx') {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (extension === 'pdf') {
    const parser = new PDFParse({ data: buffer });
    const result = await parser.getText();
    await parser.destroy();
    return result.text;
  }

  throw new Error('暂不支持该文件类型，请上传 PDF、Word、Markdown 或 TXT 文件。');
}

function normalizeText(content: string) {
  return content.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function getExtension(fileName: string) {
  return fileName.split('.').pop()?.toLowerCase() ?? '';
}
