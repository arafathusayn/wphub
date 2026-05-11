import { Star, User } from "lucide-react";
import type { Review } from "./types";

export default function ReviewCard({ name, role, rating = 5, quote, image }: Review) {
  return (
    <div className="bg-white rounded-2xl p-8 flex flex-col items-center text-center h-full">
      <div className="w-16 h-16 rounded-full bg-gray-100 border-2 border-white shadow-sm flex items-center justify-center overflow-hidden mb-4">
        {image ? (
          <img src={image} alt={name} className="w-full h-full object-cover" />
        ) : (
          <User size={32} className="text-gray-400" />
        )}
      </div>

      <div className="flex items-center gap-0.5 mb-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            size={18}
            className={
              i < rating
                ? "fill-yellow-400 text-yellow-400"
                : "fill-gray-200 text-gray-200"
            }
          />
        ))}
      </div>

      <p className="text-gray-700 text-[15px] leading-relaxed mb-6 flex-1">
        <span dangerouslySetInnerHTML={{ __html: `“${quote}”` }} />
      </p>

      <div>
        <div className="text-gray-900 font-semibold text-[15px]">{name}</div>
        {role && (
          <div
            className="text-gray-500 text-[13px]"
            dangerouslySetInnerHTML={{ __html: role }}
          />
        )}
      </div>
    </div>
  );
}
