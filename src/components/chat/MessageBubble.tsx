import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Message } from "@/lib/agent/types";

export function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  return (
    <div
      className={`bub max-w-[84%] rounded-[15px] px-[13px] py-[10px] text-[14px] leading-[1.5] ${
        isUser
          ? "bub-user self-end rounded-br-[5px]"
          : "bub-aria self-start rounded-bl-[5px]"
      }`}
    >
      {isUser ? (
        // The user's literal text — never interpreted as markdown.
        message.text
      ) : (
        // Aria writes in markdown (*italics*, **bold**, lists…); render it.
        <div className="md">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.text}
          </ReactMarkdown>
        </div>
      )}
    </div>
  );
}
