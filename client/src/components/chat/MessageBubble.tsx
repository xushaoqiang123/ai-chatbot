import { useEffect, useRef, useState } from 'react';
import { Copy, Download, ExternalLink, Volume2, VolumeX } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import type { ChatMessage } from '../../features/chat/chat.types';
import {
  downloadHtmlArtifact,
  extractHtmlArtifact,
  previewHtmlArtifact,
} from '../../features/artifacts/htmlArtifact';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  const [isCopied, setIsCopied] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const htmlArtifact = !isUser ? extractHtmlArtifact(message.content) : undefined;
  const canSpeak =
    !isUser && typeof window !== 'undefined' && 'speechSynthesis' in window && message.content.trim().length > 0;

  useEffect(() => {
    return () => {
      if (utteranceRef.current) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const copyMessage = () => {
    void navigator.clipboard.writeText(message.content).then(() => {
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 1200);
    });
  };

  const toggleSpeak = () => {
    if (!canSpeak) {
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    utterance.lang = 'zh-CN';
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    utteranceRef.current = utterance;
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <article className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-900 text-xs font-semibold text-white">
          AI
        </div>
      )}
      <div
        className={`group relative max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
          isUser ? 'bg-chat-user text-white' : 'bg-chat-assistant text-gray-900 dark:bg-gray-800 dark:text-gray-100'
        }`}
      >
        <ReactMarkdown
          rehypePlugins={[rehypeSanitize]}
          components={{
            pre: ({ children }) => (
              <pre className="mt-2 overflow-x-auto rounded-lg bg-gray-950 p-3 text-gray-50">{children}</pre>
            ),
            code: ({ children }) => <code className="font-mono text-sm">{children}</code>,
          }}
        >
          {message.content}
        </ReactMarkdown>
        {message.status === 'streaming' && <span className="ml-1 inline-block animate-pulse">|</span>}
        {message.errorMessage && (
          <p className={`mt-2 text-xs ${message.status === 'error' ? 'text-red-600 dark:text-red-300' : 'text-yellow-700 dark:text-yellow-300'}`}>
            {message.errorMessage}
          </p>
        )}
        <div
          className={`mt-2 flex flex-wrap gap-2 opacity-0 transition-opacity group-hover:opacity-100 ${
            isUser ? 'justify-end' : 'justify-start'
          }`}
        >
          <button
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-gray-500 hover:bg-white dark:text-gray-300 dark:hover:bg-gray-700"
            type="button"
            onClick={copyMessage}
          >
            <Copy size={13} />
            {isCopied ? '已复制' : '复制'}
          </button>
          {!isUser && (
            <button
              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-gray-500 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 dark:text-gray-300 dark:hover:bg-gray-700"
              disabled={!canSpeak || message.status === 'streaming'}
              title={canSpeak ? '语音播报' : '当前浏览器不支持语音播报'}
              type="button"
              onClick={toggleSpeak}
            >
              {isSpeaking ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {isSpeaking ? '停止' : '朗读'}
            </button>
          )}
          {htmlArtifact && (
            <>
              <button
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-blue-600 hover:bg-white dark:text-blue-300 dark:hover:bg-gray-700"
                type="button"
                onClick={() => previewHtmlArtifact(htmlArtifact)}
              >
                <ExternalLink size={13} />
                预览 HTML
              </button>
              <button
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-blue-600 hover:bg-white dark:text-blue-300 dark:hover:bg-gray-700"
                type="button"
                onClick={() => downloadHtmlArtifact(htmlArtifact)}
              >
                <Download size={13} />
                下载 HTML
              </button>
            </>
          )}
        </div>
      </div>
      {isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-600 text-xs font-semibold text-white">
          我
        </div>
      )}
    </article>
  );
}
