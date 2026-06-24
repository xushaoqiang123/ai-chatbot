import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Globe2, Mic, MicOff, Send, Square, UsersRound, X } from 'lucide-react';
import { useChatStore } from '../../features/chat/chat.store';
import { useAgentStore } from '../../features/agents/agent.store';
import { useDocumentStore } from '../../features/documents/document.store';
import { useKnowledgeBaseStore } from '../../features/knowledge-bases/knowledge-base.store';
import { useSearchStore } from '../../features/search/search.store';

export function ChatInput() {
  const draft = useChatStore((state) => state.draft);
  const isStreaming = useChatStore((state) => state.isStreaming);
  const setDraft = useChatStore((state) => state.setDraft);
  const sendMessage = useChatStore((state) => state.sendMessage);
  const stopStreaming = useChatStore((state) => state.stopStreaming);
  const activeDocument = useDocumentStore((state) => state.activeDocument);
  const isUploading = useDocumentStore((state) => state.isUploading);
  const uploadError = useDocumentStore((state) => state.uploadError);
  const upload = useDocumentStore((state) => state.upload);
  const clearDocument = useDocumentStore((state) => state.clearDocument);
  const knowledgeBases = useKnowledgeBaseStore((state) => state.knowledgeBases);
  const activeKnowledgeBaseId = useKnowledgeBaseStore((state) => state.activeKnowledgeBaseId);
  const setActiveKnowledgeBaseId = useKnowledgeBaseStore((state) => state.setActiveKnowledgeBaseId);
  const activeKnowledgeBase = knowledgeBases.find((knowledgeBase) => knowledgeBase.id === activeKnowledgeBaseId);
  const isWebSearchEnabled = useSearchStore((state) => state.isWebSearchEnabled);
  const searchStatus = useSearchStore((state) => state.searchStatus);
  const searchError = useSearchStore((state) => state.searchError);
  const setWebSearchEnabled = useSearchStore((state) => state.setWebSearchEnabled);
  const isCollaborationEnabled = useAgentStore((state) => state.isCollaborationEnabled);
  const setCollaborationEnabled = useAgentStore((state) => state.setCollaborationEnabled);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string>();
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const speechRecognitionConstructor = useMemo(
    () => window.SpeechRecognition ?? window.webkitSpeechRecognition,
    [],
  );
  const isSpeechInputSupported = Boolean(speechRecognitionConstructor);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const toggleSpeechInput = () => {
    if (!speechRecognitionConstructor) {
      setSpeechError('当前浏览器不支持语音输入。');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new speechRecognitionConstructor();
    recognition.lang = 'zh-CN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      let finalTranscript = '';

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          finalTranscript += result[0]?.transcript ?? '';
        }
      }

      const normalizedTranscript = finalTranscript.trim();
      if (normalizedTranscript) {
        setDraft(`${draft.trimEnd()}${draft.trim() ? ' ' : ''}${normalizedTranscript}`);
      }
    };
    recognition.onerror = (event) => {
      setSpeechError(event.error === 'not-allowed' ? '请允许浏览器使用麦克风后再试。' : '语音输入失败，请稍后重试。');
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    setSpeechError(undefined);
    setIsListening(true);
    recognition.start();
  };

  return (
    <form
      className="border-t border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-gray-900"
      onSubmit={(event) => {
        event.preventDefault();
        void sendMessage();
      }}
    >
      <div className="mx-auto max-w-3xl">
        {(activeDocument ||
          uploadError ||
          isUploading ||
          knowledgeBases.length > 0 ||
          isWebSearchEnabled ||
          searchError ||
          isCollaborationEnabled ||
          isListening ||
          speechError) && (
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
            <button
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 ${
                isWebSearchEnabled
                  ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                  : 'border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-300'
              }`}
              type="button"
              onClick={() => setWebSearchEnabled(!isWebSearchEnabled)}
            >
              <Globe2 size={14} />
              {isWebSearchEnabled ? '联网搜索已开' : '联网搜索'}
            </button>
            {searchStatus === 'searching' && <span className="text-gray-500 dark:text-gray-400">正在联网搜索...</span>}
            {searchError && <span className="text-red-600 dark:text-red-300">{searchError}</span>}
            {isListening && <span className="text-blue-600 dark:text-blue-300">正在听你说话...</span>}
            {speechError && <span className="text-red-600 dark:text-red-300">{speechError}</span>}
            {isCollaborationEnabled && (
              <span className="rounded-full bg-purple-50 px-3 py-1 text-purple-700 dark:bg-purple-500/15 dark:text-purple-300">
                多 Agent 协作已开
              </span>
            )}
            {knowledgeBases.length > 0 && (
              <select
                className="rounded-full border border-gray-300 bg-white px-3 py-1 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-100"
                value={activeKnowledgeBaseId ?? ''}
                onChange={(event) => setActiveKnowledgeBaseId(event.target.value || undefined)}
              >
                <option value="">不使用知识库</option>
                {knowledgeBases.map((knowledgeBase) => (
                  <option key={knowledgeBase.id} value={knowledgeBase.id}>
                    {knowledgeBase.name}（{knowledgeBase.documents.length}）
                  </option>
                ))}
              </select>
            )}
            {activeKnowledgeBase && (
              <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                知识库：{activeKnowledgeBase.name}
              </span>
            )}
            {activeDocument && (
              <div className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-green-700 dark:bg-green-500/15 dark:text-green-300">
                <FileText size={15} />
                <span className="max-w-64 truncate">
                  {activeDocument.fileName} · {activeDocument.characterCount} 字
                </span>
                <button type="button" onClick={clearDocument}>
                  <X size={14} />
                </button>
              </div>
            )}
            {isUploading && <span className="text-gray-500 dark:text-gray-400">正在解析文档...</span>}
            {uploadError && <span className="text-red-600 dark:text-red-300">{uploadError}</span>}
          </div>
        )}
        <div className="flex items-end gap-3">
          <label className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-gray-300 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800">
            <FileText size={18} />
            <input
              accept=".txt,.md,.markdown,.pdf,.docx"
              className="hidden"
              disabled={isUploading || isStreaming}
              type="file"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) {
                  void upload(file);
                }
              }}
            />
          </label>
          <button
            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
              isWebSearchEnabled
                ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-500/40 dark:bg-blue-500/15 dark:text-blue-300'
                : 'border-gray-300 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
            }`}
            title="联网搜索"
            type="button"
            onClick={() => setWebSearchEnabled(!isWebSearchEnabled)}
          >
            <Globe2 size={18} />
          </button>
          <button
            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
              isCollaborationEnabled
                ? 'border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-500/40 dark:bg-purple-500/15 dark:text-purple-300'
                : 'border-gray-300 text-gray-500 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
            }`}
            title="多 Agent 协作"
            type="button"
            onClick={() => setCollaborationEnabled(!isCollaborationEnabled)}
          >
            <UsersRound size={18} />
          </button>
          <button
            className={`flex h-11 w-11 items-center justify-center rounded-xl border ${
              isListening
                ? 'border-red-300 bg-red-50 text-red-600 dark:border-red-500/40 dark:bg-red-500/15 dark:text-red-300'
                : 'border-gray-300 text-gray-500 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
            }`}
            disabled={isStreaming || !isSpeechInputSupported}
            title={isSpeechInputSupported ? '语音输入' : '当前浏览器不支持语音输入'}
            type="button"
            onClick={toggleSpeechInput}
          >
            {isListening ? <MicOff size={18} /> : <Mic size={18} />}
          </button>
        <textarea
          className="max-h-36 min-h-11 flex-1 resize-none rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm text-gray-950 outline-none focus:border-green-500 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-50"
          placeholder={activeDocument ? '针对当前文档提问，Enter 发送' : '输入消息，Enter 发送，Shift + Enter 换行'}
          rows={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault();
              void sendMessage();
            }
          }}
        />
        {isStreaming ? (
          <button
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-white hover:bg-gray-800"
            type="button"
            onClick={stopStreaming}
          >
            <Square size={18} />
          </button>
        ) : (
          <button
            className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-500 text-white hover:bg-green-600 disabled:cursor-not-allowed disabled:bg-gray-300"
            disabled={draft.trim().length === 0}
            type="submit"
          >
            <Send size={18} />
          </button>
        )}
        </div>
      </div>
    </form>
  );
}
