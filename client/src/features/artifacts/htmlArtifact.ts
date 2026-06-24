export interface HtmlArtifact {
  html: string;
  fileName: string;
}

const htmlFencePattern = /```(?:html|HTML)\s*([\s\S]*?)```/g;

export function extractHtmlArtifact(content: string): HtmlArtifact | undefined {
  const fencedBlocks = [...content.matchAll(htmlFencePattern)]
    .map((match) => match[1]?.trim() ?? '')
    .filter(Boolean);
  const html = fencedBlocks.find(looksLikeHtml) ?? (looksLikeHtml(content) ? content.trim() : undefined);

  if (!html) {
    return undefined;
  }

  return {
    html,
    fileName: getHtmlFileName(content),
  };
}

export function previewHtmlArtifact(artifact: HtmlArtifact) {
  const url = createHtmlObjectUrl(artifact.html);
  window.open(url, '_blank', 'noopener,noreferrer');
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function downloadHtmlArtifact(artifact: HtmlArtifact) {
  const url = createHtmlObjectUrl(artifact.html);
  const link = document.createElement('a');
  link.href = url;
  link.download = artifact.fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function createHtmlObjectUrl(html: string) {
  return URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
}

function looksLikeHtml(value: string) {
  return /<!doctype html>|<html[\s>]|<body[\s>]|<script[\s>]|<canvas[\s>]/i.test(value);
}

function getHtmlFileName(content: string) {
  const title = content.match(/<title>(.*?)<\/title>/i)?.[1]?.trim();
  const normalizedTitle = title
    ?.replace(/[<>:"/\\|?*]/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 40);

  return `${normalizedTitle || 'ai-html-artifact'}.html`;
}
