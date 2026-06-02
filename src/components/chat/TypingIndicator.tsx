export function TypingIndicator() {
  return (
    <div className="flex gap-1 self-start px-[14px] py-3" aria-hidden>
      <span className="typing-dot h-[6px] w-[6px] rounded-full" />
      <span className="typing-dot h-[6px] w-[6px] rounded-full" />
      <span className="typing-dot h-[6px] w-[6px] rounded-full" />
    </div>
  );
}
