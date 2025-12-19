"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Navbar } from "@/components/layout/navbar";
import { useAuth } from "@/lib/auth-context";
import { useToast } from "@/components/ui/toaster";
import { useConfirmDialog } from "@/components/ui/confirm-dialog";
import { api } from "@/lib/api";

interface Item {
  _id: string;
  title: string;
  description: string;
  status: "found" | "claimed" | "returned" | "discarded";
  location: string;
  submissionTime: string;
  originalImages: string[];
  categoryId: {
    _id: string;
    name: string;
  };
  reporterId: {
    _id: string;
    name?: string;
    email: string;
  };
  claimantId?: {
    _id: string;
  };
  securityQuestion?: string;
}

const statusColors = {
  found: "bg-blue-100 text-blue-800",
  claimed: "bg-yellow-100 text-yellow-800",
  returned: "bg-green-100 text-green-800",
  discarded: "bg-gray-100 text-gray-800",
};

const statusLabels = {
  found: "Item Found",
  claimed: "Being Claimed",
  returned: "Returned to Owner",
  discarded: "Discarded",
};

export default function ItemDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, token, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { confirm } = useConfirmDialog();

  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [answer, setAnswer] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [requestingContact, setRequestingContact] = useState(false);
  const [contactInfo, setContactInfo] = useState<{
    whatsappNumber: string;
    reporterName?: string;
  } | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = user && item && item.reporterId._id === user.id;
  const isClaimant = user && item && item.claimantId?._id === user.id;
  const isAdmin = user?.role === "admin";
  const canMarkReturned =
    (isOwner || isClaimant || isAdmin) && item?.status === "claimed";

  useEffect(() => {
    const fetchItem = async () => {
      try {
        setLoading(true);
        const response = await api.get<{ item: Item }>(`/items/${params.id}`);

        if (response.success && response.data) {
          setItem(response.data.item);

          // Check if user has previously accessed contact info for this item
          const storedContactInfo = localStorage.getItem(
            `contact_info_${params.id}`
          );
          if (storedContactInfo) {
            try {
              const parsed = JSON.parse(storedContactInfo);
              setContactInfo(parsed);
            } catch (e) {
              // Invalid stored data, ignore
            }
          }

          // If user is the claimant, fetch contact info automatically
          if (
            user &&
            token &&
            response.data.item.claimantId?._id === user.id &&
            !storedContactInfo
          ) {
            try {
              // User is claimant but contact info not stored, fetch it
              const contactResponse = await api.get<{
                whatsappNumber: string;
                reporterName?: string;
              }>(`/items/${params.id}/contact-info`, token);

              if (contactResponse.success && contactResponse.data) {
                setContactInfo(contactResponse.data);
                localStorage.setItem(
                  `contact_info_${params.id}`,
                  JSON.stringify(contactResponse.data)
                );
              }
            } catch (contactError) {
              console.error("Failed to fetch contact info:", contactError);
              // Non-critical error, continue
            }
          }
        } else {
          addToast({
            title: "Error",
            description: response.error?.message || "Item not found",
            type: "error",
          });
          router.push("/items");
        }
      } catch (error) {
        console.error("Failed to fetch item:", error);
        addToast({
          title: "Error",
          description: "Failed to load item. Please try again.",
          type: "error",
        });
        router.push("/items");
      } finally {
        setLoading(false);
      }
    };

    fetchItem();
  }, [params.id, router, addToast, user, token]);

  const handleVerifyAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      addToast({
        title: "Sign in required",
        description: "Please sign in to claim this item",
        type: "warning",
      });
      router.push("/auth");
      return;
    }

    setVerifying(true);

    try {
      const response = await api.post<{
        whatsappNumber: string;
        reporterName?: string;
      }>(`/items/${params.id}/verify-answer`, { answer }, token);

      if (response.success && response.data) {
        setContactInfo(response.data);
        // Store in localStorage for persistence
        localStorage.setItem(
          `contact_info_${params.id}`,
          JSON.stringify(response.data)
        );
        addToast({
          title: "Success!",
          description: "Contact information revealed",
          type: "success",
        });
        setAnswer("");
      } else {
        addToast({
          title: "Incorrect Answer",
          description:
            response.error?.message || "The answer you provided is incorrect",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Failed to verify answer:", error);
      addToast({
        title: "Error",
        description: "Failed to verify answer. Please try again.",
        type: "error",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleRequestContact = async () => {
    if (!token) {
      addToast({
        title: "Sign in required",
        description: "Please sign in to request contact information",
        type: "warning",
      });
      router.push("/auth");
      return;
    }

    setRequestingContact(true);

    try {
      const response = await api.post<{
        whatsappNumber: string;
        reporterName?: string;
      }>(`/items/${params.id}/request-contact`, {}, token);

      if (response.success && response.data) {
        setContactInfo(response.data);
        // Store in localStorage for persistence
        localStorage.setItem(
          `contact_info_${params.id}`,
          JSON.stringify(response.data)
        );
        addToast({
          title: "Contact Information",
          description:
            "Contact details revealed. Please contact the finder to arrange pickup.",
          type: "success",
        });
        // Refresh item to get updated status
        try {
          const itemResponse = await api.get<{ item: Item }>(
            `/items/${params.id}`
          );
          if (itemResponse.success && itemResponse.data) {
            setItem(itemResponse.data.item);
          }
        } catch (refreshError) {
          console.error("Failed to refresh item:", refreshError);
          // Non-critical error, continue
        }
      } else {
        addToast({
          title: "Error",
          description:
            response.error?.message || "Failed to request contact information",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Failed to request contact:", error);
      addToast({
        title: "Error",
        description: "Failed to request contact information. Please try again.",
        type: "error",
      });
    } finally {
      setRequestingContact(false);
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    if (!token) return;

    setUpdatingStatus(true);

    try {
      const response = await api.patch<{ item: Item }>(
        `/items/${params.id}`,
        { status: newStatus },
        token
      );

      if (response.success && response.data) {
        setItem(response.data.item);
        addToast({
          title: "Status Updated",
          description: `Item status changed to ${newStatus}`,
          type: "success",
        });
      } else {
        addToast({
          title: "Error",
          description: response.error?.message || "Failed to update status",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Failed to update status:", error);
      addToast({
        title: "Error",
        description: "Failed to update status. Please try again.",
        type: "error",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleDelete = async () => {
    if (!token) return;

    // Confirmation dialog
    const confirmed = await confirm({
      title: "Delete Item",
      message:
        "Are you sure you want to delete this item? This action cannot be undone.",
      confirmText: "Delete",
      cancelText: "Cancel",
      variant: "danger",
    });

    if (!confirmed) return;

    setDeleting(true);

    try {
      const response = await api.delete<{ message: string }>(
        `/items/${params.id}`,
        token
      );

      if (response.success) {
        addToast({
          title: "Item Deleted",
          description: "The item has been successfully deleted",
          type: "success",
        });
        // Redirect to items list
        router.push("/items");
      } else {
        addToast({
          title: "Error",
          description: response.error?.message || "Failed to delete item",
          type: "error",
        });
      }
    } catch (error) {
      console.error("Failed to delete item:", error);
      addToast({
        title: "Error",
        description: "Failed to delete item. Please try again.",
        type: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--background)]">
        <Navbar />
        <div className="flex items-center justify-center py-20">
          <div className="animate-pulse text-[var(--muted)]">Loading...</div>
        </div>
      </div>
    );
  }

  if (!item) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Back button */}
        <button
          onClick={() => router.back()}
          className="flex items-center gap-2 text-[var(--muted)] hover:text-[var(--foreground)] mb-6 transition-colors"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
          Back
        </button>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <Card className="overflow-hidden">
              <div className="aspect-square bg-[var(--input-bg)]">
                {item.originalImages[selectedImage] ? (
                  <img
                    src={item.originalImages[selectedImage]}
                    alt={item.title}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">
                    <svg
                      className="w-24 h-24"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </Card>

            {/* Thumbnail Gallery */}
            {item.originalImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {item.originalImages.map((img, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(index)}
                    className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-colors ${
                      selectedImage === index
                        ? "border-[var(--primary)]"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={img}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm text-[var(--primary)] font-medium">
                  {item.categoryId?.name || "Uncategorized"}
                </span>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${
                    statusColors[item.status]
                  }`}
                >
                  {statusLabels[item.status]}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-[var(--foreground)]">
                {item.title}
              </h1>
            </div>

            {/* Description */}
            <Card>
              <CardContent className="py-4">
                <h3 className="font-medium text-[var(--foreground)] mb-2">
                  Description
                </h3>
                <p className="text-[var(--muted)] whitespace-pre-wrap">
                  {item.description}
                </p>
              </CardContent>
            </Card>

            {/* Location & Time */}
            <Card>
              <CardContent className="py-4 space-y-3">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-[var(--primary)] mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  <div>
                    <p className="text-sm text-[var(--muted)]">Found at</p>
                    <p className="font-medium text-[var(--foreground)]">
                      {item.location}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-[var(--primary)] mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <p className="text-sm text-[var(--muted)]">Reported on</p>
                    <p className="font-medium text-[var(--foreground)]">
                      {new Date(item.submissionTime).toLocaleString()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Security Question / Claim Section - only for non-owners */}
            {/* Show contact section if: not owner AND (status is found OR user is the claimant) */}
            {!isOwner && (item.status === "found" || isClaimant) && (
              <Card>
                <CardHeader>
                  <h3 className="font-semibold">
                    {isClaimant ? "Contact Information" : "Is this yours?"}
                  </h3>
                </CardHeader>
                <CardContent>
                  {contactInfo ? (
                    <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
                      <p className="text-sm text-green-800 dark:text-green-200 mb-2">
                        {isClaimant
                          ? "✓ You have claimed this item. Contact the finder:"
                          : "✓ Contact information revealed! Contact the finder:"}
                      </p>
                      <p className="font-medium text-[var(--foreground)]">
                        {contactInfo.reporterName || "Anonymous"}
                      </p>
                      <a
                        href={`https://wa.me/${contactInfo.whatsappNumber.replace(
                          /\D/g,
                          ""
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 mt-2 text-green-600 hover:text-green-700"
                      >
                        <svg
                          className="w-5 h-5"
                          fill="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                        </svg>
                        WhatsApp: {contactInfo.whatsappNumber}
                      </a>
                    </div>
                  ) : isClaimant ? (
                    // If user is claimant but contact info not loaded yet, show loading
                    <div className="text-center py-4 text-[var(--muted)]">
                      Loading contact information...
                    </div>
                  ) : item.securityQuestion ? (
                    <form onSubmit={handleVerifyAnswer} className="space-y-4">
                      <p className="text-sm text-[var(--muted)]">
                        Answer the security question to get the finder&apos;s
                        contact:
                      </p>
                      <p className="font-medium text-[var(--foreground)] bg-[var(--input-bg)] p-3 rounded-lg">
                        {item.securityQuestion}
                      </p>
                      <Input
                        placeholder="Your answer..."
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        required
                      />
                      <Button
                        type="submit"
                        className="w-full"
                        isLoading={verifying}
                        disabled={!answer.trim()}
                      >
                        Verify Answer
                      </Button>
                      {!isAuthenticated && (
                        <p className="text-xs text-center text-[var(--muted)]">
                          You&apos;ll need to sign in to verify your answer
                        </p>
                      )}
                    </form>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-sm text-[var(--muted)]">
                        This item doesn&apos;t have a security question. You can
                        request the finder&apos;s contact information directly.
                      </p>
                      <Button
                        onClick={handleRequestContact}
                        className="w-full"
                        isLoading={requestingContact}
                      >
                        Request Contact Information
                      </Button>
                      {!isAuthenticated && (
                        <p className="text-xs text-center text-[var(--muted)]">
                          You&apos;ll need to sign in to request contact
                          information
                        </p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Claimant Actions - Mark as Returned */}
            {isClaimant && item.status === "claimed" && (
              <Card>
                <CardHeader>
                  <h3 className="font-semibold">Item Received?</h3>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-[var(--muted)]">
                    If you have received this item, mark it as returned to
                    complete the process.
                  </p>
                  <Button
                    className="w-full"
                    onClick={() => handleStatusUpdate("returned")}
                    isLoading={updatingStatus}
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
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    Mark as Returned
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Owner/Admin Actions */}
            {(isOwner || isAdmin) && (
              <Card>
                <CardHeader>
                  <h3 className="font-semibold">Manage Item</h3>
                </CardHeader>
                <CardContent className="space-y-3">
                  {item.status === "claimed" && (
                    <Button
                      className="w-full"
                      onClick={() => handleStatusUpdate("returned")}
                      isLoading={updatingStatus}
                    >
                      Mark as Returned
                    </Button>
                  )}
                  {item.status === "claimed" && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => handleStatusUpdate("discarded")}
                      isLoading={updatingStatus}
                    >
                      Mark as Discarded
                    </Button>
                  )}
                  {isOwner && (
                    <>
                      <Button
                        variant="ghost"
                        className="w-full"
                        onClick={() => router.push(`/items/${item._id}/edit`)}
                      >
                        Edit Item Details
                      </Button>
                      <div className="pt-2 border-t border-[var(--border)]">
                        <Button
                          variant="ghost"
                          className="w-full text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
                          onClick={handleDelete}
                          isLoading={deleting}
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
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                          Delete Item
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
