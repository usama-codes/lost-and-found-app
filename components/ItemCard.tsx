import Link from "next/link";
import { getBadgeColor } from "@/lib/utils";

interface ItemCardProps {
  item: {
    _id: string;
    type: "lost" | "found";
    title: string;
    description: string;
    category: string;
    images: string[];
    location: string;
    date: string;
    reportedBy: {
      name: string;
      badge: "bronze" | "silver" | "gold";
    };
    status: string;
    createdAt: string;
  };
}

export default function ItemCard({ item }: ItemCardProps) {
  const formattedDate = new Date(item.date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <Link
      href={`/items/${item._id}`}
      className="block glass rounded-2xl shadow-lg hover:shadow-2xl transition-all overflow-hidden border border-white/20 transform hover:scale-[1.02] hover:-translate-y-1 duration-300"
    >
      <div className="relative">
        {item.images.length > 0 ? (
          <img
            src={item.images[0]}
            alt={item.title}
            className="w-full h-48 object-cover"
          />
        ) : (
          <div className="w-full h-48 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
            <svg
              className="w-16 h-16 text-gray-300"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </div>
        )}
        <div className="absolute top-3 left-3">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-semibold text-white shadow-lg backdrop-blur-sm ${
              item.type === "found"
                ? "bg-gradient-to-r from-green-500 to-emerald-600"
                : "bg-gradient-to-r from-red-500 to-rose-600"
            }`}
          >
            {item.type === "found" ? "Found" : "Lost"}
          </span>
        </div>
        <div className="absolute top-3 right-3">
          <span className="px-3 py-1.5 rounded-full text-xs font-semibold glass-dark text-gray-700 shadow-lg">
            {item.category}
          </span>
        </div>
      </div>

      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-800 mb-2 line-clamp-1">
          {item.title}
        </h3>
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {item.description}
        </p>

        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span>{item.location}</span>
          </div>
          <span>{formattedDate}</span>
        </div>

        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-600">
              Reported by{" "}
              <span
                className={`font-semibold ${
                  getBadgeColor(item.reportedBy.badge).split(" ")[0]
                }`}
              >
                {item.reportedBy.name}
              </span>
            </span>
            <span
              className={`px-2 py-1 rounded text-xs font-semibold ${
                item.status === "active"
                  ? "bg-blue-100 text-blue-800"
                  : item.status === "claimed"
                  ? "bg-yellow-100 text-yellow-800"
                  : "bg-gray-100 text-gray-800"
              }`}
            >
              {item.status}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
