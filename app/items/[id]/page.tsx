"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Navbar from "@/components/Navbar";
import { getBadgeColor } from "@/lib/utils";

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const [item, setItem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [verificationAnswer, setVerificationAnswer] = useState("");
  const [claiming, setClaiming] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchItem();
  }, [params.id]);

  const fetchItem = async () => {
    try {
      const response = await fetch(`/api/items/${params.id}`);
      const data = await response.json();

      if (response.ok) {
        setItem(data);
      }
    } catch (error) {
      console.error("Error fetching item:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleClaim = async () => {
    setError("");
    setClaiming(true);

    try {
      const response = await fetch(`/api/items/${params.id}/claim`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          answer: verificationAnswer,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to claim item");
        return;
      }

      // Show success message with WhatsApp number
      alert(
        `Success! Contact ${data.reporterName} on WhatsApp: ${data.whatsappNumber}`
      );
      setShowClaimModal(false);
      fetchItem(); // Refresh item data
    } catch (error) {
      setError("An unexpected error occurred");
    } finally {
      setClaiming(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8 text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Loading item...</p>
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 py-8 text-center">
          <p className="text-gray-600">Item not found</p>
        </div>
      </div>
    );
  }

  const formattedDate = new Date(item.date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Safe getters for reportedBy to prevent null reference errors
  const reporter =
    item?.reportedBy && typeof item.reportedBy === "object"
      ? item.reportedBy
      : null;
  const reporterId = reporter?._id || reporter?.id || null;
  const reporterName = reporter?.name || "Unknown";
  const reporterBadge = reporter?.badge || "bronze";

  const isOwnItem =
    session && reporterId && (session.user as any).id === reporterId.toString();
  const canClaim =
    item.type === "found" && !isOwnItem && item.status === "active";

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-4xl mx-auto px-4 py-8">
        <button
          onClick={() => router.back()}
          className="mb-6 flex items-center text-primary hover:text-primary-dark transition-colors"
        >
          <svg
            className="w-5 h-5 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back to Items
        </button>

        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          {/* Images */}
          {item.images.length > 0 ? (
            <div className="relative">
              <img
                src={item.images[0]}
                alt={item.title}
                className="w-full h-96 object-cover"
              />
              {item.images.length > 1 && (
                <div className="absolute bottom-4 right-4 bg-black bg-opacity-50 text-white px-3 py-1 rounded-full text-sm">
                  +{item.images.length - 1} more
                </div>
              )}
            </div>
          ) : (
            <div className="w-full h-96 bg-gray-200 flex items-center justify-center">
              <svg
                className="w-24 h-24 text-gray-400"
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

          {/* Content */}
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <span
                  className={`inline-block px-3 py-1 rounded-full text-sm font-semibold text-white mb-2 ${
                    item.type === "found" ? "bg-green-600" : "bg-red-600"
                  }`}
                >
                  {item.type === "found" ? "Found" : "Lost"}
                </span>
                <h1 className="text-3xl font-bold text-gray-800">
                  {item.title}
                </h1>
              </div>
              <span
                className={`px-3 py-1 rounded-full text-sm font-semibold ${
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

            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
              <div>
                <span className="font-semibold text-gray-700">Category:</span>
                <span className="ml-2 text-gray-600">{item.category}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-700">Location:</span>
                <span className="ml-2 text-gray-600">{item.location}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-700">Date:</span>
                <span className="ml-2 text-gray-600">{formattedDate}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-700">
                  Reported by:
                </span>
                <span
                  className={`ml-2 font-semibold ${
                    getBadgeColor(reporterBadge).split(" ")[0]
                  }`}
                >
                  {reporterName}
                </span>
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-2">
                Description
              </h2>
              <p className="text-gray-600 whitespace-pre-wrap">
                {item.description}
              </p>
            </div>

            {item.verificationQuestion && (
              <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h3 className="font-semibold text-yellow-800 mb-1">
                  Verification Required
                </h3>
                <p className="text-sm text-yellow-700">
                  This item requires answering a verification question to claim
                  it.
                </p>
              </div>
            )}

            {canClaim && (
              <button
                onClick={() => setShowClaimModal(true)}
                className="btn-primary w-full"
              >
                Claim This Item
              </button>
            )}

            {isOwnItem && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-blue-800 text-sm">
                This is your item. You'll be notified when someone claims it.
              </div>
            )}
          </div>
        </div>

        {/* All Images Gallery */}
        {item.images.length > 1 && (
          <div className="mt-6">
            <h2 className="text-xl font-semibold text-gray-800 mb-4">
              All Images
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {item.images.map((image: string, index: number) => (
                <img
                  key={index}
                  src={image}
                  alt={`${item.title} - Image ${index + 1}`}
                  className="w-full h-48 object-cover rounded-lg"
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Claim Modal */}
      {showClaimModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              Claim Item
            </h2>

            {error && (
              <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
                {error}
              </div>
            )}

            {item.verificationQuestion ? (
              <>
                <p className="text-gray-600 mb-4">
                  Please answer the verification question to claim this item:
                </p>
                <div className="mb-4 p-3 bg-gray-50 rounded border border-gray-200">
                  <p className="font-semibold text-gray-800">
                    {item.verificationQuestion}
                  </p>
                </div>
                <input
                  type="text"
                  value={verificationAnswer}
                  onChange={(e) => setVerificationAnswer(e.target.value)}
                  className="input-field mb-4"
                  placeholder="Your answer"
                />
              </>
            ) : (
              <p className="text-gray-600 mb-4">
                Are you sure you want to claim this item? The reporter's
                WhatsApp number will be shared with you.
              </p>
            )}

            <div className="flex gap-4">
              <button
                onClick={() => {
                  setShowClaimModal(false);
                  setVerificationAnswer("");
                  setError("");
                }}
                className="flex-1 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleClaim}
                disabled={
                  claiming || (item.verificationQuestion && !verificationAnswer)
                }
                className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {claiming ? "Claiming..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
