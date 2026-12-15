"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Send } from "lucide-react";

import { createPostAction } from "@/lib/actions/forum";
import { useFormDraft } from "@/lib/use-form-draft";

const MAX_CONTENT = 10000;
const MIN_CONTENT = 2;

interface PostDraft extends Record<string, unknown> {
  content: string;
}

/** Форма ответа в теме с автосохранением черновика. */
export function PostForm({ topicId }: { topicId: string }) {
  const router = useRouter();
  const { saved: savedDraft, save: saveDraft, clear: clearDraft } =
    useFormDraft<PostDraft>(`post:${topicId}`);

  // null — пользователь ещё не вводил текст, показываем сохранённый черновик.
  const [content, setContent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const contentValue = content ?? savedDraft?.content ?? "";
  const canSubmit = contentValue.trim().length >= MIN_CONTENT && !isPending;

  const submit = () => {
    setError(null);
    startTransition(async () => {
      const result = await createPostAction(topicId, { content: contentValue });
      if (!result.ok) {
        setError(result.error ?? "Не удалось отправить ответ");
        return;
      }
      clearDraft();
      setContent("");
      router.refresh();
    });
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) submit();
      }}
      className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm"
    >
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="post-content" className="text-sm font-semibold text-stone-800">
          Ваш ответ
        </label>
        <span
          className={`text-xs tabular-nums ${contentValue.length > MAX_CONTENT ? "text-red-600" : "text-stone-400"}`}
        >
          {contentValue.length}/{MAX_CONTENT}
        </span>
      </div>
      <textarea
        id="post-content"
        value={contentValue}
        maxLength={MAX_CONTENT}
        rows={4}
        onChange={(event) => {
          setContent(event.target.value);
          saveDraft({ content: event.target.value });
        }}
        placeholder="Напишите ответ…"
        className="focus-ring mt-2 w-full rounded-xl border border-stone-200 bg-white px-4 py-3 leading-relaxed text-stone-900 placeholder:text-stone-400"
        required
      />
      {savedDraft && (
        <p className="mt-1.5 text-xs text-stone-400">
          Черновик сохранён.
          <button
            type="button"
            onClick={() => {
              clearDraft();
              setContent("");
            }}
            className="focus-ring ml-1.5 rounded underline underline-offset-2 hover:text-orange-700"
          >
            Очистить
          </button>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 flex items-start gap-2 text-sm text-red-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          disabled={!canSubmit}
          className="focus-ring inline-flex items-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isPending ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />
              Отправляем…
            </>
          ) : (
            <>
              <Send size={15} aria-hidden />
              Ответить
            </>
          )}
        </button>
      </div>
    </form>
  );
}
